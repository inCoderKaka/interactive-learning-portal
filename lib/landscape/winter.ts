// What covers the mountains in winter: snow, bare rock and conifer forest. The surface and the forest are worked out once on the
// graphics card when a mountain loads (SURFACE_F, WOODS_F); from the forest every tree gets its place (plant). The light on the ground
// is worked out again only when the sun or the moon moves (SUNLIT_F).

/** how far the forest and the sunlight reach, in map units: a little past the map on every side */
export const EDGE = 0.6, SPAN = 1 + 2 * EDGE;
/** pixels across: surface, forest, sunlight at rest, sunlight while it moves */
export const SIZES = { surface: 2048, woods: 704, sun: 1024, sunMoving: 512 } as const;

export const FULL_V = `#version 300 es
layout(location=0) in vec2 g; out vec2 uv; void main(){ uv=g; gl_Position=vec4(g*2.-1.,0.,1.); }`;

const NOISE = `
float hs(ivec2 p){ uint x=uint(p.x)*1597334677u^uint(p.y)*3812015801u; x=(x^(x>>15))*2246822519u; x^=x>>13; return float(x&0xffffu)/65535.; }
vec2 gd(ivec2 p){ float a=hs(p)*6.2832; return vec2(cos(a),sin(a)); }
float gn(vec2 p){ ivec2 i=ivec2(floor(p)); vec2 f=fract(p), u=f*f*f*(f*(f*6.-15.)+10.); return 1.5*mix(mix(dot(gd(i),f),dot(gd(i+ivec2(1,0)),f-vec2(1.,0.)),u.x),mix(dot(gd(i+ivec2(0,1)),f-vec2(0.,1.)),dot(gd(i+ivec2(1,1)),f-vec2(1.,1.)),u.x),u.y); }
float rd(vec2 p){ return 1.-abs(gn(p))*1.8; }`;

/** The ground up close: red = snow, green = tone of the rock, blue and alpha = which way it faces, with ribs, gullies and boulders that are too fine for the height map.
 *  Noise smeared along the fall line gives the streaks of snow between ribs of rock. */
export const SURFACE_F = (W: number, HS: number) => `#version 300 es
precision highp float; precision highp int; uniform highp sampler2D H; uniform sampler2D A; in vec2 uv; out vec4 o; const float W=${W.toFixed(1)}, HS=${HS.toFixed(2)};${NOISE}
float px(ivec2 p){ return texelFetch(H,clamp(p,ivec2(0),textureSize(H,0)-1),0).r; }
vec4 cu(float t){ float a=1.-t; return vec4(a*a*a,3.*t*t*t-6.*t*t+4.,3.*a*a*a-6.*a*a+4.,t*t*t)/6.; }
float hg(vec2 u){ vec2 q=u*vec2(textureSize(H,0))-.5; ivec2 i=ivec2(floor(q)); vec2 f=fract(q); vec4 a=cu(f.x), b=cu(f.y); float s=0.; for(int y=0;y<4;y++) for(int x=0;x<4;x++) s+=px(i+ivec2(x-1,y-1))*a[x]*b[y]; return s*HS; }
vec2 slope(float e){ return vec2(hg(uv+vec2(e,0.))-hg(uv-vec2(e,0.)),hg(uv+vec2(0.,e))-hg(uv-vec2(0.,e)))/(2.*e*W); }
float run(vec2 p, vec2 d, float f, float len){ float s=0.; for(int i=0;i<9;i++) s+=gn((p+d*(float(i)/8.-.5)*len)*f); return s/3.4; }
void main(){ vec2 p=uv*W, g=slope(1./1024.), G=slope(6./1024.); float h=hg(uv)/HS, st=length(G), ao=texture(A,uv).r; vec2 dn=G/max(st,1e-3);
  float rocky=smoothstep(.38,.95,st), s0=run(p+1.3,dn,3.6,.80), s1=run(p,dn,8.,.42), s2=run(p+3.7,dn,21.,.17), s3=run(p+9.1,dn,48.,.06);
  float ridge=.085*rd(p*1.9+gn(p*1.1)*.8)+.034*rd(p*5.1+3.)+.012*rd(p*12.7)+.0048*rd(p*29.)+.0018*rd(p*61.)+.060*s0+.036*s1+.012*s2+.0035*s3;
  float d=ridge*mix(.10,1.15,rocky)+.004*gn(p*5.)+.0012*gn(p*22.); float t=W/float(${SIZES.surface}); g+=vec2(dFdx(d),dFdy(d))/t;
  vec3 n=normalize(vec3(-g.x,1.,-g.y)); float steep=1.-n.y;
  float hold=.455+.085*gn(p*.9)+.085*s0+.095*s1+.075*s2+.050*s3-(ao-.60)*.26+.025*gn(p*9.)+.022*gn(p*24.)+.022*gn(p*53.)+.045+.05*smoothstep(.35,.7,h)+.15*rocky*smoothstep(.1,.9,sin(h*190.+gn(p*2.3)*4.+s1*3.+gn(p*11.)*1.2)); // how steep it can get before snow slides off: less on ridges, more in gullies
  float snow=.5+(hold-steep)*3.2, tone=.5+.26*gn(p*7.)+.20*gn(p*24.)+.14*sin(h*150.+gn(p*1.7)*5.)+.16*s2;
  snow=mix(snow,1.,smoothstep(.30,.10,st)*.8); o=vec4(clamp(snow,0.,1.),clamp(tone,0.,1.),n.xz*.5+.5); }`;

