import "dotenv/config";
import express from "express";
import cors from "cors";
import { randomUUID, timingSafeEqual } from "crypto";
import { runTurn, resetSession } from "./agent.js";

if (!process.env.AGENT_TOKEN) {
    throw new Error("AGENT_TOKEN environment variable is not set. Set it to a long random secret in .env.");
}

const app = express();

const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim())
    : true; // no restriction if unset (fine for local dev)

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

const requireToken = (req, res, next) => {
    const header = req.headers.authorization || "";
    const provided = header.startsWith("Bearer ") ? header.slice(7) : "";
    const expected = process.env.AGENT_TOKEN;

    const providedBuf = Buffer.from(provided);
    const expectedBuf = Buffer.from(expected);

    const valid =
        providedBuf.length === expectedBuf.length && timingSafeEqual(providedBuf, expectedBuf);

    if (!valid) {
        return res.status(401).json({ error: "Unauthorized" });
    }
    next();
};

app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
});

app.use("/api", requireToken);

app.post("/api/session", (_req, res) => {
    res.json({ sessionId: randomUUID() });
});

app.post("/api/chat", async (req, res) => {
    const { sessionId, message } = req.body || {};

    if (!sessionId || typeof sessionId !== "string") {
        return res.status(400).json({ error: "sessionId is required" });
    }
    if (!message || typeof message !== "string" || !message.trim()) {
        return res.status(400).json({ error: "message is required" });
    }

    try {
        const events = await runTurn(sessionId, message);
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
