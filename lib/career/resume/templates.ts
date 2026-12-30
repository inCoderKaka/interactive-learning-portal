// Resume templates (req5 C8), written in Typst. Each reads /data.json (see templateData in model.ts), so the same
// content renders in any template, and a user's code-mode copy keeps working when their details change.
// All four are one column with real text, which is what ATS parsers read best. Headings keep their letters close: spaced
// wider than about 0.05em, PDF readers take them for separate words ("E D U CAT I O N").

import type { TemplateId } from "./model.ts";

const FONT = "/fonts/resume/";
export const TEMPLATE_FONTS: Record<TemplateId, string[]> = {
  classic: ["NewCM10-Regular.otf", "NewCM10-Italic.otf", "NewCM10-Bold.otf", "NewCM10-BoldItalic.otf"].map((f) => FONT + f),
  modern: ["Inter-Regular.ttf", "Inter-Italic.ttf", "Inter-SemiBold.ttf", "Inter-Bold.ttf"].map((f) => FONT + f),
  elegant: ["LibertinusSerif-Regular.otf", "LibertinusSerif-Italic.otf", "LibertinusSerif-Bold.otf", "LibertinusSerif-BoldItalic.otf"].map((f) => FONT + f),
  accent: ["SourceSans3-Regular.otf", "SourceSans3-It.otf", "SourceSans3-Semibold.otf", "SourceSans3-Bold.otf"].map((f) => FONT + f),
};

export const TEMPLATES: { id: TemplateId; name: string; hint: string }[] = [
  { id: "classic", name: "Classic", hint: "The well-known engineering resume look: Computer Modern, small caps, ruled headings." },
  { id: "modern", name: "Modern", hint: "Clean sans-serif (Inter), quiet grey dates, compact." },
  { id: "elegant", name: "Elegant", hint: "Book serif (Libertinus), centred header, generous spacing." },
  { id: "accent", name: "Accent", hint: "Source Sans with your accent colour on the name and headings." },
];

/** Shared Typst helpers; prepended to each template so a code-mode copy is self-contained. */
const COMMON = `#let data = json("/data.json")
#let s = data.style
#let margin = if s.margins == "tight" { (x: 1.35cm, y: 1.1cm) } else if s.margins == "roomy" { (x: 2.2cm, y: 1.8cm) } else { (x: 1.75cm, y: 1.4cm) }
#set page(paper: s.page, margin: margin)
#set document(title: data.name + " – Resume", author: data.name)
#set text(costs: (runt: 900%, widow: 200%, orphan: 200%))
#set par(linebreaks: "optimized")
#let get(d, k) = d.at(k, default: "")
#let contact(c) = box(if c.url != "" { link(c.url, c.text) } else { c.text })
// contacts on as many lines as they need, with the mark only between two on the same line
#let rows(items, mark) = layout(z => {
  let lines = ((),)
  for i in items {
    let more = lines.last() + (i,)
    if lines.last().len() > 0 and measure(more.join(mark)).width > z.width { lines.push((i,)) } else { lines.at(lines.len() - 1) = more }
  }
  let n = lines.len() // never one alone on the last line
  if n > 1 and lines.last().len() == 1 and lines.at(n - 2).len() > 2 { let up = lines.at(n - 2); lines.at(n - 1) = (up.last(),) + lines.last(); lines.at(n - 2) = up.slice(0, -1) }
  set par(justify: false)
  lines.map(l => l.join(mark)).join(linebreak())
})
`;

const BODY = (o: { heading: string; entry: string; header: string }) => `${o.header}

#let heading-block(title) = ${o.heading}

#let entry(it) = ${o.entry}

#for sec in data.sections {
  block(sticky: true, width: 100%, heading-block(sec.title)) // never alone at the foot of a page
  if sec.kind == "summary" {
    for it in sec.items { par(it.text) }
  } else if sec.kind == "skill" {
    for g in sec.groups {
      block(below: 0.45em)[#if g.name != "" [*#g.name:* ] #g.skills.join(", ")]
    }
  } else if sec.kind == "achievement" {
    list(..sec.items.map(it => it.text))
  } else if sec.kind == "certification" {
    for it in sec.items {
      grid(columns: (1fr, auto), column-gutter: 1.2em, [*#it.title*#if it.org != "" [, #it.org]], it.dates)
      v(0.15em)
    }
  } else {
    for it in sec.items { entry(it) }
  }
}
`;

