import "server-only";

export type GeminiResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      reason:
        | "not_configured"
        | "rate_limited"
        | "blocked"
        | "truncated"
        | "bad_response"
        | "unavailable";
    };

type GeminiOptions = {
  system: string;
  prompt: string;
  maxOutputTokens?: number;
};

type GenerationConfig = {
  temperature: number;
  maxOutputTokens: number;
  responseMimeType?: "application/json";
  responseSchema?: object;
};

type GeminiCandidate = {
  finishReason?: string;
  content?: {
    parts?: Array<{ text?: string }>;
  };
};

type GeminiApiResponse = {
  candidates?: GeminiCandidate[];
  promptFeedback?: {
    blockReason?: string;
  };
};

// Keep API failures simple for pages and server actions.
export function friendlyAiError(
  reason:
    | "not_configured"
    | "rate_limited"
    | "blocked"
    | "truncated"
    | "bad_response"
    | "unavailable",
): string {
  switch (reason) {
    case "not_configured":
      return "AI is not set up yet.";
    case "rate_limited":
      return "The AI is busy. Please try again in a moment.";
    case "blocked":
      return "The AI could not answer this request.";
    case "truncated":
      return "The answer was cut short. Please try again.";
    case "bad_response":
      return "The AI returned an unreadable answer.";
    case "unavailable":
      return "The AI is unavailable. Please try again.";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseApiResponse(value: unknown): GeminiApiResponse | null {
  if (!isRecord(value)) {
    return null;
  }

  const candidatesValue = value.candidates;
  let candidates: GeminiCandidate[] | undefined;

  if (Array.isArray(candidatesValue)) {
    candidates = [];

    for (const candidateValue of candidatesValue) {
      if (!isRecord(candidateValue)) {
        continue;
      }

      const candidate: GeminiCandidate = {};
      if (typeof candidateValue.finishReason === "string") {
        candidate.finishReason = candidateValue.finishReason;
      }

      if (isRecord(candidateValue.content)) {
        const partsValue = candidateValue.content.parts;
        if (Array.isArray(partsValue)) {
          const parts: Array<{ text?: string }> = [];
          for (const partValue of partsValue) {
            if (isRecord(partValue) && typeof partValue.text === "string") {
              parts.push({ text: partValue.text });
            }
          }
          candidate.content = { parts };
        }
      }

      candidates.push(candidate);
    }
  }

  const promptFeedbackValue = value.promptFeedback;
  let promptFeedback: GeminiApiResponse["promptFeedback"];
  if (isRecord(promptFeedbackValue) &&
      typeof promptFeedbackValue.blockReason === "string") {
    promptFeedback = { blockReason: promptFeedbackValue.blockReason };
  }

  return { candidates, promptFeedback };
}

async function requestText(
  opts: GeminiOptions,
  generationConfig: GenerationConfig,
): Promise<GeminiResult<string>> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;

  if (!apiKey?.trim() || !model?.trim()) {
    return { ok: false, reason: "not_configured" };
  }

  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/` +
    `${model.trim()}:generateContent`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: opts.system }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: opts.prompt }],
          },
        ],
        generationConfig,
      }),
      signal: AbortSignal.timeout(25000),
    });

    if (response.status === 429) {
      return { ok: false, reason: "rate_limited" };
    }

    if (!response.ok) {
      return { ok: false, reason: "unavailable" };
    }

    let value: unknown;
    try {
      value = await response.json();
    } catch {
      return { ok: false, reason: "bad_response" };
    }

    const data = parseApiResponse(value);
    if (data === null) {
      return { ok: false, reason: "bad_response" };
    }

    if (data.promptFeedback?.blockReason) {
      return { ok: false, reason: "blocked" };
    }

    const candidate = data.candidates?.[0];
    if (candidate?.finishReason === "SAFETY") {
      return { ok: false, reason: "blocked" };
    }
    if (candidate?.finishReason === "MAX_TOKENS") {
      return { ok: false, reason: "truncated" };
    }

    const text =
      candidate?.content?.parts
        ?.map((part) => part.text ?? "")
        .join("")
        .trim() ?? "";

    if (!text) {
      return { ok: false, reason: "bad_response" };
    }

    return { ok: true, data: text };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

// Generate a normal text answer with a low temperature.
export async function generateText(
  opts: GeminiOptions,
): Promise<GeminiResult<string>> {
  return requestText(opts, {
    temperature: 0.3,
    maxOutputTokens: opts.maxOutputTokens ?? 4096,
  });
}

// Generate JSON that follows the supplied response schema.
export async function generateJson<T>(
  opts: GeminiOptions & { schema: object },
): Promise<GeminiResult<T>> {
  const result = await requestText(opts, {
    temperature: 0.5,
    maxOutputTokens: opts.maxOutputTokens ?? 4096,
    responseMimeType: "application/json",
    responseSchema: opts.schema,
  });

  if (!result.ok) {
    return result;
  }

  try {
    const data = JSON.parse(result.data) as T;
    return { ok: true, data };
  } catch {
    return { ok: false, reason: "bad_response" };
  }
}
