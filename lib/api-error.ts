export async function extractErrorMessage(response: Response): Promise<string> {
  const text = await response.text();
  if (!text) {
    return "Something went wrong. Please try again.";
  }

  try {
    const data = JSON.parse(text);
    if (Array.isArray(data)) {
      return data.join(" ");
    }
    if (data.errors) {
      return Object.values(data.errors).flat().join(" ");
    }
  } catch {
    // Not JSON — the backend also sends plain-text errors (e.g. login's
    // "Invalid email or password."), which are already human-readable,
    // so show them as-is instead of a generic fallback.
    return text;
  }

  return "Something went wrong. Please try again.";
}

// What the person is told when the API refuses, and whether the refusal is "plan limit reached" (the screen then offers an Upgrade link).
export interface ApiRefusal {
  message: string;
  limitReached: boolean;
}

// Turns the API's deliberate refusals into a sentence for the person: 403 limit_reached (plan limit; body has `message`, `limit`) and
// 404 not_found (a record that is not theirs). `noun` is what was being added, e.g. "property"; `missing` is what a 404 means (a unit is added to a property, so a 404 is about the property); anything else uses the generic reader above.
export async function describeApiRefusal(response: Response, noun: string, nouns = `${noun}s`, missing = noun): Promise<ApiRefusal> {
  const copy = response.clone();
  try {
    const body = await copy.json();
    const code = body?.code ?? body?.error ?? body?.message;
    if (response.status === 403 && code === "limit_reached") {
      const own = typeof body?.message === "string" && body.message.trim() ? body.message.trim() : "";
      const fallback = `Your plan allows ${body?.limit ?? "a set number of"} ${body?.limit === 1 ? noun : nouns}, and you have reached it.`;
      return { message: own || fallback, limitReached: true };
    }
    if (response.status === 404 || code === "not_found") {
      return { message: `We could not find that ${missing}.`, limitReached: false };
    }
  } catch {
    // Not JSON: fall through to the generic reader.
  }
  return { message: await extractErrorMessage(response), limitReached: false };
}

export class SessionExpiredError extends Error {
  constructor() {
    super("Your session expired. Please log in again.");
  }
}