/** Where trees grow (red), and how steep it is (green): below the tree line, on slopes that hold soil, in stands with clearings between them, not in the water and not on a trail */
export const WOODS_F = (head: string) => head + `
uniform sampler2D Path; in vec2 uv; out vec4 o; ${NOISE}
void main(){ vec2 q=uv*${SPAN.toFixed(2)}-${EDGE.toFixed(2)}, p=q*W; float e=2.5/1024., h=hgt(q)/HS; vec2 g=vec2(hgt(q+vec2(e,0.))-hgt(q-vec2(e,0.)),hgt(q+vec2(0.,e))-hgt(q-vec2(0.,e)))/(2.*e*W); float st=length(g);
  float big=gn(p*.42+4.)+.55*gn(p*1.05)+.35*gn(p*2.6), fine=gn(p*6.);
  float line=.33+.055*big+.03*fine; float f=smoothstep(.040,.060,h)*(1.-smoothstep(line-.05,line+.035,h))*(1.-smoothstep(.85,1.35,st+fine*.15));
  f*=mix(.012,1.,smoothstep(-.34,.02,big+.38*fine+.18*gn(p*13.))); f*=1.-texture(Path,q).r*step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
  o=vec4(clamp(f,0.,1.),clamp(st*.5,0.,1.),0.,1.); }`;

/** which ground the sun or the moon reaches */
export const SUNLIT_F = (head: string) => head + `
in vec2 uv; out vec4 o;
void main(){ vec2 q=uv*${SPAN.toFixed(2)}-${EDGE.toFixed(2)}; vec3 s=normalize(Sun), p=vec3((q.x-.5)*W,hgt(q)+.018,(q.y-.5)*W); float r=1., t=.03; for(int i=0;i<44;i++){ vec3 c=p+s*t; if(c.y>HS*1.02) break; float d=c.y-hgt(c.xz/W+.5); r=min(r,16.*d/t); if(r<0.) break; t+=max(.024,d*.5)+t*.025; } o=vec4(smoothstep(0.,1.,clamp(r,0.,1.))); }`;

/** Trees: one flat picture each, turned towards the camera and lit as if round. */
export const TREE_V = (head: string) => head + `
layout(location=0) in vec2 c; layout(location=1) in vec4 t; layout(location=2) in float k; uniform vec3 Up; uniform sampler2D Lit6; out vec2 q; out vec3 w, n; out float sh, tint; flat out float near;
void main(){ vec3 e=Eye-t.xyz; float d=length(e); vec3 flatE=normalize(vec3(e.x,0.,e.z)+1e-5), r=normalize(cross(vec3(0.,1.,0.),flatE)), up=normalize(mix(vec3(0.,1.,0.),Up,smoothstep(.45,1.,e.y/d)*.75)); float size=t.w*(1.-Map)*smoothstep(.20,.62,d); // none so close that it fills the picture
  float v=floor(k*4.), s=c.x*2.; w=t.xyz+r*c.x*size*.50+up*(c.y-.03)*size; n=normalize(r*s*.95+flatE*.55+vec3(0.,.35+.3*c.y,0.)); q=vec2((v+c.x+.5)/4.,1.-c.y); tint=fract(k*57.3); near=size/max(d,.01);
  sh=textureLod(Lit6,((t.xz/W+.5)+${EDGE.toFixed(2)})/${SPAN.toFixed(2)},0.).r; gl_Position=VP*vec4(w,1.); }`;
