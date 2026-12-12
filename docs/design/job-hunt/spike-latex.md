# Phase 0 spike: compiling LaTeX in the browser (2026-12-11)

**Decision: option A (in the browser), with a trimmed TeX bundle.** No compile server is needed for now. Option B (a server) stays in the design as the fallback if a user's template needs a package the bundle lacks.

## What was tested

- Engine: busytex (pdfTeX 1.40.27, TeX Live 2025) compiled to WebAssembly, using the prebuilt assets of `texlyre-busytex` 0.1.4-alpha.
- Document: Jake's resume template (MIT).
- Browser: headless Chrome on an Apple M3, driven by Playwright. Assets were served locally, so the times exclude network.

## Results

| Setup | Download (uncompressed) | Start-up | Compile (1st / 2nd / 3rd) | Result |
|---|---|---|---|---|
| Full package sets (basic + extra) | **443 MB** | 1.8 s | 249 / 205 / 198 ms | PDF ✓ |
| **Trimmed bundle** (83 files) | **34 MB** (engine 31 MB + bundle 4 MB) | 0.08 s | 233 / 206 / 205 ms | PDF ✓, the same 103,619 bytes |
| Trimmed, CPU slowed 4× | same | 0.09 s | 259 / 218 / 218 ms | PDF ✓ (slowdown may not reach the worker, so this is not a real weak-phone number) |

**Over the network (compressed):** engine `busytex.wasm` 9.6 MB (brotli) or 12.2 MB (gzip). Bundle 2.4 MB (brotli) or 2.5 MB (gzip). Scripts under 0.1 MB. **A first visit downloads about 12–15 MB once; after that it comes from the browser cache** (Cache API, so the editor also works offline).

## Findings

1. **The 443 MB full set is unusable**, because `titlesec` and `enumitem` live only in the 351 MB "extra" set, which loads whole.
2. **Trimming works.** A trace worker recorded every file pdfTeX opened (264 paths, 83 real files). `scripts/latex/build_bundle.py` repacks just those, plus the format file and font map, into a new data package with its own file index (`ls-R`). The result is the same PDF from 4 MB instead of 412 MB of data.
3. **`marvosym` is missing from this TeX build**, so Jake's template fails as written. Our templates will use only bundled packages. Icons come from `fontawesome5` (1.3 MB) if wanted.
4. **Compiles take about 0.2 s**, well inside the plan's "recompile 0.8 s after you stop typing".
5. **Font choice matters for size:** Latin Modern is 41 MB and Libertine 24 MB in full. The bundle should take only the font files our templates use, through the same trace.

## Licences

- **`texlyre-busytex` changed licence:** 0.1.x was MIT; **1.0.3 and later are AGPL-3.0**. AGPL code bundled into Ascent would oblige us to publish Ascent's source under AGPL. **We use only the MIT 0.1.4-alpha assets and upstream busytex's own scripts (`busytex_pipeline.js`, `busytex_worker.js`; MIT).** We don't use texlyre's wrapper code at all.
- **`busytex.wasm` contains TeX Live programs** (pdfTeX GPL-2+, kpathsea LGPL, and others). We serve it as a separate, unmodified file that our code only talks to, and we link to the corresponding source (busytex repo + TeX Live 2025 sources) on an "Open-source licences" note in the editor. *This is my reading, not legal advice.*
- Jake's resume template: MIT.

## Hosting (decide in Phase 2)

- The engine file is 31 MB uncompressed. Vercel's Hobby limit is **100 MB for all static files in a deployment** ([Vercel limits](https://vercel.com/docs/limits/overview)), so it fits. But it doesn't belong in git, and Vercel's automatic compression of `.wasm` is unverified.
- **Recommendation:** a public Supabase Storage bucket `engines/latex/<version>/` with long-lived immutable caching, holding gzip-compressed files that the browser unpacks with the built-in `DecompressionStream`. One versioned upload per bundle change, no git bloat, and compression doesn't depend on the host.

## Still to check in Phase 2

- A real low-end Android phone (compile time and memory).
- The cold first download over a 4G connection (expected 15–30 s, shown with a progress bar and a one-time note).
- Safari and Firefox.
