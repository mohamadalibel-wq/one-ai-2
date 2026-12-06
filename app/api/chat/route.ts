
import { NextResponse } from "next/server";

// ============================================
// ONEAI CONFIGURATION
// ============================================

const APP_NAME = "OneAI";
const MAX_MODELS = 15;
const MAX_HISTORY = 20;
const MAX_MESSAGE_LENGTH = 20000;

const FIRST_MODEL = "gemini-3.5-flash-lite";
const LAST_MODEL = "gemini-3.8-flash";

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

// ============================================
// TYPES
// ============================================

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
};

type ModelInfo = {
  name: string;
  supportedGenerationMethods?: string[];
};

type ModelsResponse = {
  models?: ModelInfo[];
  nextPageToken?: string;
};

type GenerateResponse = {
  candidates?: {
    content?: {
      parts?: {
        text?: string;
      }[];
    };
  }[];
  error?: {
    message?: string;
    status?: string;
  };
};

// ============================================
// ERROR HELPERS
// ============================================

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : String(error);
}

function isAuthenticationError(error: unknown): boolean {
  return /401|403|unauthorized|permission denied|invalid api key/i.test(
    getErrorMessage(error)
  );
}

function cleanModelName(name: string): string {
  return name.replace(/^models\//, "");
}

// ============================================
// MODEL FILTER
// ============================================

function isTextModel(model: ModelInfo): boolean {
  if (
    !model.name ||
    !model.supportedGenerationMethods?.includes("generateContent")
  ) {
    return false;
  }

  const name = model.name.toLowerCase();

  const excluded = [
    "embedding",
    "imagen",
    "nano-banana",
    "image",
    "tts",
    "audio",
    "live",
    "veo",
    "video",
    "music",
  ];

  return !excluded.some((word) => name.includes(word));
}

// ============================================
// AUTOMATIC MODEL DISCOVERY
// ============================================

async function getAvailableModels(
  apiKey: string
): Promise<string[]> {
  const foundModels = new Set<string>();
  let pageToken = "";

  do {
    const url = new URL(
      "https://generativelanguage.googleapis.com/v1beta/models"
    );

    url.searchParams.set("pageSize", "100");

    if (pageToken) {
      url.searchParams.set("pageToken", pageToken);
    }

    const response = await fetch(url.toString(), {
      headers: {
        "x-goog-api-key": apiKey,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(
        `Model discovery failed: ${response.status}`
      );
    }

    const data =
      (await response.json()) as ModelsResponse;

    for (const model of data.models || []) {
      if (isTextModel(model)) {
        foundModels.add(cleanModelName(model.name));
      }
    }

    pageToken = data.nextPageToken || "";
  } while (pageToken);

  const available = Array.from(foundModels);

  // Eerste model: Gemini 3.5 Flash Lite.
  // Laatste model: Gemini 3.8 Flash.

  const middleModels = available
    .filter(
      (model) =>
        model !== FIRST_MODEL &&
        model !== LAST_MODEL
    )
    .sort((a, b) => a.localeCompare(b));

  const orderedModels = [
    ...(available.includes(FIRST_MODEL)
      ? [FIRST_MODEL]
      : []),
    ...middleModels,
    ...(available.includes(LAST_MODEL)
      ? [LAST_MODEL]
      : []),
  ];

  return orderedModels.slice(0, MAX_MODELS);
}

// ============================================
// CHAT HISTORY
// ============================================

function prepareHistory(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(
      (item) =>
        item &&
        typeof item.text === "string" &&
        (item.role === "user" ||
          item.role === "assistant")
    )
    .slice(-MAX_HISTORY)
    .map((item) => ({
      role: item.role as "user" | "assistant",
      text: item.text.slice(0, MAX_MESSAGE_LENGTH),
    }));
}

// ============================================
// CONVERSATION BUILDER
// ============================================

function createConversation(
  message: string,
  history: ChatMessage[]
) {
  const contents: {
    role: string;
    parts: { text: string }[];
  }[] = history.map((item) => ({
    role: item.role === "assistant" ? "model" : "user",
    parts: [{ text: item.text }],
  }));

  contents.push({
    role: "user",
    parts: [
      {
        text: `${ONEAI_INSTRUCTIONS}

GEBRUIKERSBERICHT:
${message}`,
      },
    ],
  });

  return contents;
}

// ============================================
// GENERATE ANSWER
// ============================================

async function generateAnswer(
  apiKey: string,
  model: string,
  contents: ReturnType<typeof createConversation>
): Promise<string> {
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/` +
    `${encodeURIComponent(model)}:generateContent`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents,
      generationConfig: {
        maxOutputTokens: 8192,
        temperature: 0.7,
      },
    }),
    cache: "no-store",
  });

  const data =
    (await response.json()) as GenerateResponse;

  if (!response.ok) {
    throw new Error(
      data.error?.message ||
        `Generation failed: ${response.status}`
    );
  }

  const answer = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();

  if (!answer) {
    throw new Error("Empty model response.");
  }

  return answer;
}

// ============================================
// MAIN API ROUTE
// ============================================

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "OneAI is tijdelijk niet beschikbaar." },
        { status: 500 }
      );
    }

    const body = await request.json();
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
    const models = await getAvailableModels(apiKey);

    if (models.length === 0) {
      throw new Error("No suitable text models found.");
    }

    console.log(
      `${APP_NAME}: ${models.length} models found.`
    );

    console.log(
      `${APP_NAME}: first model ${FIRST_MODEL}, last model ${LAST_MODEL}.`
    );

    const contents = createConversation(
      message.trim(),
      history
    );

    let lastError: unknown = null;

    for (const model of models) {
      try {
        console.log(`${APP_NAME}: trying next model.`);

        const reply = await generateAnswer(
          apiKey,
          model,
          contents
        );

        return NextResponse.json({ reply });
      } catch (error) {
        lastError = error;

        console.warn(
          `${APP_NAME}: model attempt failed.`
        );

        if (isAuthenticationError(error)) {
          break;
        }
      }
    }

    console.error(
      `${APP_NAME}: all model attempts failed.`,
      lastError
    );

    return NextResponse.json(
      {
        error:
          "OneAI is momenteel niet beschikbaar. Probeer het straks opnieuw.",
      },
      { status: 503 }
    );
  } catch (error) {
    console.error(`${APP_NAME}: server error.`, error);

    return NextResponse.json(
      {
        error: "Er ging iets mis bij OneAI. Probeer het opnieuw.",
      },
      { status: 500 }
    );
  }
}
