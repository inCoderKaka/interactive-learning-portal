// The interviewer may choose to say nothing. A model that is asked for text can answer with a token, which must never
// be shown or spoken; a model that speaks by itself has no such token and must simply not be told about one.

export const SILENCE = "[silence]";

const letters = (t: string) => t.toLowerCase().replace(/[^a-z]+/g, " ").trim();
const QUIET = /^(?:(?:i )?(?:stay|stays|staying|remain|remains|remaining|keep|keeps|keeping|stay in|long|brief|short) )?(?:silence|silent|silently|quiet|quietly|no response|no reply|says nothing|say nothing|pause|pauses|waits|waiting|listening|listens|nods)$/;

/** True when a whole line only says that nothing is said: "[silence]", "Silence.", "(stays silent)", "*pauses*". */
export function isSilence(text: string): boolean {
  const t = letters(text);
  if (!t) return !!text.trim(); // "…" or "[ ]"
  // a bare "waiting" or "pause" could be real speech; without brackets only the plain words for silence count
  return QUIET.test(t) && (/^[\s"']*[[(*<_{]/.test(text) || /^(?:silence|silent)$/.test(t) || /^(?:stay|stays|staying|remain|remains|remaining) (?:silent|quiet)$/.test(t));
}

/** The line with stage directions about silence taken out; "" when nothing is left to say. */
export function withoutSilence(text: string): string {
  if (isSilence(text)) return "";
  const out = text.replace(/[[(*<{]+\s*([a-z ]{4,24}?)[.…\s]*[\])*>}]+/gi, (m, inner: string) => (QUIET.test(letters(inner)) ? " " : m)).replace(/[ \t]{2,}/g, " ").trim();
  return isSilence(out) ? "" : out;
}

/** The same, for a reply that arrives in pieces: holds back only what could still turn out to be a silence token. */
export async function* speakable(chunks: AsyncIterable<string>): AsyncGenerator<string> {
  let held = "", any = false;
  for await (const c of chunks) {
    held += c;
    if (!any) {
      // the opening words decide whether the whole reply is a silence
      const t = letters(held);
      if (/^\s*\[\s*silen(?:ce|t)\s*\]/i.test(held)) return;
      if (!t || "silence".startsWith(t) || "silent".startsWith(t) || isSilence(held)) continue;
    }
    // a bracket still open near the end may be one of ours: wait for it to close
    const open = Math.max(held.lastIndexOf("["), held.lastIndexOf("("), held.lastIndexOf("*"));
    const wait = open >= 0 && held.length - open < 28 && !/[\])*]/.test(held.slice(open + 1));
    const ready = wait ? held.slice(0, open) : held;
    held = wait ? held.slice(open) : "";
    const lead = /^\s*/.exec(ready)![0], tail = /\s*$/.exec(ready)![0], body = withoutSilence(ready);
    if (body) { yield (any ? lead : "") + body + (ready.trim() ? tail : ""); any = true; }
    else if (any && ready && !ready.trim()) yield ready;
  }
  const rest = withoutSilence(held);
  if (rest) yield (any ? /^\s*/.exec(held)![0] : "") + rest;
}

/** Drop the lines of a prompt that talk about the token: for engines whose every output is heard. */
export const withoutToken = (text: string) => text.split("\n").filter((l) => !l.includes(SILENCE)).join("\n");