const SRC: Record<TemplateId, string> = {
  classic: COMMON + `#set text(font: "New Computer Modern", size: s.size * 1pt, lang: "en")
#set par(leading: 0.55em, justify: false)
#set list(indent: 0.4em, body-indent: 0.45em, spacing: 0.42em)
` + BODY({
    header: `#align(center)[
  #text(size: 2.2em)[#smallcaps(data.name)]
  #if data.headline != "" { linebreak(); data.headline }
  #v(0.15em)
  #rows(data.contacts.map(c => box(if c.url != "" { link(c.url, underline(c.text)) } else { c.text })), [ #h(0.35em)|#h(0.35em) ])
]`,
    heading: `{
  v(0.55em)
  text(size: 1.18em, smallcaps(title))
  v(-0.7em)
  line(length: 100%, stroke: 0.55pt)
  v(-0.15em)
}`,
    entry: `block(width: 100%, breakable: it.bullets.len() > 8, below: 0.95em)[
  #grid(columns: (1fr, auto), column-gutter: 1.2em, row-gutter: 0.42em,
    [*#it.title*], it.dates,
    emph(if get(it, "urlText") != "" { link(it.url, if it.org != "" { it.org + " · " + it.urlText } else { it.urlText }) } else { it.org }), emph(get(it, "location")),
  )
  #if get(it, "detail") != "" { v(-0.2em); text(size: 0.95em, it.detail) }
  #if it.bullets.len() > 0 { v(-0.15em); list(..it.bullets) }
  #if it.tags.len() > 0 { text(size: 0.9em, emph(it.tags.join(", "))) }
]`,
  }),

  modern: COMMON + `#set text(font: "Inter", size: (s.size - 0.8) * 1pt, lang: "en", fill: rgb("#1d1d1f"))
#set par(leading: 0.62em)
#set list(indent: 0.2em, body-indent: 0.55em, spacing: 0.5em, marker: text(fill: rgb("#8e8e93"), "–"))
#show link: set text(fill: rgb("#1d1d1f"))
` + BODY({
    header: `#text(size: 2.3em, weight: "bold", tracking: -0.02em)[#data.name]
#if data.headline != "" { v(-0.6em); text(size: 1.15em, fill: rgb("#6e6e73"), data.headline) }
#v(-0.3em)
#text(size: 0.92em, fill: rgb("#6e6e73"))[#rows(data.contacts.map(contact), [ #h(0.3em)·#h(0.3em) ])]`,
    heading: `{
  v(0.7em)
  text(size: 0.82em, weight: "bold", tracking: 0.04em, fill: rgb("#6e6e73"), upper(title))
  v(-0.6em)
  line(length: 100%, stroke: 0.4pt + rgb("#d2d2d7"))
  v(-0.1em)
}`,
    entry: `block(width: 100%, breakable: it.bullets.len() > 8, below: 0.95em)[
  #grid(columns: (1fr, auto), column-gutter: 1.2em,
    [#text(weight: "semibold", it.title)#if it.org != "" [ #text(fill: rgb("#6e6e73"))[· #if get(it, "urlText") != "" { link(it.url, it.org) } else { it.org }]]],
    text(size: 0.92em, fill: rgb("#8e8e93"), it.dates),
  )
  #if get(it, "location") != "" or get(it, "detail") != "" { v(-0.3em); text(size: 0.92em, fill: rgb("#8e8e93"), (get(it, "location"), get(it, "detail")).filter(x => x != "").join(" · ")) }
  #if it.bullets.len() > 0 { v(-0.1em); list(..it.bullets) }
  #if it.tags.len() > 0 { v(-0.1em); text(size: 0.88em, fill: rgb("#6e6e73"), it.tags.join("  ·  ")) }
]`,
  }),

  elegant: COMMON + `#set text(font: "Libertinus Serif", size: (s.size + 0.5) * 1pt, lang: "en")
#set par(leading: 0.6em, justify: true)
#set list(indent: 0.5em, body-indent: 0.5em, spacing: 0.5em)
` + BODY({
    header: `#align(center)[
  #text(size: 2.4em, tracking: 0.04em)[#upper(data.name)]
  #if data.headline != "" { v(-0.4em); text(style: "italic", size: 1.1em, data.headline) }
  #v(-0.2em)
  #text(size: 0.95em)[#rows(data.contacts.map(contact), [ #h(0.4em)◆#h(0.4em) ])]
]`,
    heading: `{
  v(0.8em)
  align(center, text(size: 1.15em, tracking: 0.03em, smallcaps(title)))
  v(-0.55em)
  align(center, line(length: 30%, stroke: 0.5pt))
  v(0.1em)
}`,
    entry: `block(width: 100%, breakable: it.bullets.len() > 8, below: 0.95em)[
  #grid(columns: (1fr, auto), column-gutter: 1.2em, row-gutter: 0.4em,
    [*#it.title*#if it.org != "" [, #emph(it.org)]], emph(it.dates),
  )
  #if get(it, "location") != "" or get(it, "detail") != "" { v(-0.25em); text(size: 0.95em, (get(it, "location"), get(it, "detail")).filter(x => x != "").join(" · ")) }
  #if it.bullets.len() > 0 { list(..it.bullets) }
  #if it.tags.len() > 0 { text(size: 0.9em, emph(it.tags.join(", "))) }
]`,
  }),

  accent: COMMON + `#let accent = rgb(s.accent)
#set text(font: "Source Sans 3", size: s.size * 1pt, lang: "en")
#set par(leading: 0.58em)
#set list(indent: 0.3em, body-indent: 0.5em, spacing: 0.45em, marker: text(fill: accent, "•"))
#show link: set text(fill: accent)
` + BODY({
    header: `#text(size: 2.5em, weight: "bold", fill: accent)[#data.name]
#if data.headline != "" { v(-0.65em); text(size: 1.2em, weight: "semibold", data.headline) }
#v(-0.35em)
#text(size: 0.95em)[#rows(data.contacts.map(contact), [ #h(0.35em)#text(fill: accent, "|")#h(0.35em) ])]`,
    heading: `{
  v(0.65em)
  text(size: 1.2em, weight: "bold", fill: accent, title)
  h(0.5em)
  box(width: 1fr, baseline: -0.3em, line(length: 100%, stroke: 0.8pt + accent))
  v(-0.1em)
}`,
    entry: `block(width: 100%, breakable: it.bullets.len() > 8, below: 0.9em)[
  #grid(columns: (1fr, auto), column-gutter: 1.2em, row-gutter: 0.4em,
    [#text(weight: "bold", it.title)#if it.org != "" [ · #if get(it, "urlText") != "" { link(it.url, it.org) } else { it.org }]], text(fill: accent, weight: "semibold", it.dates),
  )
  #if get(it, "location") != "" or get(it, "detail") != "" { v(-0.25em); text(style: "italic", (get(it, "location"), get(it, "detail")).filter(x => x != "").join(" · ")) }
  #if it.bullets.len() > 0 { list(..it.bullets) }
  #if it.tags.len() > 0 { text(size: 0.9em, weight: "semibold", fill: accent.darken(10%), it.tags.join(" · ")) }
]`,
  }),
};

