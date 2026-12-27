// fetch, with a reason a person can act on. A browser only says "Failed to fetch" when it can't get through; every place that
// shows an error would show that. Stopping a call on purpose still throws its own AbortError. Pure module, apart from fetch.

const WHO: [RegExp, string][] = [[/api\.anthropic\.com/, "Claude"], [/generativelanguage\.googleapis\.com/, "Gemini"], [/api\.openai\.com/, "OpenAI"], [/api\.github\.com/, "GitHub"]];

export function whyNoAnswer(e: unknown, url: string, online = true): Error {
  const name = (e as { name?: string } | null)?.name;
  if (name === "AbortError") return e as Error;
  const own = !/^https?:/i.test(url), known = WHO.find(([re]) => re.test(url))?.[1], who = own ? "Ascent" : known ?? new URL(url).host;
  const text = name === "TimeoutError" ? `${who} took too long to answer. Try again.`
    : !online ? "You seem to be offline. Check your connection and try again."
      : own || known ? `Couldn't reach ${who}. Check your connection and try again.`
        : `Couldn't reach the AI server at ${who}. Check that it is running and that its address in Settings is right.`;
  return new Error(text, { cause: e });
}

export async function reach(url: string, init?: RequestInit): Promise<Response> {
  try { return await fetch(url, init); } catch (e) { throw whyNoAnswer(e, url, typeof navigator === "undefined" || navigator.onLine !== false); }
}

/** The answer as JSON; when it isn't JSON (an error page), an empty object, so the caller's own message is shown. */
export const answer = async <T extends object>(res: Response): Promise<Partial<T>> => { try { return await res.json() as T; } catch { return {}; } };
