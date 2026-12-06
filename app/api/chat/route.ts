
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return Response.json(
        { error: "Gemini API-key ontbreekt." },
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
      model: "gemini-4-hydrogen",
      contents: message.trim(),
      config: {
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
      },
    });

    return Response.json({
      reply: response.text || "Gemini heeft geen antwoord gegeven.",
    });

  } catch (error) {
    console.error("GEMINI ERROR:", error);

    return Response.json(
      {
        error: "Gemini kon momenteel niet antwoorden.",
        details:
          error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