export const templateSource = (id: TemplateId) => SRC[id];

/** Your own design, set back on your PDF (lib/career/resume/design.ts, "pinned"). Every run sits at the spot it came
 *  from: text edges at the baseline make `dy` the baseline and `leading` the distance between baselines. In the editor's
 *  preview, text that no longer fits its spot gets a red outline. */
export const PINNED_SOURCE = `#let data = json("/data.json")
#let P = data.pinned
#set document(title: data.name + " – Resume", author: data.name)
#set text(top-edge: "baseline", bottom-edge: "baseline", lang: "en", hyphenate: false)
#set par(spacing: 0pt, justify: false)
#let warn(dx, dy, w, h) = if data.preview { place(top + left, dx: dx - 1pt, dy: dy - 1pt, rect(width: w + 2pt, height: h + 2pt, stroke: 0.7pt + rgb("#e5484d"))) }
#let run(r) = {
  let t = text(font: r.font, weight: r.weight, style: if r.italic { "italic" } else { "normal" }, size: r.size * 1pt, fill: rgb(r.color), r.text)
  if r.width != none {
    let b = block(width: r.width * 1pt, { set par(leading: r.pitch * 1pt); t })
    place(top + left, dx: r.x * 1pt, dy: r.y * 1pt, b)
    context {
      let h = measure(b).height
      if h > (r.lines - 1) * r.pitch * 1pt + 1pt { warn(r.x * 1pt, r.y * 1pt - r.size * 0.8pt, r.width * 1pt, h + r.size * 1pt) }
    }
  } else {
    context {
      let w = measure(t).width
      let dx = if r.align == "right" { r.right * 1pt - w } else if r.align == "center" { (r.x + r.right) / 2 * 1pt - w / 2 } else { r.x * 1pt }
      place(top + left, dx: dx, dy: r.y * 1pt, t)
      if w > r.avail * 1pt + 1pt { warn(dx, r.y * 1pt - r.size * 0.8pt, w, r.size * 1pt) }
    }
  }
}
#for (i, pg) in P.pages.enumerate() {
  page(width: pg.w * 1pt, height: pg.h * 1pt, margin: 0pt, {
    place(top + left, image("/bg.pdf", page: i + 1, width: pg.w * 1pt, height: pg.h * 1pt))
    for r in P.runs.filter(r => r.page == i) { run(r) }
  })
}
`;

