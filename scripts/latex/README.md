# In-browser LaTeX bundle (Career → Resumes)

Ascent builds resume PDFs in the browser with [busytex](https://github.com/busytex/busytex) (pdfTeX compiled to WebAssembly).
The full TeX package set is 443 MB, so we ship a **trimmed bundle**: only the files our resume templates read.
See `docs/design/job-hunt/spike-latex.md` for the numbers and licences.

## Source assets

The prebuilt engine and package sets come from the MIT-licensed `texlyre-busytex` **0.1.4-alpha** release
(`assets-v0.1.4-alpha`, TeX Live 2025). Later texlyre releases are AGPL: do not use them.

```bash
gh release download assets-v0.1.4-alpha -R TeXlyre/texlyre-busytex -p busytex-assets.tar.gz
tar xzf busytex-assets.tar.gz          # → busytex/ (busytex.wasm, busytex.js, busytex_pipeline.js, busytex_worker.js, texlive-*.js/.data)
```

## Building a trimmed bundle

1. Serve `busytex/` plus `trace_worker.js` and compile every template once with the trace worker, which records every file
   the engine opens (`dump: true` returns the list). Save the union of all lists as `opened.txt`.
2. Build the package (globs add whole directories, e.g. a font family a template may use later):

```bash
python3 build_bundle.py busytex/ resume-bundle opened.txt '/texlive/texmf-dist/tex/latex/geometry/*'
# → resume-bundle.js + resume-bundle.data (an Emscripten data package; its kpathsea ls-R index lists exactly the files inside)
```

`lz4pkg.py` reads the LZ4-chunked Emscripten packages that busytex ships. The output stores every chunk uncompressed:
the web server compresses it in transit (brotli ≈ 2.4 MB for the Jake's-style template).
