"use client";
// Settings that Learn and Career share: you, the look, the AI key, privacy and the account. Everything that belongs to one
// of the two is on that one's own page (/learn/settings, /career/settings).
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, LogOut, PlugZap, RefreshCw, Trash2 } from "lucide-react";
import { DEFAULT_VISUALS } from "@/components/viz/Frame";
import { useStore } from "@/lib/store";
import { useOptions } from "@/lib/looks";
import { chat, getKeys, listModels, setKeys, type Keys, type Provider } from "@/lib/ai";
import { cloudEnabled } from "@/lib/supabase";
import { MOVED } from "@/lib/sitemap";
import { Spinner } from "@/components/Work";
import { AiBasics } from "@/components/interview/AiSettingsPanel";
import { Section, SettingsFrame, Tick, input } from "@/components/settings/Frame";
import { LookChoices } from "@/components/shell/Light";
import { Button, cn } from "@/components/ui";
import type { Settings } from "@/lib/types";

const Privacy = dynamic(() => import("@/components/settings/Privacy"), { ssr: false, loading: () => <p className="text-[14px] text-mute">Loading…</p> });

const PROVIDERS: { id: Provider; name: string; note: string; keyLabel: string; keyHint: string; modelField: "geminiModel" | "claudeModel" | "openaiModel" | "localModel" }[] = [
  { id: "gemini", name: "Gemini", note: "Google AI Studio key. A free tier is available.", keyLabel: "Gemini API key", keyHint: "aistudio.google.com → Get API key", modelField: "geminiModel" },
  { id: "claude", name: "Claude", note: "Anthropic API key, called directly from this browser.", keyLabel: "Claude API key", keyHint: "console.anthropic.com → API keys", modelField: "claudeModel" },
  { id: "openai", name: "OpenAI", note: "OpenAI API key. Also enables OpenAI Realtime voice.", keyLabel: "OpenAI API key", keyHint: "platform.openai.com → API keys", modelField: "openaiModel" },
  { id: "local", name: "local-server", note: "Your own OpenAI-compatible server (/v1/chat/completions).", keyLabel: "Access key (optional)", keyHint: "Sent as a Bearer token", modelField: "localModel" },
];
/** the provider you use, its key and model, and a check that it answers */
function AiKey() {
  const settings = useStore((x) => x.settings), setSettings = useStore((x) => x.setSettings);
  const [keys, setK] = useState<Keys>({ gemini: "", claude: "", openai: "", local: "" });
  const [models, setModels] = useState<string[]>([]);
  const [test, setTest] = useState<{ state: "idle" | "busy" | "ok" | "bad"; msg: string }>({ state: "idle", msg: "" });

  useEffect(() => { setK(getKeys()); }, []);
  useEffect(() => { setModels([]); setTest({ state: "idle", msg: "" }); }, [settings.provider]);

  const prov = PROVIDERS.find((p) => p.id === settings.provider)!;
  const saveKey = (v: string) => { const next = { ...keys, [prov.id]: v.trim() }; setK(next); setKeys(next); };
  const insecureLocal = settings.provider === "local" && typeof window !== "undefined" && window.location.protocol === "https:" && /^http:\/\/(?!localhost|127\.0\.0\.1)/.test(settings.localUrl);

  const runTest = async () => {
    setTest({ state: "busy", msg: "" });
    try {
      const reply = await chat(settings, "Reply with exactly: ready", [{ role: "user", content: "ping" }], { maxTokens: 40 });
      setTest({ state: "ok", msg: `Connected. The model replied “${reply.trim().slice(0, 60)}”.` });
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      setTest({ state: "bad", msg: /failed to fetch|networkerror|load failed/i.test(m) ? `${m}. The browser could not reach the server: check the URL, that the server allows cross-origin requests from this site, and (for local-server) that this device is on the same network.` : m });
    }
  };
  const loadModels = async () => {
    setTest({ state: "busy", msg: "" });
    try {
      const list = await listModels(settings, settings.provider);
      setModels(list);
      if (list.length && !settings[prov.modelField]) setSettings({ [prov.modelField]: list[0] } as Partial<Settings>);
      setTest({ state: "ok", msg: `${list.length} models available.` });
    } catch (e) { setTest({ state: "bad", msg: e instanceof Error ? e.message : String(e) }); }
  };
  return (
    <>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4" role="radiogroup" aria-label="AI provider">
          {PROVIDERS.map((p) => (
            <button key={p.id} role="radio" aria-checked={settings.provider === p.id} onClick={() => setSettings({ provider: p.id })}
              className={cn("rounded-xl border p-3.5 text-left transition", settings.provider === p.id ? "border-accent/60 bg-accent/5" : "border-line bg-panel2 hover:border-line2")}>
              <div className="flex items-center justify-between text-sm font-semibold">{p.name}{(p.id === "local" ? settings.localUrl && settings.localModel : keys[p.id]) ? <Check size={14} className="text-ok" /> : null}</div>
              <div className="mt-1 text-[12px] leading-snug text-mute">{p.note}</div>
            </button>
          ))}
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {settings.provider === "local" && (
            <label className="block text-[13px] text-mute sm:col-span-2">Server URL
              <input className={cn(input, "mt-1.5 font-mono")} value={settings.localUrl} onChange={(e) => setSettings({ localUrl: e.target.value.trim() })} placeholder="https://my-machine.tailnet.ts.net" spellCheck={false} />
            </label>
          )}
          <label className="block text-[13px] text-mute">{prov.keyLabel}
            <input className={cn(input, "mt-1.5 font-mono")} type="password" autoComplete="off" value={keys[prov.id]} onChange={(e) => saveKey(e.target.value)} placeholder="Paste key" />
            <span className="mt-1 block text-[11.5px] text-faint">{prov.keyHint}</span>
          </label>
          <label className="block text-[13px] text-mute">Model
            <input className={cn(input, "mt-1.5 font-mono")} list="model-list" value={settings[prov.modelField]} onChange={(e) => setSettings({ [prov.modelField]: e.target.value.trim() } as Partial<Settings>)} placeholder={settings.provider === "local" ? "Load models to pick one" : ""} spellCheck={false} />
            <datalist id="model-list">{models.map((m) => <option key={m} value={m} />)}</datalist>
            <span className="mt-1 block text-[11.5px] text-faint">Stronger models catch more bugs; fast ones are fine for hints.</span>
          </label>
        </div>
        {insecureLocal && <p className="mt-4 rounded-xl border border-warn/30 bg-warn/10 p-3 text-[13px] leading-relaxed text-warn">This page is served over HTTPS, so the browser will block a plain <code>http://</code> address unless it is <code>localhost</code>. Use the server&apos;s HTTPS address (for Tailscale, the <code>https://…ts.net</code> name), or run this portal locally.</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button variant="primary" disabled={test.state === "busy"} onClick={runTest}>{test.state === "busy" ? <Spinner label="Working" /> : <><PlugZap size={15} />Test connection</>}</Button>
          <Button disabled={test.state === "busy"} onClick={loadModels}><RefreshCw size={15} />Load available models</Button>
        </div>
        {test.msg && <p role="status" className={cn("mt-3 rounded-xl border p-3 text-[13px] leading-relaxed", test.state === "ok" ? "border-ok/30 bg-ok/10 text-ok" : "border-bad/30 bg-bad/10 text-bad")}>{test.msg}</p>}
    </>
  );
}

export default function SettingsPage() {
  const s = useStore(), { settings, setSettings } = s, [confirmReset, setConfirmReset] = useState(false), router = useRouter(), admin = useOptions((x) => x.admin), ui = settings.ui, visuals = settings.visuals ?? DEFAULT_VISUALS;
  // links from before the settings were split still arrive in the right place
  useEffect(() => { const go = () => { const to = MOVED[location.hash.slice(1)]; if (to?.startsWith("/settings")) location.hash = to.split("#")[1]; else if (to) router.replace(to); }; go(); addEventListener("hashchange", go); return () => removeEventListener("hashchange", go); }, [router]);
  const exportData = () => {
    const blob = new Blob([JSON.stringify({ settings: s.settings, progress: s.progress, activity: s.activity, notes: s.notes, custom: s.custom, attempts: s.attempts, exportedAt: new Date().toISOString() }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `ascent-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <SettingsFrame which="common">
      <Section id="you" title="You">
        <label className="block max-w-sm text-[14px] text-mute">What should we call you?
          <input className={cn(input, "mt-1.5")} value={settings.name} onChange={(e) => setSettings({ name: e.target.value })} placeholder="First name" />
        </label>
      </Section>

      <Section id="look" title="Look" sub="Day, night or automatic, and the colour of the light. The same choices are in the menu.">
        <LookChoices className="max-w-md" />
        {admin && <p className="mt-4 text-[14px] text-mute">You see everything, because you are an admin. <Link href="/admin" className="font-medium text-accent underline underline-offset-2">Choose what others can pick</Link></p>}
        <div className="mt-5 grid gap-2">
          <Tick title="Keep the menu open" on={ui?.pane !== "auto"} onChange={(v) => setSettings({ ui: { ...ui, pane: v ? "open" : "auto" } })}>Off, only its icons stay. Point at them for their names, or left of them for the whole menu. The pin at the top of the menu does the same.</Tick>
          <Tick title="Reduce motion" on={visuals.motion === "reduced"} onChange={(v) => setSettings({ visuals: { ...visuals, motion: v ? "reduced" : "auto" } })}>Transitions jump instead of animating. Off follows your device setting.</Tick>
        </div>
      </Section>

      <Section id="ai" title="AI" sub="One key for everything the AI does in Learn and Career. Keys are stored only in this browser and sent only to the provider you pick; they are never saved to your account or to our server.">
        <AiKey />
        <div className="mt-7 border-t border-line pt-6"><AiBasics /></div>
      </Section>

      <Section id="privacy" title="Privacy" sub="What Ascent works out about you, what it records, who sees it and how long it is kept.">
        <Privacy />
      </Section>

      <Section id="account" title="Account and data">
        {s.user ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-panel2 p-4">
            <div><div className="text-sm font-semibold">{s.user.email}</div><div className="text-[12.5px] text-mute">{s.syncing ? "Syncing…" : s.syncError ? `Sync problem: ${s.syncError}` : "Progress, notes and reviews are saved to your account."}</div></div>
            <Button onClick={() => s.signOut()}><LogOut size={15} />Sign out</Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-line p-4">
            <div className="text-[13.5px] text-mute">{cloudEnabled ? "You are in guest mode: everything is saved in this browser only." : "Cloud sync is not configured for this deployment. Everything is saved in this browser."}</div>
            {cloudEnabled && <Link href="/login"><Button variant="primary">Sign in to sync</Button></Link>}
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={exportData}><Download size={15} />Download a backup</Button>
          {confirmReset ? (
            <span className="flex items-center gap-2 text-[13px] text-bad">Erase all progress on this device{s.user ? " (your account copy stays)" : ""}?<Button size="sm" variant="danger" onClick={() => { s.resetAll(); setConfirmReset(false); }}>Yes, erase</Button><Button size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>Keep it</Button></span>
          ) : <Button variant="danger" onClick={() => setConfirmReset(true)}><Trash2 size={15} />Reset this device</Button>}
        </div>
      </Section>
    </SettingsFrame>
  );
}
