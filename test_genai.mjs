import { GoogleGenAI } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
try {
  const response = await ai.models.generateContent({
    model: "gemini-3.6-flash",
    contents: [{role:"user", parts:[{text:"say hi"}]}],
  });
  console.log("RESPONSE:", JSON.stringify(response, null, 2));
  console.log("TEXT:", response.text);
} catch (e) {
  console.log("ERROR:", e.message);
  console.log(e);
}
