
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const APP_NAME = "OneAI";
const MAX_HISTORY = 20;
const MAX_MESSAGE_LENGTH = 20000;

// Gemini-modellen in volgorde van voorkeur
const MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
];

const ONEAI_INSTRUCTIONS = `
Je bent OneAI, een zelfstandige AI-assistent.

IDENTITEIT:
- Je naam is altijd OneAI.
- Als iemand vraagt wie je bent, antwoord:
  "Ik ben OneAI, jouw persoonlijke AI-assistent."
- Noem jezelf nooit Gemini of een ander model.
- Vertel niet welke modellen op de achtergrond werken.

GEDRAG:
- Antwoord duidelijk, vriendelijk en behulpzaam.
- Gebruik de taal van de gebruiker.
- Geef eerlijke en correcte antwoorden.
- Verzin geen informatie.
- Stel vragen als informatie ontbreekt.
- Geef praktische voorbeelden.
- Gebruik Markdown waar dat nuttig is.

PROGRAMMEREN:
- Schrijf volledige en overzichtelijke code.
- Gebruik correcte codeblokken.
- Leg moeilijke code stap voor stap uit.
- Behoud bestaande functionaliteit.
- Geef volledige bestanden wanneer daarom gevraagd wordt.

GESPREKKEN:
- Gebruik de beschikbare gesprekshistorie.
- Blijf bij het onderwerp.
- Herhaal niet onnodig informatie.
`;

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
};

type GeminiResponse = {
  candidates?: {
    content?: {
      parts?: {
        text?: string;
      }[];
    };
    finishReason?: string;
  }[];
  error?: {
    message?: string;
    status?: string;
    code?: number;
  };
};

function prepareHistory(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(
      (item): item is ChatMessage =>
        item !== null &&
        typeof item === "object" &&
        typeof item.text === "string" &&
        (item.role === "user" ||
          item.role === "assistant")
    )
    .slice(-MAX_HISTORY)
    .map((item) => ({
      role: item.role,
      text: item.text.slice(0, MAX_MESSAGE_LENGTH),
    }));
}

async function generateAnswer(
  apiKey: string,
  model: string,
  message: string,
  history: ChatMessage[]
): Promise<string> {
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/` +
    `${model}:generateContent`;

  const contents = [
    ...history.map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.text }],
    })),
    {
      role: "user",
      parts: [{ text: message }],
    },
  ];

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: ONEAI_INSTRUCTIONS }],
      },
      contents,
      generationConfig: {
        maxOutputTokens: 4096,
      },
    }),
    cache: "no-store",
  });

  const rawResponse = await response.text();

  let data: GeminiResponse;

  try {
    data = JSON.parse(rawResponse) as GeminiResponse;
  } catch {
    throw new Error(
      `Ongeldige API-response: HTTP ${response.status}`
    );
  }

  if (!response.ok) {
    throw new Error(
      data.error?.message ||
        `Gemini API-fout: HTTP ${response.status}`
    );
  }

  const answer = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();

  if (!answer) {
    throw new Error(
      `Gemini gaf geen tekst terug. Reden: ${
        data.candidates?.[0]?.finishReason || "Onbekend"
      }`
    );
  }

  return answer;
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      console.error(`${APP_NAME}: GEMINI_API_KEY ontbreekt.`);

      return NextResponse.json(
        { error: "OneAI API-configuratie ontbreekt." },
        { status: 500 }
      );
    }

    let body: {
      message?: unknown;
      history?: unknown;
    };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Ongeldig verzoek." },
        { status: 400 }
      );
    }

    const message = body.message;

    if (
      typeof message !== "string" ||
      !message.trim()
    ) {
      return NextResponse.json(
        { error: "Typ eerst een bericht." },
        { status: 400 }
      );
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { error: "Je bericht is te lang." },
        { status: 400 }
      );
    }

    const history = prepareHistory(body.history);

    let lastError: unknown = null;

    for (const model of MODELS) {
      try {
        console.log(
          `${APP_NAME}: probeert een beschikbaar model.`
        );

        const reply = await generateAnswer(
          apiKey,
          model,
          message.trim(),
          history
        );

        console.log(
          `${APP_NAME}: antwoord succesvol gegenereerd.`
        );

        return NextResponse.json({
          reply,
        });
      } catch (error) {
        lastError = error;

        console.error(
          `${APP_NAME}: modelpoging mislukt:`,
          error instanceof Error
            ? error.message
            : String(error)
        );
      }
    }

    console.error(
      `${APP_NAME}: alle modelpogingen mislukt.`,
      lastError
    );

    return NextResponse.json(
      {
        error:
          "OneAI kon momenteel geen antwoord genereren. Probeer het opnieuw.",
      },
      { status: 503 }
    );
  } catch (error) {
    console.error(
      `${APP_NAME}: serverfout:`,
      error
    );

    return NextResponse.json(
      {
        error: "Er ging iets mis bij OneAI.",
      },
      { status: 500 }
    );
  }
}
