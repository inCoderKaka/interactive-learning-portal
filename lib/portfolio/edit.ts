// Pure edit operations on a portfolio's section tree (P5). Each returns new content; the editor keeps them on an undo
// stack. Sections can nest one level (skill groups); every op finds a section anywhere in the tree by id.
import { pid, SECTION_TITLE, type ItemKind, type PItem, type PortfolioContent, type PSection, type SectionKind } from "./model.ts";

const mapSecs = (secs: PSection[], id: string, f: (s: PSection) => PSection | null): PSection[] =>
  secs.flatMap((s) => { if (s.id === id) { const r = f(s); return r ? [r] : []; } return [{ ...s, subsections: mapSecs(s.subsections, id, f) }]; });

export const findSection = (secs: PSection[], id: string): PSection | undefined => {
  for (const s of secs) { if (s.id === id) return s; const n = findSection(s.subsections, id); if (n) return n; }
};
const parentOf = (secs: PSection[], id: string, parent: PSection | null = null): { list: PSection[]; parent: PSection | null } | undefined => {
  if (secs.some((s) => s.id === id)) return { list: secs, parent };
  for (const s of secs) { const r = parentOf(s.subsections, id, s); if (r) return r; }
};

export const setHeader = (c: PortfolioContent, p: Partial<Pick<PortfolioContent, "name" | "headline" | "pitch" | "location" | "email" | "socials" | "stats">>): PortfolioContent => ({ ...c, ...p });
export const setTheme = (c: PortfolioContent, p: Partial<PortfolioContent["theme"]>): PortfolioContent => ({ ...c, theme: { ...c.theme, ...p } });

export const updateSection = (c: PortfolioContent, id: string, p: Partial<Pick<PSection, "title" | "hidden" | "kind">>): PortfolioContent => ({ ...c, sections: mapSecs(c.sections, id, (s) => ({ ...s, ...p })) });
export const deleteSection = (c: PortfolioContent, id: string): PortfolioContent => ({ ...c, sections: mapSecs(c.sections, id, () => null) });

export function moveSection(c: PortfolioContent, id: string, d: -1 | 1): PortfolioContent {
  const out = structuredClone(c);
  const at = parentOf(out.sections, id); if (!at) return c;
  const i = at.list.findIndex((s) => s.id === id), j = i + d;
  if (j < 0 || j >= at.list.length) return c;
  [at.list[i], at.list[j]] = [at.list[j], at.list[i]];
  return out;
}

const KIND_ITEM: Record<SectionKind, ItemKind> = { about: "text", highlights: "metric", experience: "experience", projects: "project", skills: "skill", education: "education", certifications: "certification", links: "link", achievements: "achievement", publications: "publication", custom: "text" };

export function addSection(c: PortfolioContent, kind: SectionKind, title = SECTION_TITLE[kind], parent?: string): { content: PortfolioContent; id: string } {
  const s: PSection = { id: pid("s"), kind, title, items: [], subsections: [] };
  if (parent) return { id: s.id, content: { ...c, sections: mapSecs(c.sections, parent, (p) => ({ ...p, subsections: [...p.subsections, s] })) } };
  return { id: s.id, content: { ...c, sections: [...c.sections, s] } };
}

export function newItem(kind: ItemKind): PItem {
  const title = { text: "", skill: "New skill", metric: "", project: "New project", experience: "New role", education: "Degree", certification: "Certificate", link: "Link", achievement: "What you won or reached", publication: "Title of the paper" }[kind];
  return { id: pid("i"), kind, title, tags: [], bullets: [], ...(kind === "text" ? { description: "Write something here." } : {}), ...(kind === "experience" ? { subtitle: "Company", start: "", end: "present" } : {}) };
}

export function addItem(c: PortfolioContent, sectionId: string, kind?: ItemKind): { content: PortfolioContent; id: string } {
  const sec = findSection(c.sections, sectionId);
  const it = newItem(kind ?? (sec ? KIND_ITEM[sec.kind] : "text"));
  return { id: it.id, content: { ...c, sections: mapSecs(c.sections, sectionId, (s) => ({ ...s, items: [...s.items, it] })) } };
}

const mapItems = (secs: PSection[], f: (items: PItem[], s: PSection) => PItem[]): PSection[] => secs.map((s) => ({ ...s, items: f(s.items, s), subsections: mapItems(s.subsections, f) }));

export const updateItem = (c: PortfolioContent, id: string, p: Partial<PItem>): PortfolioContent => ({ ...c, sections: mapItems(c.sections, (items) => items.map((i) => (i.id === id ? { ...i, ...p } : i))) });
export const deleteItem = (c: PortfolioContent, id: string): PortfolioContent => ({ ...c, sections: mapItems(c.sections, (items) => items.filter((i) => i.id !== id)) });
export function moveItem(c: PortfolioContent, id: string, d: -1 | 1): PortfolioContent {
  return { ...c, sections: mapItems(c.sections, (items) => {
    const i = items.findIndex((x) => x.id === id), j = i + d;
    if (i < 0 || j < 0 || j >= items.length) return items;
    const n = [...items]; [n[i], n[j]] = [n[j], n[i]]; return n;
  }) };
}
/** Move an item to another section (e.g. a skill to another group). */
export function moveItemTo(c: PortfolioContent, id: string, sectionId: string, index?: number): PortfolioContent {
  let it: PItem | undefined;
  const without = { ...c, sections: mapItems(c.sections, (items) => items.filter((i) => (i.id === id ? ((it = i), false) : true))) };
  if (!it) return c;
  const moved = it;
  return { ...without, sections: mapSecs(without.sections, sectionId, (s) => { const items = [...s.items]; items.splice(index ?? items.length, 0, moved); return { ...s, items }; }) };
}

/** Where an item lives: its section id and index. */
export function locateItem(secs: PSection[], id: string): { section: string; index: number } | undefined {
  for (const s of secs) {
    const i = s.items.findIndex((x) => x.id === id);
    if (i >= 0) return { section: s.id, index: i };
    const n = locateItem(s.subsections, id); if (n) return n;
  }
}

/** Drag-and-drop: drop item `active` onto item `over` (same or another section) or onto an empty section. */
export function dropItem(c: PortfolioContent, active: string, over: { item?: string; section?: string }): PortfolioContent {
  const from = locateItem(c.sections, active);
  if (!from) return c;
  if (over.item) {
    const to = locateItem(c.sections, over.item);
    if (!to || over.item === active) return c;
    if (to.section === from.section) {
      const out = structuredClone(c);
      const s = findSection(out.sections, from.section)!;
      const [x] = s.items.splice(from.index, 1);
      s.items.splice(to.index, 0, x);
      return out;
    }
    return moveItemTo(c, active, to.section, to.index);
  }
  if (over.section && over.section !== from.section) return moveItemTo(c, active, over.section);
  return c;
}

/** Drag-and-drop for sections at the same level. */
export function dropSection(c: PortfolioContent, active: string, over: string): PortfolioContent {
  const out = structuredClone(c);
  const a = parentOf(out.sections, active), b = parentOf(out.sections, over);
  if (!a || !b || a.list !== b.list || active === over) return c;
  const i = a.list.findIndex((s) => s.id === active), j = a.list.findIndex((s) => s.id === over);
  const [x] = a.list.splice(i, 1);
  a.list.splice(j, 0, x);
  return out;
}