export const TREE_F = (head: string) => head + `
in vec2 q; in vec3 w, n; in float sh, tint; flat in float near; out vec4 o; uniform sampler2D Tree;
void main(){ vec4 a=texture(Tree,q); if(a.a<.06) discard; a.rgb/=a.a; float l=length(vec2(dFdx(q.y),dFdy(q.y)))*256.; a.a=clamp((a.a*(1.+max(0.,log2(max(l,1.)))*.22)-.42)/max(fwidth(a.a),.12)+.5,0.,1.); if(a.a<.02) discard;
  float nl=max(dot(normalize(n),normalize(Sun)),0.); vec3 leaf=Wood*mix(vec3(.70,.92,1.05),vec3(1.40,1.10,.72),tint*tint)*(.16+1.9*a.r); vec3 alb=mix(leaf,Snow*.92,a.g*mix(.45,.85,fract(tint*7.3)));
  vec3 c=alb*(SunC*(nl*1.05+.12)*sh+Amb*mix(.55,1.05,a.r)); o=vec4(tone(haze(c,w)),a.a); }`;

/** Four conifers, painted once: red = how much light the needles catch, green = snow, alpha = shape. Hundreds of drooping twigs, lower ones first, each a little out of line; snow lies in patches on the outer ones */
export function treeArt(): HTMLCanvasElement {
  const cv = document.createElement("canvas"), w = 160, h = 320; cv.width = w * 4; cv.height = h; const x = cv.getContext("2d")!; let seed = 91; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; x.lineCap = "round";
  const line = (c: string, lw: number, ...p: number[]) => { x.strokeStyle = c; x.lineWidth = lw; x.beginPath(); x.moveTo(p[0], p[1]); if (p.length > 4) x.quadraticCurveTo(p[2], p[3], p[4], p[5]); else x.lineTo(p[2], p[3]); x.stroke(); };
  for (let v = 0; v < 4; v++) {
    const mid = v * w + w / 2, lean = (rnd() - 0.5) * 8, wide = [0.36, 0.43, 0.30, 0.40][v] * w, top = 12, foot = h - 16, snowy = [0.42, 0.28, 0.55, 0.20][v], n = [330, 380, 300, 350][v], gaps = Array.from({ length: 7 }, () => [rnd(), rnd() < 0.5 ? -1 : 1, 0.55 + rnd() * 0.3]); line("rgb(34,0,0)", 5, mid, h - 5, mid + lean * 0.6, top + 40);
    for (let i = 0; i < n; i++) { const t = 1 - i / n, s = (rnd() * 2 - 1), y = top + (foot - top) * t ** 0.92 + (rnd() - 0.5) * 7, side = Math.sign(s), gap = gaps.reduce((m, [a, b, k]) => (b === side && Math.abs(a - t) < 0.035 ? Math.min(m, k) : m), 1), half = wide * (0.05 + 0.95 * t ** 0.86) * (0.72 + rnd() * 0.42) * gap, cx = mid + lean * (1 - t), len = half * Math.abs(s) ** 0.6 * side, drop = (5 + 17 * t) * (0.5 + 0.7 * Math.abs(s)), out = Math.abs(s), light = Math.round((26 + 120 * rnd() ** 1.6) * (0.5 + 0.5 * out));
      line(`rgb(${Math.round(light * 0.4)},0,0)`, 6, cx + len * 0.15, y + 4, cx + len * 0.6, y + drop * 0.3 + 4, cx + len, y + drop + 4); line(`rgb(${light},0,0)`, 2.6, cx + len * 0.2, y, cx + len * 0.6, y + drop * 0.25, cx + len, y + drop);
      for (let m = 0; m < 3; m++) { const a = 0.4 + rnd() * 0.6, mx = cx + len * a, my = y + drop * a * a; line(`rgb(${Math.round(light * (0.5 + rnd() * 0.8))},0,0)`, 1.5, mx, my, mx + side * rnd() * 4, my + 5 + rnd() * 7); }
      if (out > 0.3 && rnd() < snowy) { const a = 0.35 + rnd() * 0.3, b = a + 0.2 + rnd() * 0.35; line(`rgb(${Math.round(170 + rnd() * 70)},255,0)`, 2 + rnd() * 2.6, cx + len * a, y + drop * a * a - 2, cx + len * b, y + drop * b * b - 1.5); } }
    line("rgb(120,0,0)", 2.2, mid + lean, top - 5, mid + lean, top + 16);
  }
  return cv;
}

