// Where a video link plays: inside the page for the big hosts, in the page's own player for a file, else in a new tab.
export type Embed = { kind: "frame"; src: string; poster?: string } | { kind: "file"; poster?: undefined } | { kind: "link"; poster?: undefined };
export function embedOf(url: string): Embed {
  let u: URL; try { u = new URL(url); } catch { return { kind: "link" }; } const h = u.host.replace(/^(www|m)\./, "");
  const yt = h === "youtu.be" ? u.pathname.slice(1) : h === "youtube.com" ? u.searchParams.get("v") ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)?.[1] : undefined;
  if (yt && /^[\w-]{6,20}$/.test(yt)) return { kind: "frame", src: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`, poster: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` };
  const loom = h === "loom.com" && u.pathname.match(/^\/(?:share|embed)\/([a-f0-9]{16,40})/)?.[1]; if (loom) return { kind: "frame", src: `https://www.loom.com/embed/${loom}?autoplay=1` };
  const vimeo = h === "vimeo.com" && u.pathname.match(/^\/(\d{5,12})/)?.[1]; if (vimeo) return { kind: "frame", src: `https://player.vimeo.com/video/${vimeo}?autoplay=1` };
  return /\.(mp4|webm|mov)$/i.test(u.pathname) && u.protocol === "https:" ? { kind: "file" } : { kind: "link" };
}