/** Your own design, measured from your PDF and flowed freely (lib/career/resume/design.ts, "flow"). Text edges sit at the
 *  baseline, so every gap below is a measured baseline-to-baseline distance from the PDF. */
export const FLOW_SOURCE = `#let data = json("/data.json")
#let D = data.design
#let F = D.fam
#let k = D.nudge.scale
#let sp = D.nudge.spacing
#let G = D.gaps
#let g(x) = x * sp * 1pt
#let sz(x) = x * k * 1pt
#let side = D.side
#let c(x) = rgb(x)
#set document(title: data.name + " – Resume", author: data.name)
#set page(width: D.page.w * 1pt, height: D.page.h * 1pt,
  margin: (top: D.margins.top * 1pt, bottom: D.margins.bottom * 1pt, left: D.margins.left * 1pt, right: D.margins.right * 1pt),
  background: if side != none and D.colors.sideBg != none {
    place((if side.at == "left" { left } else { right }) + top, rect(width: side.bg * 1pt, height: 100%, fill: c(D.colors.sideBg)))
  })
#set text(font: (F.body, "Source Sans 3"), size: sz(D.sizes.body), fill: c(D.colors.text), lang: "en", top-edge: "baseline", bottom-edge: "baseline")
#set par(leading: g(G.pitch), spacing: g(G.pitch), justify: false)
#set block(spacing: 0pt)
#set list(indent: 0.15em, body-indent: 0.55em, spacing: g(G.list))
#show link: it => it.body
#let small(x, inside) = text(size: sz(D.sizes.small), fill: c(if inside { D.colors.sideText } else { D.colors.muted }), x)
#let hd(title, inside, first) = {
  if not first { v(g(G.headBefore)) }
  block(width: 100%, {
    text(font: (F.heading, F.body), weight: D.weights.heading, size: sz(D.sizes.heading), fill: c(if inside { D.colors.sideHeading } else { D.colors.heading }),
      tracking: if D.heading.upper { 0.05em } else { 0em }, if D.heading.upper { upper(title) } else { title })
    if D.heading.rule { place(bottom + left, dy: g(G.rule), line(length: 100%, stroke: 0.8pt + c(if D.colors.rule != none { D.colors.rule } else { D.colors.heading }))) }
  })
  v(g(G.headAfter))
}
#let get(d, key) = d.at(key, default: "")
#let entry(it, inside) = {
  let wide = D.datesRight and not inside
  let title = if D.orgInline and get(it, "org") != "" { it.title + ", " + it.org } else { it.title }
  if wide { grid(columns: (1fr, auto), column-gutter: 1.2em, column-gutter: 0.8em, text(weight: D.weights.title, title), small(get(it, "dates"), inside)) }
  else { block(text(weight: D.weights.title, title)) }
  let subs = (if D.orgInline { "" } else { get(it, "org") }, get(it, "location"), get(it, "detail")).filter(x => x != "")
  if subs.len() > 0 { v(g(G.sub)); block(text(fill: c(if inside { D.colors.sideText } else { D.colors.muted }), style: if D.orgItalic and not inside { "italic" } else { "normal" }, subs.join(", "))) }
  if not wide and get(it, "dates") != "" { v(g(G.sub)); block(small(it.dates, inside)) }
  if it.at("bullets", default: ()).len() > 0 { v(g(G.toList)); list(..it.bullets) }
  if it.at("tags", default: ()).len() > 0 { v(g(G.sub)); block(small(it.tags.join(", "), inside)) }
}
#let section(sec, inside, first) = {
  hd(sec.title, inside, first)
  if sec.kind == "summary" { for (i, it) in sec.items.enumerate() { if i > 0 { v(g(G.pitch)) }; par(it.text) } }
  else if sec.kind == "skill" { for (i, gr) in sec.groups.enumerate() { if i > 0 { v(g(G.pitch)) }; block[#if gr.name != "" [#text(weight: D.weights.title, gr.name): ] #gr.skills.join(", ")] } }
  else if sec.kind == "achievement" { list(..sec.items.map(it => it.text)) }
  else { for (i, it) in sec.items.enumerate() { if i > 0 { v(g(G.item)) }; entry(it, inside) } }
}
#let contacts(stack) = if stack { for (i, x) in data.contacts.enumerate() { if i > 0 { v(g(G.pitch)) }; block(x.text) } } else { block(data.contacts.map(x => x.text).join(D.contacts.sep)) }
#let header(inside) = {
  set align(if D.header.align == "center" { center } else { left })
  block(text(font: (F.name, F.body), weight: D.weights.name, size: sz(D.sizes.name), fill: c(D.colors.name), data.name))
  if data.headline != "" { v(g(G.nameHeadline)); block(text(size: sz(D.sizes.headline), fill: c(D.colors.headline), data.headline)) }
  if D.contacts.where == "header" and data.contacts.len() > 0 { v(g(if data.headline != "" { G.headlineContacts } else { G.nameHeadline })); text(fill: c(D.colors.muted), contacts(false)) }
  v(g(G.headerAfter))
}
#let inSide(s) = side != none and side.sections.contains(s.at("id", default: ""))
#let sideCol = {
  set text(fill: c(D.colors.sideText))
  if D.header.where == "side" { header(true) }
  let first = D.header.where != "side"
  if D.contacts.where == "side" { if D.contacts.title != none { hd(D.contacts.title, true, first) }; contacts(true); first = false }
  for s in data.sections.filter(inSide) { section(s, true, first); first = false }
}
#let mainCol = {
  if D.header.where == "main" { header(false) }
  for (i, s) in data.sections.filter(s => not inSide(s)).enumerate() { section(s, false, i == 0) }
}
#if side == none { header(false); mainCol } else {
  if D.header.where == "top" { header(false) }
  grid(columns: if side.at == "left" { (side.width * 1pt, 1fr) } else { (1fr, side.width * 1pt) }, column-gutter: side.gutter * 1pt,
    if side.at == "left" { sideCol } else { mainCol }, if side.at == "left" { mainCol } else { sideCol })
}
`;
