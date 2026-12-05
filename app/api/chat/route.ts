
import { GoogleGenAI } from "@google/genai";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return Response.json(
        { error: "Gemini API-key ontbreekt. Controleer .env.local." },
        { status: 500 }
      );
    }

    const { message } = await request.json();

    if (typeof message !== "string" || !message.trim()) {
      return Response.json(
        { error: "Typ eerst een bericht." },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: message,
    });

    return Response.json({
      reply: response.text || "Gemini heeft geen antwoord gegeven.",
    });
  } catch (error) {
    console.error("Gemini API error:", error);

    return Response.json(
      { error: "Gemini kon momenteel niet antwoorden." },
      { status: 500 }
    );
  }
}