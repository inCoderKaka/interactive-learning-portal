// Draws the Planets design: one star, and a turning globe for every project. By night it is space; by day the same sky is
// an engraved star atlas on paper. One canvas, WebGL 2; without it the page shows plain round buttons instead.
export interface Globe { x: number; y: number; r: number; seed: number; colour: [number, number, number]; ring: boolean; spin: number; depth: number }
export interface Shot { w: number; h: number; dpr: number; dark: boolean; time: number; cam: [number, number, number]; /** where the camera's middle sits on the page */ at: [number, number]; orbits: [number, number][]; /** where the star is; it moves out of the way when a planet is close */ star: [number, number]; globes: Globe[]; sun: number; accent: [number, number, number]; dim: number }

const VERT = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 0., 1.); }`;
const COMMON = `#version 300 es
precision highp float; out vec4 o; uniform vec2 size, at, star; uniform vec3 cam, accent; uniform float dpr, dark, time;
float h1(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y), mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
vec2 page() { return vec2(gl_FragCoord.x, size.y * dpr - gl_FragCoord.y) / dpr; }
vec2 world(vec2 p) { return (p - at) / cam.z + cam.xy; }
const vec3 PAPER = vec3(.953, .929, .871), INK = vec3(.17, .15, .13);`;
const SKY = `${COMMON}
uniform int n; uniform vec2 orbit[10]; uniform float sun, dim;
float stars(vec2 p, float cell, float much) { vec2 i = floor(p / cell); float s = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 k = i + vec2(x, y); float a = h1(vec3(k, cell)); if (a > much) continue; vec2 c = (k + vec2(h1(vec3(k, 3.1)), h1(vec3(k, 9.7)))) * cell; float r = mix(.45, 1.5, pow(h1(vec3(k, 5.5)), 4.)), d = length(p - c); s += (1. - smoothstep(r - .5, r + .6, d)) * mix(.35, 1., h1(vec3(k, 2.2))) * (dark > .5 ? .72 + .28 * sin(time * (1. + a * 9.) + a * 90.) : 1.); } return s; }
void main() {
  vec2 p = page(), w = world(p), q = w - star; float far = pow(cam.z, .25); vec2 s = (p - at) / far + cam.xy * .12;
  float band = fbm(vec3(s * .0026, 1.)), river = exp(-pow((s.y * .9 + s.x * .42 + (band - .5) * 260.) / 210., 2.)); vec3 c;
  if (dark > .5) { c = mix(vec3(.020, .024, .046), accent * .10 + vec3(.012, .012, .03), smoothstep(.3, .8, band)); c += (accent * .10 + vec3(.05, .045, .06)) * river * fbm(vec3(s * .008, 4.)); c += vec3(1., .96, .9) * (stars(s, 34., .34) * .55 + stars(s + 71., 90., .5) * .9 + stars(s * 1.7, 24., .4) * river * .5); }
  else { c = PAPER * (1. - .05 * fbm(vec3(p * .012, 2.)) - .035 * noise(vec3(p * .9, 1.))); c = mix(c, INK, stars(s, 46., .34) * .62); c = mix(c, c * .93, river * step(.5, fract(dot(p, vec2(.7071)) / 5.)) * .8); }
  float line = 0.; for (int i = 0; i < n; i++) { vec2 e = orbit[i], k = w / e; float f = length(k), g = length(k / e) / max(f, 1e-4), d = abs(f - 1.) / max(g, 1e-5) * cam.z; float a = atan(k.y, k.x), dash = dark > .5 ? 1. : smoothstep(.0, .2, abs(fract(a * e.x * .045) - .5) - .12); line = max(line, (1. - smoothstep(.45, 1.25, d)) * dash); }
  c = mix(c, dark > .5 ? mix(vec3(1.), accent, .35) : INK, line * (dark > .5 ? .26 : .5) * dim);
  float d = length(q) / sun; if (dark > .5) { float cell = fbm(vec3(q / sun * 3.4, time * .06)); c += (vec3(1., .72, .36) * exp(-max(0., d - 1.) * 2.1) * .72 + vec3(1., .5, .2) * exp(-max(0., d - 1.) * .62) * .16); vec3 hot = mix(vec3(1., .62, .22), vec3(1., .95, .76), smoothstep(.25, .8, cell + (1. - d) * .35)); c = mix(c, hot, 1. - smoothstep(1. - 1.4 / (sun * cam.z), 1., d)); }
  else { float a = atan(q.y, q.x), px = 1.2 / (sun * cam.z), ray = abs(fract(a / 6.28318 * 32.) - .5), len = mod(floor(a / 6.28318 * 32.), 2.) < .5 ? 1.9 : 1.5; c = mix(c, INK, (1. - smoothstep(.03, .03 + px * 4., ray * d)) * step(1.12, d) * step(d, len) * .75); c = mix(c, vec3(.96, .78, .36), (1. - smoothstep(1. - px, 1., d))); c = mix(c, INK, 1. - smoothstep(px, px * 2., abs(d - 1.))); c = mix(c, INK, (1. - smoothstep(px, px * 2., abs(d - .86))) * .4); }
  o = vec4(c, 1.);
}`;
const BALL = `${COMMON}
uniform vec4 ball; uniform vec3 tint; uniform float seed, ring, spin;
void main() {
  vec2 q = (world(page()) - ball.xy) / ball.z; float r = length(q), px = 1. / (ball.z * cam.z); vec3 L = normalize(vec3((star - ball.xy) / max(length(star - ball.xy), 1.), .62)); vec4 c = vec4(0.);
  float tilt = .38 + fract(seed * 3.7) * .3; mat2 R = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)); vec2 k = R * q;
  vec4 halo = vec4(0.); if (ring > .5) { vec2 e = vec2(k.x, k.y / .24); float d = length(e), b = smoothstep(1.35, 1.35 + px * 2., d) * (1. - smoothstep(2.05 - px * 2., 2.05, d)) * (.5 + .5 * smoothstep(.25, .6, noise(vec3(d * 17., seed, 0.)))) * (1. - .85 * smoothstep(.03, .0, abs(d - 1.72) - .03)); float shade = 1. - .75 * step(0., dot(q, -L.xy)) * (1. - smoothstep(.8, 1.05, abs(dot(q, vec2(-L.y, L.x))))); halo = dark > .5 ? vec4(mix(tint, vec3(1.), .45) * shade, b * .92) : vec4(INK, b * step(.42, fract(d * 13.)) * .8); }
  if (r < 1.) { vec3 n = vec3(q, sqrt(1. - r * r)); vec2 t = R * n.xy; vec3 m = vec3(t, n.z); float a = spin; m.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * m.xz;
    float kind = fract(seed * 7.31), v; vec3 deep = tint * .42, high = mix(tint, vec3(1.), .55); vec3 col;
    if (kind < .4) { float w = fbm(m * vec3(1.6, 3., 1.6) + seed); v = fbm(vec3(m.y * 6.5 + w * 1.5, seed, w)); col = mix(deep, tint, smoothstep(.2, .5, v)); col = mix(col, high, smoothstep(.48, .75, v)); }
    else if (kind < .72) { v = fbm(m * 2.3 + seed * 5.); col = mix(deep, mix(tint, vec3(.25, .4, .6), .3), smoothstep(.25, .5, v)); col = mix(col, high, smoothstep(.5, .56, v)); col = mix(col, vec3(.97), smoothstep(.78, .9, abs(t.y) + v * .22)); }
    else { v = fbm(m * 4. + seed * 3.); float pit = 0.; for (int i = 0; i < 9; i++) { vec3 u = normalize(vec3(h1(vec3(i, seed, 1.)), h1(vec3(i, seed, 2.)), h1(vec3(i, seed, 3.))) - .5); float d = acos(clamp(dot(m, u), -1., 1.)), s = .13 + .22 * h1(vec3(i, seed, 4.)); pit += smoothstep(s, s * .82, d) * .55 - (smoothstep(s * 1.18, s, d) - smoothstep(s, s * .84, d)) * .5; } col = mix(deep, high, clamp(v * 1.25 - pit * .42, 0., 1.)); v = clamp(v - pit * .3, 0., 1.); }
    float light = dot(n, L); if (dark > .5) { float day = smoothstep(-.12, .75, light); col *= .055 + 1.12 * day; col += mix(tint, vec3(.6, .8, 1.), .5) * pow(1. - n.z, 3.) * (.12 + .65 * day); }
    else { float px2 = 1.6; vec3 base = mix(PAPER, tint, .30 + .34 * smoothstep(.35, .7, v)); float s = (1. - light) * .72 + (1. - v) * .22, hatch = abs(fract(t.y * ball.z * cam.z / 5.5 + sin(t.x * 2.) * .4) - .5) * 2.; col = mix(base, INK, smoothstep(.12, -.12, hatch - clamp(s - .22, 0., 1.) * .95) * .82); col = mix(col, INK, smoothstep(1. - px * 3., 1. - px * 1.6, r)); }
    c = vec4(col, 1. - smoothstep(1. - px * 1.3, 1., r)); }
  else if (dark > .5) { float day = max(0., dot(normalize(q), L.xy)); c = vec4(mix(tint, vec3(.7, .85, 1.), .5), exp(-(r - 1.) * 15.) * .42 * day); }
  bool front = k.y > 0.; if (halo.a > 0. && (front || r > 1.)) { float a = halo.a + c.a * (1. - halo.a); c = vec4((halo.rgb * halo.a + c.rgb * c.a * (1. - halo.a)) / max(a, 1e-4), a); }
  o = vec4(c.rgb * c.a, c.a);
}`;

export function sky(canvas: HTMLCanvasElement): { draw(s: Shot): void; free(): void } | null {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" }); if (!gl) return null;
  const make = (frag: string) => { const p = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]] as const) { const s = gl.createShader(t)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error("planets:", gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); const at = new Map<string, WebGLUniformLocation | null>(); return { p, u: (n: string) => { if (!at.has(n)) at.set(n, gl.getUniformLocation(p, n)); return at.get(n)!; } }; };
  const back = make(SKY), ball = make(BALL), vao = gl.createVertexArray();
  const share = (g: typeof back, s: Shot) => { gl.useProgram(g.p); gl.uniform2f(g.u("size"), s.w, s.h); gl.uniform2f(g.u("at"), ...s.at); gl.uniform2f(g.u("star"), ...s.star); gl.uniform3f(g.u("cam"), ...s.cam); gl.uniform3f(g.u("accent"), ...s.accent); gl.uniform1f(g.u("dpr"), s.dpr); gl.uniform1f(g.u("dark"), s.dark ? 1 : 0); gl.uniform1f(g.u("time"), s.time); };
  return {
    draw(s) {
      if (gl.isContextLost()) return; const W = Math.round(s.w * s.dpr), H = Math.round(s.h * s.dpr); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } gl.viewport(0, 0, W, H); gl.bindVertexArray(vao); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
      share(back, s); gl.uniform1i(back.u("n"), s.orbits.length); if (s.orbits.length) gl.uniform2fv(back.u("orbit"), s.orbits.flat()); gl.uniform1f(back.u("sun"), s.sun); gl.uniform1f(back.u("dim"), s.dim); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SCISSOR_TEST); share(ball, s);
      for (const g of [...s.globes].sort((a, b) => a.depth - b.depth)) { const k = g.r * s.cam[2] * (g.ring ? 2.15 : 1.35) + 3, x = (g.x - s.cam[0]) * s.cam[2] + s.at[0], y = (g.y - s.cam[1]) * s.cam[2] + s.at[1]; if (x + k < 0 || y + k < 0 || x - k > s.w || y - k > s.h) continue; gl.scissor(Math.floor((x - k) * s.dpr), Math.floor((s.h - y - k) * s.dpr), Math.ceil(2 * k * s.dpr), Math.ceil(2 * k * s.dpr)); gl.uniform4f(ball.u("ball"), g.x, g.y, g.r, 0); gl.uniform3f(ball.u("tint"), ...g.colour); gl.uniform1f(ball.u("seed"), g.seed); gl.uniform1f(ball.u("ring"), g.ring ? 1 : 0); gl.uniform1f(ball.u("spin"), g.spin); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    },
    free() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
