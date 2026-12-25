"use client";
// Career → Portfolio (req6 P1, P18): your portfolios as tiles, each with a small picture of the real page. The whole tile
// opens it; its menu renames, copies and deletes (with Undo).
// Also "Build from my details" which seeds a first portfolio from your profile facts and opens the layout picker.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, CopyPlus, Ellipsis, GitBranch, Link2, Loader2, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useFacts } from "@/lib/career/store";
import { initDocs, useDocs, useVersions } from "@/lib/career/docs";
import { toast } from "@/lib/career/apply/actions";
import { countItems } from "@/lib/portfolio/model";
import { writePortfolio } from "@/lib/portfolio/write";
import { defaultNow } from "@/lib/looks";
import { DRAWINGS, readLooks } from "@/lib/portfolio/shows/drawings";
import { CATALOGUE } from "@/lib/looks/catalogue";
import { createLink, createPortfolio, deletePortfolio, duplicatePortfolio, isLive, listLinks, nextTitle, portfoliosOf, renamePortfolio, undeletePortfolio, pVersionsOf, shareUrl, type PDoc, type ShareLink } from "@/lib/portfolio/store";
import { Button } from "@/components/ui";
import { Menu, MenuItem } from "./Menu";
import { PortfolioView } from "./View";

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

  const [naming, setNaming] = useState<string | null>(null);
  const [stage, setStage] = useState<string | null>(null);
  const build = async () => {
    setStage("Choosing what to show"); const { content: c, ideas } = await writePortfolio(factList, setStage); setStage(null);
    const first = CATALOGUE["portfolio-palette"].find((p) => p.id === defaultNow("portfolio-palette"))?.swatch?.[0];
    const drawings = readLooks(Object.fromEntries(DRAWINGS.map((k) => [k, defaultNow(`drawing-${k}`)]).filter(([, l]) => l !== "plain")));
    const d = createPortfolio({ ...c, theme: { ...c.theme, ...(first ? { accent: first } : {}), ...(drawings ? { drawings } : {}) } }, { title: nextTitle(), ideas });
    router.push(`/career/portfolio/${d.id}`);
  };
  const copy = async (d: PDoc) => {
    setBusy(d.id);
    try {
      let l = links?.find((x) => x.document_id === d.id && isLive(x, d));
      if (!l) { l = await createLink(d.id, { label: "Copied from the list" }); reload(); }
      await navigator.clipboard.writeText(shareUrl(l.token)).catch(() => {});
      setCopied(d.id); setTimeout(() => setCopied(null), 1800);
    } catch (e) { toast(e instanceof Error ? e.message : String(e)); }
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
          const base = d.parentId ? docs[d.parentId] : undefined, kids = list.filter((x) => x.parentId === d.id).length;
          const about = [d.role === "variant" && base && !base.deleted ? `Variant of ${base.title}` : "", d.target ?? "", kids ? `${kids} variant${kids === 1 ? "" : "s"}` : "", `Edited ${ago(d.updated)}`].filter(Boolean).join(" · ");
          const remove = () => { deletePortfolio(d); toast(`Deleted “${d.title}”.${live.length ? " Its links stopped working." : ""}`, () => undeletePortfolio(d.id)); };
          return (
            <div key={d.id} className="card card-hover group relative flex flex-col">
              <Link href={`/career/portfolio/${d.id}`} className="absolute inset-0 z-[1] rounded-[inherit]" aria-label={`Open ${d.title}`} />
              <Picture d={d} />
              <div className="flex flex-1 flex-col gap-2.5 p-3.5">
                <div className="flex items-start gap-1">
                  <div className="min-w-0 flex-1">
                    {naming === d.id
                      ? <input autoFocus aria-label="Name" defaultValue={d.title} onFocus={(e) => e.target.select()} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { e.currentTarget.value = d.title; e.currentTarget.blur(); } }} onBlur={(e) => { renamePortfolio(d, e.target.value); setNaming(null); }} className="relative z-10 w-full rounded-md border border-accent/60 bg-bg px-1.5 py-0.5 text-[15px] font-semibold outline-none" />
                      : <div className="truncate text-[15px] font-semibold" title={d.title}>{d.role === "variant" && <GitBranch size={13} className="mr-1 inline text-faint" aria-hidden />}{d.title}</div>}
                    <div className="text-[12px] text-mute" title={`Edited ${new Date(d.updated).toLocaleString()}. Links show v${pub?.n ?? 0}. ${countItems(d.draft)} entries.`}>{about}</div>
                  </div>
                  <Menu label={`More for ${d.title}`} icon={<Ellipsis size={16} />} className="z-10 -mr-1.5 -mt-1"><MenuItem icon={<Pencil size={14} />} onClick={() => setNaming(d.id)}>Rename</MenuItem><MenuItem icon={<CopyPlus size={14} />} onClick={() => { const n = duplicatePortfolio(d); toast(`Made “${n.title}”`, () => deletePortfolio(n)); }}>Duplicate</MenuItem><MenuItem icon={<Trash2 size={14} />} bad onClick={remove}>Delete</MenuItem></Menu>
                </div>
                <div className="relative z-10 mt-auto flex items-center gap-2.5">
                  {signedIn && <Button size="sm" disabled={busy === d.id} onClick={() => copy(d)}>{busy === d.id ? <Loader2 size={13} className="animate-spin" /> : copied === d.id ? <Link2 size={13} /> : <Copy size={13} />}{copied === d.id ? "Copied" : live.length ? "Copy link" : "Create and copy link"}</Button>}
                  {live.length > 0 && <span className="inline-flex items-center gap-1.5 text-[12px] text-ok"><span className="h-1.5 w-1.5 rounded-full bg-ok" />{live.length} live link{live.length === 1 ? "" : "s"}</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {!signedIn && list.length > 0 && <p className="w-fit rounded-xl bg-panel px-3 py-2 text-[13px] text-mute">Sign in to share: links are stored in your account so others can open them.</p>}
    </div>
  );
}

/** The top of the page itself, small. Drawn once it is near the screen, so a long list stays quick. */
function Picture({ d }: { d: PDoc }) {
  const box = useRef<HTMLDivElement>(null), [near, setNear] = useState(false);
  useEffect(() => { const el = box.current; if (!el) return; const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "200px" }); io.observe(el); return () => io.disconnect(); }, []);
  // zoom scales px but not percentages: the height is divided by it, the width is not (as in the layout cards)
  return <div ref={box} aria-hidden inert className="h-40 overflow-hidden rounded-t-[inherit] border-b border-line bg-panel2">{near && <div style={{ zoom: 0.3, height: `${160 / 0.3}px`, width: "100%" }}><PortfolioView content={d.draft} embedded motion={false} thumb /></div>}</div>;
}
