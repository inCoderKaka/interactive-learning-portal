// One-time move of preferences that used to live only in this browser's localStorage into `Settings`, so they
// sync with the account like every other preference. Runs at start-up; each old key is removed once adopted.
import type { Settings } from "../types";
import type { Stamps } from "./sync";

/** Stamp for adopted values: they upload when the account has none, but any saved value beats them. */
const ADOPTED = 1;

function take(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return undefined;
    localStorage.removeItem(key);
    try { return JSON.parse(raw); } catch { return raw; }
  } catch {
    return undefined;
  }
}

export function adoptLegacyPrefs(settings: Settings, stamps: Stamps): { settings: Settings; stamps: Stamps } {
  const s: Settings = { ...settings }, st: Stamps = { ...stamps };
  const adopt = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    s[key] = value;
    if (!st[key]) st[key] = ADOPTED;
  };

  const reader = take("ascent:reader:v1");
  if (reader && typeof reader === "object" && !s.reader) adopt("reader", reader as Settings["reader"]);

  const ui = { ...s.ui };
  const rail = take("ascent:tree:rail"), hidden = take("ascent:notes-hidden"), color = take("ascent:note-color");
  if (rail !== undefined && ui.treeRail === undefined) ui.treeRail = String(rail) !== "0";
  if (hidden !== undefined && ui.notesHidden === undefined) ui.notesHidden = String(hidden) === "1";
  if (typeof color === "string" && !ui.noteColor) ui.noteColor = color as NonNullable<Settings["ui"]>["noteColor"];
  if (JSON.stringify(ui) !== JSON.stringify(s.ui ?? {})) adopt("ui", ui);

  const presets = take("ascent:mock-presets:v1");
  if (Array.isArray(presets) && presets.length && !s.mockPresets) adopt("mockPresets", presets as Settings["mockPresets"]);

  const imp = take("ascent:import-config");
  if (imp && typeof imp === "object" && !s.importConfig) {
    const c = imp as NonNullable<Settings["importConfig"]>;
    adopt("importConfig", { steps: c.steps, approvals: c.approvals, checkpoints: c.checkpoints, dev: { tune: c.dev?.tune ?? {}, sections: null } });
  }

  // the game sound toggle lived inside the local play state
  try {
    const play = JSON.parse(localStorage.getItem("ascent:play:v1") || "null");
    if (play && typeof play.sound === "boolean") {
      if (s.play?.sound === undefined && play.sound === false) adopt("play", { ...s.play, sound: false });
      delete play.sound;
      localStorage.setItem("ascent:play:v1", JSON.stringify(play));
    }
  } catch { /* nothing to move */ }

  return { settings: s, stamps: st };
}
