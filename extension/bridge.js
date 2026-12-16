// Runs only on Ascent's own pages. Ascent sends your details, saved answers and resume PDFs here; the extension keeps
// them on this device (chrome.storage.local). In return it hands Ascent the jobs you clipped, the jobs you marked as
// applied and the new answers you typed into forms, so Ascent can ask whether to save them. Nothing goes anywhere else.
(() => {
  const post = (msg) => window.postMessage({ source: "ascent-ext", ...msg }, window.location.origin);
  const hello = () => chrome.storage.local.get(["syncedAt", "clips", "answers", "applied"], (s) => post({ type: "hello", version: chrome.runtime.getManifest().version, syncedAt: s.syncedAt ?? null, clips: s.clips ?? [], answers: s.answers ?? [], applied: s.applied ?? [] }));
  window.addEventListener("message", (e) => {
    if (e.source !== window || e.origin !== window.location.origin || e.data?.source !== "ascent-page") return;
    const m = e.data;
    if (m.type === "ping") hello();
    if (m.type === "sync" && m.payload) chrome.storage.local.set({ profile: m.payload, syncedAt: Date.now() }, () => post({ type: "synced", syncedAt: Date.now() }));
    if (m.type === "ack-inbox") chrome.storage.local.get(["clips", "answers", "applied"], (s) => {
      const clips = (s.clips ?? []).filter((c) => !(m.clips ?? []).includes(c.id));
      const answers = (s.answers ?? []).filter((a) => !(m.answers ?? []).includes(a.id));
      const applied = (s.applied ?? []).filter((a) => !(m.applied ?? []).includes(a.id));
      chrome.storage.local.set({ clips, answers, applied }, hello);
    });
  });
  hello();
})();
