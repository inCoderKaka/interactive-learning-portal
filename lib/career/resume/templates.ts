// Resume templates (req5 C8), written in Typst. Each reads /data.json (see templateData in model.ts), so the same
// content renders in any template, and a user's code-mode copy keeps working when their details change.
// All four are one column with real text, which is what ATS parsers read best.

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
#let get(d, k) = d.at(k, default: "")
#let contact(c) = if c.url != "" { link(c.url, c.text) } else { c.text }
`;

const BODY = (o: { heading: string; entry: string; header: string }) => `${o.header}

#let heading-block(title) = ${o.heading}

#let entry(it) = ${o.entry}

#for sec in data.sections {
  heading-block(sec.title)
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
      grid(columns: (1fr, auto), [*#it.title*#if it.org != "" [, #it.org]], it.dates)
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
  #data.contacts.map(c => if c.url != "" { link(c.url, underline(c.text)) } else { c.text }).join([ #h(0.35em)|#h(0.35em) ])
]`,
    heading: `{
  v(0.55em)
  text(size: 1.18em, smallcaps(title))
  v(-0.7em)
  line(length: 100%, stroke: 0.55pt)
  v(-0.15em)
}`,
    entry: `block(width: 100%, below: 0.95em)[
  #grid(columns: (1fr, auto), row-gutter: 0.42em,
    [*#it.title*], it.dates,
    emph(if get(it, "urlText") != "" { link(it.url, it.org + " · " + it.urlText) } else { it.org }), emph(get(it, "location")),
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
#text(size: 0.92em, fill: rgb("#6e6e73"))[#data.contacts.map(contact).join([ #h(0.3em)·#h(0.3em) ])]`,
    heading: `{
  v(0.7em)
  text(size: 0.82em, weight: "bold", tracking: 0.12em, fill: rgb("#6e6e73"), upper(title))
  v(-0.6em)
  line(length: 100%, stroke: 0.4pt + rgb("#d2d2d7"))
  v(-0.1em)
}`,
    entry: `block(width: 100%, below: 0.95em)[
  #grid(columns: (1fr, auto),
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
  #text(size: 0.95em)[#data.contacts.map(contact).join([ #h(0.4em)◆#h(0.4em) ])]
]`,
    heading: `{
  v(0.8em)
  align(center, text(size: 1.05em, tracking: 0.18em, smallcaps(title)))
  v(-0.55em)
  align(center, line(length: 30%, stroke: 0.5pt))
  v(0.1em)
}`,
    entry: `block(width: 100%, below: 0.95em)[
  #grid(columns: (1fr, auto), row-gutter: 0.4em,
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
#text(size: 0.95em)[#data.contacts.map(contact).join([ #h(0.35em)#text(fill: accent, "|")#h(0.35em) ])]`,
    heading: `{
  v(0.65em)
  text(size: 1.2em, weight: "bold", fill: accent, title)
  h(0.5em)
  box(width: 1fr, baseline: -0.3em, line(length: 100%, stroke: 0.8pt + accent))
  v(-0.1em)
}`,
    entry: `block(width: 100%, below: 0.9em)[
  #grid(columns: (1fr, auto), row-gutter: 0.4em,
    [#text(weight: "bold", it.title)#if it.org != "" [ · #if get(it, "urlText") != "" { link(it.url, it.org) } else { it.org }]], text(fill: accent, weight: "semibold", it.dates),
  )
  #if get(it, "location") != "" or get(it, "detail") != "" { v(-0.25em); text(style: "italic", (get(it, "location"), get(it, "detail")).filter(x => x != "").join(" · ")) }
  #if it.bullets.len() > 0 { list(..it.bullets) }
  #if it.tags.len() > 0 { text(size: 0.9em, weight: "semibold", fill: accent.darken(10%), it.tags.join(" · ")) }
]`,
  }),
};

export const templateSource = (id: TemplateId) => SRC[id];
