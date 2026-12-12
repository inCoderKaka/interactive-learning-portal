# Ways to make resume PDFs on a website (research, 2026-12-11)

Asked by the user after the LaTeX spike: *"shouldn't there be a simple way to do it?"* Here are six approaches, compared, with what I measured myself.

## The options

| # | Approach | How it works | First download | Recompile | Typography | Templates | Editing | Licence | Server? |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **LaTeX in the browser** (busytex) | TeX Live compiled to WebAssembly | 12–15 MB (trimmed bundle) | 0.2 s (TL2025), ~1 s (TL2026, untrimmed) | Best | Largest (Jake's, Awesome-CV, Overleaf gallery) | LaTeX code: powerful, hard for beginners | TL2025 build MIT but **missing common fonts**; TL2026 build **AGPL** | No |
| 2 | LaTeX on a server | Tectonic (MIT) or TeX Live in a container | 0 | 1–3 s + network | Best | Largest | LaTeX code | Fine | **Yes** (≈$2–5/month; resume text passes through it) |
| 3 | **Typst in the browser** | The Typst compiler (Rust → WebAssembly) | **≈7 MB** compiler (brotli) + only the fonts used | **≈4 ms** warm, ≈1 s first (measured) | LaTeX-class | Growing: Typst Universe has basic-resume, modern-cv (a port of Awesome-CV), brilliant-cv, simple-technical-resume, and more | Typst code: LaTeX-like ideas, much simpler syntax, readable errors | **Apache-2.0** (fine for a closed project) | No |
| 4 | React-PDF in the browser | Resume templates written as React components → PDF | ≈0.5 MB (gzip) | Fast | Good (flexbox layout; less typographic finesse) | You design every template yourself | Forms only (no code editor) | MIT | No |
| 5 | HTML/CSS + browser print | Styled web page, user prints to PDF | 0 | Instant | Good on screen; page breaks differ between browsers | Easy to make | Forms | — | No |
| 6 | HTML + headless Chrome on a server | Puppeteer/Playwright prints the page | 0 | 1–3 s | Consistent | Easy to make | Forms | — | **Yes** (heavy) |

**What others chose:**
- **Reactive Resume** moved from headless Chrome (6) to client-side React-PDF (4) in v5.1, so it no longer needs a print server ([repo](https://github.com/AmruthPillai/Reactive-Resume)).
- **OpenResume** uses React-PDF (4) ([repo](https://www.github.com/xitanggg/open-resume)).
- **RenderCV** moved from LaTeX to Typst (3) in v2. The maintainer cited speed, live preview and that it runs in WebAssembly ([RenderCV](https://github.com/rendercv/rendercv), [discussion](https://redlib.hackliberty.org/r/Python/comments/1ias711/rendercv_v2_is_released_write_your_cvresume_as)).

## Measured (headless Chrome, Apple M3)

- **LaTeX, TL2025 (MIT build):** Jake's template, a Charter-font resume and a Helvetica-style sans resume **failed** (missing marvosym, Charter, URW Helvetica/Times and cm-super). Only the fontawesome5 style worked.
- **LaTeX, TL2026 (AGPL build):** all four worked, at about 1.1 s per compile untrimmed.
- **Typst 0.7 (typst.ts):** a Jake-style resume compiled in 980 ms the first time (including engine start), then **3–4 ms** per compile. The PDF was 27 KB with a clean text layer (checked with `pdftotext`).

## ATS (applicant tracking systems)

Every approach can produce an ATS-safe PDF, as long as the layout is one column and the text is real, selectable text. Two-column layouts and icons can scramble the reading order whatever the tool ([ATS parsing notes](https://atsverification.com/blog/latex-resume-ats-friendly/), [parser comparison](https://dev.to/resumap/we-ran-the-same-resume-through-4-real-ats-parsers-in-36-layouts-same-text-different-parses-3mfc)). Our ATS check (C11) reads the compiled PDF with pdf.js in every case.

## Recommendation

**Typst in the browser (3), with form mode as the main way to edit, plus a code editor for people who want one.**
- It's the simple way: about half the download of trimmed LaTeX, recompiles fast enough to preview on every keystroke, and no licence problem.
- Fonts are ordinary font files, so Roboto, Source Sans, Inter, Charter and others are each a small file we ship (all open licences).
- Templates: we port 3–4 common designs (Jake's-style, Awesome-CV-style, a classic serif, a modern sans), each a small Typst file.
- What we lose compared with LaTeX: users can't paste an Overleaf `.tex` file as is. A later "convert my LaTeX resume" helper (AI, your key) can bridge that.

LaTeX stays possible later as an extra engine. The Phase 0 bundle scripts are kept, and the engine choice lives in `careerConfig().compileEngine`.

Sources: [typst.ts](https://github.com/Myriad-Dreamin/typst.ts), [typst-js size study](https://github.com/jsfi/typst-js), [Typst Universe resume search](https://typst.app/universe/search/?q=resume), [basic-resume](https://typst.app/universe/search/?q=resume), [modern-cv](https://typst.app/universe/package/modern-cv), [brilliant-cv](https://www.typst.app/universe/package/brilliant-cv), [@react-pdf/renderer](https://npmjs.com/package/@react-pdf/renderer), [paged.js print specs](https://pagedjs.org/documentation/3-w3c-specifications-for-printing), [Vercel compression](https://vercel.com/docs/compression).
