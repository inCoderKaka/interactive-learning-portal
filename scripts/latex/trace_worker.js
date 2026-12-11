importScripts('/busytex/busytex_pipeline.js');
self.pipeline = null; self.opened = new Set();
onmessage = async ({ data }) => {
  const { files, main_tex_path, bibtex, busytex_wasm, busytex_js, preload_data_packages_js, data_packages_js, texmf_local, preload, verbose, driver, dump } = data;
  if (dump) return postMessage({ opened: [...self.opened] });
  if (busytex_wasm && busytex_js && preload_data_packages_js) {
    self.pipeline = new BusytexPipeline(busytex_js, busytex_wasm, data_packages_js, preload_data_packages_js, texmf_local, msg => postMessage({ print: msg }), v => postMessage({ initialized: v }), preload, BusytexPipeline.ScriptLoaderWorker);
  } else if (files && self.pipeline) {
    const M = await self.pipeline.Module;
    if (M && !M.__traced) { M.__traced = true; const o = M.FS.open; M.FS.open = function (p, ...r) { if (typeof p === 'string') self.opened.add(p); return o.call(this, p, ...r); };
      const st = M.FS.stat; M.FS.stat = function (p, ...r) { if (typeof p === 'string') self.opened.add('stat:' + p); return st.call(this, p, ...r); }; }
    postMessage(await self.pipeline.compile(files, main_tex_path, bibtex, verbose, driver, data_packages_js));
  }
};