/** The shadow each tree throws: a soft streak along the snow, away from the light, following the slope */
export const SHADE_V = (head: string) => head + `
layout(location=0) in vec2 c; layout(location=1) in vec4 t; uniform sampler2D Lit6; out vec2 q; out float a;
void main(){ vec3 s=normalize(Sun); vec2 d=-normalize(s.xz), r=vec2(-d.y,d.x); float size=t.w*(1.-Map), l=size*min(3.2,length(s.xz)/max(s.y,.12)), k=c.y*1.04-.04; vec2 p=t.xz+d*l*k+r*c.x*size*.50*(1.-.55*c.y); float dist=length(Eye-t.xyz); q=vec2(c.x*2.,c.y);
  a=.95*(1.-smoothstep(6.,9.5,dist))*smoothstep(.20,.62,dist)*textureLod(Lit6,((t.xz/W+.5)+${EDGE.toFixed(2)})/${SPAN.toFixed(2)},0.).r*(1.-Cloud); gl_Position=VP*vec4(p.x,hgt(p/W+.5)+.004,p.y,1.); gl_Position.z-=.0012*gl_Position.w; }`;
export const SHADE_F = (head: string) => head + `
in vec2 q; in float a; out vec4 o; void main(){ vec3 sky=Snow*Amb, tint=tone(sky)/tone(sky+Snow*SunC*max(normalize(Sun).y,.1)); tint=mix(tint,vec3(dot(tint,vec3(.3,.5,.2))),.4); o=vec4(mix(vec3(1.),tint,a*(1.-smoothstep(.25,1.,abs(q.x)))*(1.-smoothstep(.35,1.,q.y))),1.); }`; // it takes away the sunlight and leaves the blue of the sky

export interface Trees { data: Float32Array; n: number; chunks: { from: number; n: number; x: number; y: number; z: number }[] }
/** Give every tree its place: a loose grid over the forest, denser on the map than beyond it, sorted into squares so that those out of sight can be left out. Within a square the order is random, so drawing only the first part thins it evenly. */
export function* plant(woods: Uint8Array, gy: (x: number, z: number) => number, W: number): Generator<void, Trees> {
  const N = SIZES.woods, C = 2, reach = W / 2 + 5, side = Math.ceil((2 * reach) / C), bins: number[][] = Array.from({ length: side * side }, () => []); let seed = 4711; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lay = function* (step: number, a: number, skip: number, grow: number) { let row = 0; for (let z = -a; z < a; z += step) { if (++row % 48 === 0) yield; for (let x = -a; x < a; x += step) { const px = x + rnd() * step, pz = z + rnd() * step, pick = rnd(), k = rnd(), big = rnd(); if (Math.max(Math.abs(px), Math.abs(pz)) < skip) continue; const u = Math.min(N - 1, Math.floor(((px / W + 0.5 + EDGE) / SPAN) * N)), v = Math.min(N - 1, Math.floor(((pz / W + 0.5 + EDGE) / SPAN) * N)), f = woods[(v * N + u) * 4] / 255; if (pick > f) continue;
    bins[Math.min(side - 1, Math.floor((pz + reach) / C)) * side + Math.min(side - 1, Math.floor((px + reach) / C))].push(px, gy(px, pz), pz, (0.046 + 0.066 * big ** 2.4) * (0.62 + 0.38 * Math.min(1, f * 1.4)) * grow, k); } } };
  yield* lay(0.033, W / 2, 0, 1); yield* lay(0.066, reach, W / 2, 1.25); yield;
  const n = bins.reduce((s, b) => s + b.length / 5, 0), data = new Float32Array(n * 5), chunks: Trees["chunks"] = []; let at = 0;
  for (const [i, b] of bins.entries()) { const m = b.length / 5; if (!m) continue; if (i % 24 === 0) yield; const order = Array.from({ length: m }, (_, j) => j); for (let j = m - 1; j > 0; j--) { const r = Math.floor(rnd() * (j + 1)); [order[j], order[r]] = [order[r], order[j]]; } const x = ((i % side) + 0.5) * C - reach, z = (Math.floor(i / side) + 0.5) * C - reach; chunks.push({ from: at, n: m, x, y: gy(x, z), z }); for (const o of order) { for (let q = 0; q < 5; q++) data[at * 5 + q] = b[o * 5 + q]; at++; } }
  return { data, n, chunks };
}
