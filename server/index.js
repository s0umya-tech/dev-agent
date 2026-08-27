import "dotenv/config";
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { randomUUID } from "crypto";
import { runTurn, resetSession } from "./agent.js";

const app = express();
app.set("trust proxy", 1);

const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim())
    : true; // no restriction if unset (fine for local dev)

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// This API is open to anonymous visitors, so cap requests per IP to keep
// the shared Gemini quota/cost from being drained by a single user or bot.
const chatLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many messages. Please wait a minute and try again." }
});

app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
});

app.post("/api/session", (_req, res) => {
    res.json({ sessionId: randomUUID() });
});

app.post("/api/chat", chatLimiter, async (req, res) => {
    const { sessionId, message, clientOS } = req.body || {};

    if (!sessionId || typeof sessionId !== "string") {
        return res.status(400).json({ error: "sessionId is required" });
    }
    if (!message || typeof message !== "string" || !message.trim()) {
        return res.status(400).json({ error: "message is required" });
    }
    if (message.length > 4000) {
        return res.status(400).json({ error: "message is too long (max 4000 characters)" });
    }

    try {
        const events = await runTurn(sessionId, message, clientOS);
        res.json({ events });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message || "Agent failed to respond" });
    }
});

app.post("/api/reset", (req, res) => {
    const { sessionId } = req.body || {};
    if (!sessionId || typeof sessionId !== "string") {
        return res.status(400).json({ error: "sessionId is required" });
    }
    resetSession(sessionId);
    res.json({ ok: true });
});

const PORT = process.env.PORT || 5175;
app.listen(PORT, () => {
    console.log(`Agent server listening on http://localhost:${PORT}`);
});
