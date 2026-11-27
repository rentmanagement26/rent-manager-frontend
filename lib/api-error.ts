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

// Turns the API's deliberate refusals into a sentence for the person: 403 limit_reached (plan limit) and 404 not_found
// (a record that is not theirs). `noun` is what was being added, e.g. "property"; anything else uses the generic reader above.
export async function friendlyApiError(response: Response, noun: string, nouns = `${noun}s`): Promise<string> {
  const copy = response.clone();
  try {
    const body = await copy.json();
    const code = body?.code ?? body?.error ?? body?.message;
    if (response.status === 403 && code === "limit_reached") {
      return `Your plan's limit for ${nouns} has been reached. Upgrade your plan to add more.`;
    }
    if (response.status === 404 || code === "not_found") {
      return `We could not find that ${noun}.`;
    }
  } catch {
    // Not JSON: fall through to the generic reader.
  }
  return extractErrorMessage(response);
}

export class SessionExpiredError extends Error {
  constructor() {
    super("Your session expired. Please log in again.");
  }
}
