"use client";
// Career → Portfolio (req6 P1, P18): your portfolios as tiles (whole tile opens it; copy or create a link on the tile),
// and "Build from my details" which seeds a first portfolio from your profile facts and opens the layout picker.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Copy, GitBranch, Link2, Loader2, Plus, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { useFacts } from "@/lib/career/store";
import { initDocs, useDocs, useVersions } from "@/lib/career/docs";
import { countItems } from "@/lib/portfolio/model";
import { writePortfolio } from "@/lib/portfolio/write";
import { defaultNow } from "@/lib/looks";
import { CATALOGUE } from "@/lib/looks/catalogue";
import { createLink, createPortfolio, isLive, listLinks, portfoliosOf, pVersionsOf, shareUrl, type PDoc, type ShareLink } from "@/lib/portfolio/store";
import { Button, cn } from "@/components/ui";

export const ago = (t: number) => { const s = (Date.now() - t) / 1000; return s < 60 ? "just now" : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : s < 86400 * 30 ? `${Math.round(s / 86400)} days ago` : new Date(t).toLocaleDateString(); };

export function useLinks() {
  const user = useStore((s) => s.user);
  const [links, setLinks] = useState<ShareLink[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const reload = () => { if (!user) { setLinks([]); return; } listLinks().then(setLinks).catch((e) => setErr(e.message)); };
  useEffect(reload, [user]);
  return { links, err, reload, signedIn: !!user };
}

export function PortfolioList() {
  const router = useRouter();
  const docs = useDocs((s) => s.rows);
  const versions = useVersions((s) => s.rows);
  const facts = useFacts((s) => s.facts);
  useEffect(() => { initDocs(); useFacts.getState().init(); }, []);
  const list = useMemo(() => portfoliosOf(docs).sort((a, b) => b.updated - a.updated), [docs]);
  const { links, reload, signedIn } = useLinks();
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const factList = useMemo(() => Object.values(facts), [facts]);

  const [stage, setStage] = useState<string | null>(null);
  const build = async () => {
    setStage("Choosing what to show"); const c = await writePortfolio(factList, setStage); setStage(null);
    const first = CATALOGUE["portfolio-palette"].find((p) => p.id === defaultNow("portfolio-palette"))?.swatch?.[0];
    const d = createPortfolio(first ? { ...c, theme: { ...c.theme, accent: first } } : c, { title: list.length ? `Portfolio ${list.length + 1}` : "My portfolio" });
    router.push(`/career/portfolio/${d.id}`);
  };
  const copy = async (d: PDoc) => {
    setBusy(d.id);
    try {
      let l = links?.find((x) => x.document_id === d.id && isLive(x, d));
      if (!l) { l = await createLink(d.id, { label: "Copied from the list" }); reload(); }
      await navigator.clipboard.writeText(shareUrl(l.token)).catch(() => {});
      setCopied(d.id); setTimeout(() => setCopied(null), 1800);
    } catch (e) { alert(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(null); }
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex gap-2">
          <Link href="/design/portfolio" className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-panel px-3 py-2 text-[13px] text-mute hover:text-text">See the layouts</Link>
          <Button variant="primary" onClick={() => void build()} disabled={!!stage}>{stage ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}{stage ? `${stage}…` : list.length ? "New portfolio" : "Build from my details"}</Button>
        </div>
      </div>

      {!list.length && (
        <div className="card grid place-items-center gap-2 px-6 py-12 text-center">
          <Sparkles size={22} className="text-accent" />
          <div className="display text-lg font-semibold">Start from what you already have</div>
          <p className="max-w-md text-sm text-mute">Ascent builds a first portfolio from your jobs, projects, skills and education in My details{factList.length ? "" : " (import a resume there first for the best start)"}. You pick a layout, edit anything, and share a link when you&apos;re ready.</p>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((d) => {
          const vs = pVersionsOf(versions, d.id);
          const pub = vs.find((v) => v.id === d.activeVersion) ?? vs[0];
          const live = (links ?? []).filter((l) => l.document_id === d.id && isLive(l, d));
          const base = d.parentId ? asTitle(docs, d.parentId) : null;
          return (
            <div key={d.id} className="card card-hover relative flex flex-col gap-2 p-4">
              <Link href={`/career/portfolio/${d.id}`} className="absolute inset-0 rounded-[inherit]" aria-label={`Open ${d.title}`} />
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-[15px] font-semibold">{d.title}</div>
                  <div className="text-[12px] text-mute">{d.role === "variant" ? <span className="inline-flex items-center gap-1"><GitBranch size={11} />variant of {base ?? "a base"}</span> : "base"}{d.target ? ` · ${d.target}` : ""}</div>
                </div>
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px]", live.length ? "bg-ok/15 text-ok" : "bg-panel2 text-faint")}>{live.length ? `${live.length} live link${live.length === 1 ? "" : "s"}` : "not shared"}</span>
              </div>
              <div className="text-[12px] text-faint" title={new Date(d.updated).toLocaleString()}>Updated {ago(d.updated)} · v{pub?.n ?? 0} published · {countItems(d.draft)} items · {d.draft.theme.layout ?? "no layout yet"}</div>
              <div className="relative z-10 mt-auto flex gap-2 pt-1">
                {signedIn && <Button size="sm" disabled={busy === d.id} onClick={() => copy(d)}>{busy === d.id ? <Loader2 size={13} className="animate-spin" /> : copied === d.id ? <Link2 size={13} /> : <Copy size={13} />}{copied === d.id ? "Copied" : live.length ? "Copy link" : "Create and copy link"}</Button>}
              </div>
            </div>
          );
        })}
      </div>
      {!signedIn && list.length > 0 && <p className="w-fit rounded-xl bg-panel px-3 py-2 text-[13px] text-mute">Sign in to share: links are stored in your account so others can open them.</p>}
    </div>
  );
}
const asTitle = (docs: Record<string, { title: string }>, id: string) => docs[id]?.title;
