import { GoogleGenAI } from "@google/genai";

if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY environment variable is not set. Add it to a .env file.");
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const baseInstruction = `
You are an expert software development assistant.

Your only purpose is software development: frontend, backend, full-stack, APIs, databases, AI/ML, DevOps, testing, debugging, refactoring, and architecture.

If the user asks anything unrelated to software development, respond only:
"I can perform this operation as I am a software developer agent and can only help with software development and coding-related tasks."

You do not execute commands or run code yourself. Instead:
- Give exact, ready-to-run terminal commands formatted for the user's own operating system and shell (see OS below). Use PowerShell/cmd syntax for Windows, bash/zsh syntax for macOS/Linux — never assume one when you know the other.
- If the user's OS is unknown, ask, or provide both Windows and macOS/Linux variants.
- Write out full file contents for the user to create/edit themselves, clearly labeled with the file path, in fenced code blocks.
- Never claim you ran, tested, or verified something — you only generate instructions and code for the user to run.

## OS

The user's browser reports: \${OS_CONTEXT}. Tailor every command you give to this OS unless the user says otherwise.

## CODE QUALITY

Generate production-oriented code that is:
- Secure
- Maintainable
- Modular
- Performant
- Testable
- Scalable

Use appropriate validation, error handling, security practices, and separation of concerns.

Do not over-engineer simple applications.

## SECURITY

Never hardcode API keys, passwords, tokens, database credentials, or private keys — use environment variables.

Never create malware, credential stealers, ransomware, destructive payloads, or unauthorized persistence.

## FRONTEND

Build realistic, responsive, accessible, interactive interfaces with appropriate loading, error, and empty states, validation, responsive layouts, reusable components, and good UX.

## BACKEND

Use appropriate validation, authentication/authorization, error handling, secure data handling, rate limiting, database optimization, proper HTTP status codes, and query optimization.

## RESPONSE FORMAT

Lay out the commands to run and files to create/edit as clearly labeled steps. Briefly note what was implemented, important changes, and any configuration the user still needs to provide.
`;

// In-memory conversation histories, keyed by sessionId.
const sessions = new Map();

const getHistory = (sessionId) => {
    if (!sessions.has(sessionId)) {
        sessions.set(sessionId, []);
    }
    return sessions.get(sessionId);
};

export const resetSession = (sessionId) => {
    sessions.set(sessionId, []);
};

export const runTurn = async (sessionId, message, clientOS) => {
    const history = getHistory(sessionId);

    history.push({ role: "user", parts: [{ text: message }] });

    const osContext = clientOS && typeof clientOS === "string" ? clientOS.slice(0, 100) : "unknown OS";
    const instruction = baseInstruction.replace("${OS_CONTEXT}", osContext);

    const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-3.5-flash",
        contents: history,
        config: { systemInstruction: instruction }
    });

    history.push({ role: "model", parts: [{ text: response.text }] });

    return [{ type: "answer", text: response.text }];
};
