// The mountains, in WebGL2: one for Learn, one for Career. Each is an eroded heightfield with its own trails; moving between
// them goes through cloud. A sun and a moon that keep the time of day, and light in the accent colour. Scrolling tilts the view up into a survey map. It draws only while something is moving or the view is idle at
// the top of a page, and lowers its own resolution if the machine can't hold the frame rate.
import { CAREER_LAKE, CAREER_SUMMIT, CAREER_TRAILS, LEARN_LAKE, LEARN_SUMMIT, LEARN_TRAILS } from "./trails.gen";
import { EDGE, FULL_V, SIZES, SPAN, SHADE_F, SHADE_V, SUNLIT_F, SURFACE_F, TREE_F, TREE_V, WOODS_F, plant, treeArt, type Trees } from "./winter";
import { DRAFT_F, DRAFT_ROAD_F, DRAFT_V } from "./blueprint";
import { DESK_F, DESK_V } from "./desk";
import { TRAIN_LAND_F, TRAIN_ROAD_F, TRAIN_SKY_F } from "./train";
import { AIR_F, AIR_V, BUSH_F, BUSH_V, HOUSE_F, HOUSE_V, LANE_F, PATCH_F, PATCH_V, VILLAGE_LAND_F, VILLAGE_SKY_F, houseMesh, settle } from "./village";
import type { Place } from "@/lib/sitemap";

export type TrailId = keyof typeof LEARN_TRAILS | keyof typeof CAREER_TRAILS;
/** the two mountains, and the part of each map worth showing in the menu: [left, top, right, bottom] */
export const MAPS: Record<Place, { src: string; summit: [number, number]; lake: [number, number]; trails: Partial<Record<TrailId, [number, number][]>>; crop: [number, number, number, number] }> = {
  learn: { src: "/landscape/learn.webp", summit: LEARN_SUMMIT, lake: LEARN_LAKE, trails: LEARN_TRAILS, crop: [0.08, 0.06, 0.98, 0.92] },
  career: { src: "/landscape/career.webp", summit: CAREER_SUMMIT, lake: CAREER_LAKE, trails: CAREER_TRAILS, crop: [0.05, 0.10, 0.96, 0.965] },
};
export const trailsOf = (p: Place) => Object.keys(MAPS[p].trails) as TrailId[];
export const TRAIL_IDS: TrailId[] = [...trailsOf("learn"), ...trailsOf("career")];
export const mountainOf = (id: TrailId): Place => (id in CAREER_TRAILS ? "career" : "learn");
/** how the mountain is drawn: one way for each site look (lib/looks/catalogue.ts) */
export type Style = "mountain" | "blueprint" | "desk" | "train" | "village";
/** the ones that stand still: nothing in them moves by itself, so nothing is drawn while you read */
const STILL = new Set<Style | null>(["blueprint", "desk"]);
export type V3 = [number, number, number];
export interface View { eye: V3; tar: V3; fov: number; rise: number; /** how far right of centre, for the title on the left */ off: number; /** the same on a narrow screen, where the title is above */ offN?: number; calm: number; /** explored by hand: the picture stays centred where it is put, also from above */ free?: boolean; /** how high the view from above is, 1 = the whole mountain */ high?: number; /** haze starts this much further away, so a mountain seen from afar stays clear */ clear?: number }
/** a camera held by hand: around a point, at a distance, from a direction (az) and an angle above the ground (el) */
interface Held { tar: V3; az: number; el: number; dist: number }
const FAR = 14.5, NEAR = 1.3, HOME = 10.4;
/** how high the flat map is seen from, next to how far the mountain is */
const high = (dist: number) => (dist / HOME) ** 0.75 * 1.95, clearOf = (dist: number) => Math.max(0, dist - 6) * 0.8;
export const W = 16, HS = 3.5;
const LIT_W = 512;

type Light = Record<"sunC" | "amb" | "top" | "hor" | "glow" | "mist" | "rock" | "snow" | "wood" | "line" | "gnd" | "low" | "high" | "mline" | "ink", number[]> & { day: number };
/** where the sky is, for one viewpoint: the compass direction it looks in, how far to the right of that the sun comes up and goes down, how high it gets, and where it goes out of sight */
interface Sky { az: number; from: number; to: number; top: number; base: number }
/** time of day as one turn: 0 sunrise, 0.25 noon, 0.5 sunset, 0.75 midnight. These two are where the sky rests when day or night is chosen by hand */
export const REST = { light: 0.3, dark: 0.8 } as const;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: number[], b: number[], t: number) => a.map((x, i) => mixN(x, b[i], t));
const mix3 = (a: V3, b: V3, t: number) => mix(a, b, t) as V3;
const io = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
/** gentle at both ends, for camera flights */
const ease = (t: number) => t ** 3 * (t * (t * 6 - 15) + 10);
const hex = (h: string) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const sub = (a: V3, b: V3) => a.map((x, i) => x - b[i]) as V3;
const norm = (a: V3) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l) as V3; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

/** the colours of the flat map, when a palette brings its own (lib/looks/palettes.ts) */
export interface Paper { gnd: string; low: string; high: string; line: string; ink: string }
/** ac is the accent. It only tints the light: moonlight is dim and nearly colourless, daylight shows the ground as it is */
const LIGHT: Record<"dark" | "light", (ac: number[]) => Light> = {
  dark: (ac) => ({ sunC: mix([0.58, 0.74, 1], ac, 0.04).map((x) => x * 0.62), amb: [0.030, 0.052, 0.098], top: [0.0035, 0.0085, 0.0215], hor: mix([0.022, 0.050, 0.088], ac, 0.01), glow: mix([0.060, 0.125, 0.205], ac, 0.03), mist: [0.017, 0.036, 0.064], rock: [0.082, 0.084, 0.092], snow: [0.80, 0.87, 0.97], wood: [0.020, 0.028, 0.026], line: [0.46, 0.54, 0.62], gnd: hex("#12191b"), low: hex("#151f21"), high: hex("#25322f").map((x, i) => mixN(x, ac[i] * 0.12, 0.12)), mline: hex("#3a4c4d"), ink: hex("#cfd8da"), day: 0 }),
  light: (ac) => ({ sunC: mix([1, 0.93, 0.82], ac, 0.03).map((x) => x * 2.35), amb: [0.215, 0.315, 0.470], top: [0.022, 0.105, 0.360], hor: mix([0.34, 0.55, 0.80], ac, 0.01), glow: mix([1, 0.93, 0.80], ac, 0.05).map((x) => x * 0.30), mist: [0.27, 0.42, 0.63], rock: [0.150, 0.126, 0.108], snow: [0.90, 0.92, 0.95], wood: [0.052, 0.053, 0.022], line: [0.12, 0.17, 0.12], gnd: hex("#f3f6f2"), low: hex("#e0ebe4"), high: hex("#fbf6ea"), mline: hex("#b4c6bc"), ink: hex("#1d2c28"), day: 1 }),
};

/** the sun near the horizon, at sunrise and sunset: warm light and a glowing sky */
const lowSun = (l: Light, k: number): Light => (k <= 0 ? l : { ...l, sunC: mix(l.sunC, (l.day ? [2.5, 1.42, 0.78] : [0.95, 0.56, 0.50]), k * 0.8), top: mix(l.top, l.day ? [0.06, 0.13, 0.33] : [0.007, 0.015, 0.048], k * 0.75), hor: mix(l.hor, l.day ? [0.78, 0.50, 0.36] : [0.115, 0.080, 0.095], k * 0.8), glow: mix(l.glow, l.day ? [0.8, 0.38, 0.16] : [0.75, 0.26, 0.12], k * 0.85), mist: mix(l.mist, l.day ? [0.40, 0.37, 0.45] : [0.034, 0.042, 0.075], k * 0.7) });
const set1 = (gl: WebGL2RenderingContext, u: WebGLUniformLocation | null | undefined, v: number) => { if (u) gl.uniform1f(u, v); };
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** how high the sun is: 1 at noon, 0 on the horizon, -1 at midnight */
const height = (phase: number) => Math.sin(phase * 2 * Math.PI), lowOf = (phase: number) => Math.max(0, 1 - Math.abs(height(phase)) / 0.22);
/** all the light at one time of day. page: 0 for the night theme, 1 for the day one; the flat map lies under text, so its colours go with the page and not with the sky */
function lightAt(phase: number, beam: number[], page: number): Light {
  const h = height(phase), k = lowOf(phase), d = smooth(-0.12, 0.12, h), a = lowSun(LIGHT.dark(beam), k), b = lowSun(LIGHT.light(beam), k), paper = new Set(["gnd", "low", "high", "mline", "ink"]);
  return Object.fromEntries(Object.keys(a).map((n) => { const x = a[n as "day"], y = b[n as "day"], t = paper.has(n) ? page : d; return [n, typeof x === "number" ? mixN(x, y, t) : mix(x as number[], y as unknown as number[], t)]; })) as unknown as Light;
}
/** how far below eye level the horizon is, seen from here: the land ends 29 from its middle */
const dipOf = (e: V3) => Math.atan2(Math.max(0, e[1] - 0.2), 29 + Math.hypot(e[0], e[2]));
const turned = (az: number, el: number): V3 => [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)];
/** the sun and the moon cross the open part of the sky, half a turn apart. The light falls from their side, a little in front of the mountain, so its slopes keep their shape */
function heavens(phase: number, s: Sky): { sol: V3; lun: V3; from: V3 } {
  const h = height(phase), up = (x: number) => s.base + (s.top - s.base) * Math.sign(x) * (1 - (1 - Math.abs(x)) ** 2), day = phase < 0.75 ? phase : phase - 1, night = phase < 0.25 ? phase + 0.5 : phase - 0.5, across = (p: number) => s.az + mixN(s.from, s.to, p * 2);
  return { sol: turned(across(day), up(h)), lun: turned(across(night), up(-h)), from: turned(s.az + 1.58 - 0.3 * Math.cos(phase * 2 * Math.PI), 0.2 + (h > 0 ? 0.26 : -0.04) * h) };
}

/** The Blueprint look stands far back with a long lens, so that parallel lines stay parallel, and higher up: near the angle of an isometric drawing. Close-ups show a little more around them */
const LENS = 13, raised = (el: number) => el + 0.2 * Math.max(0, 1 - el / 1.37), roomy = (dist: number) => 1 + 1.2 * (1 - smooth(2.5, 9.5, dist));
function longLens(eye: V3, tar: V3, fov: number): { eye: V3; fov: number; dist: number } {
  const d = sub(eye, tar), near = Math.hypot(...d) || 1, el = raised(Math.asin(clamp(d[1] / near, -1, 1))), az = Math.atan2(d[2], d[0]), dist = (near * Math.tan((fov * Math.PI) / 360) * roomy(near)) / Math.tan((LENS * Math.PI) / 360), c = Math.cos(el) * dist;
  return { eye: [tar[0] + Math.cos(az) * c, tar[1] + Math.sin(el) * dist, tar[2] + Math.sin(az) * c], fov: LENS, dist };
}

/** The Paper desk look hangs straight above the sheet, a hair askew. Far away it centres the whole sheet; scrolling the page slides the board up a little */
const sheet = (dist: number) => 0.86 * Math.min(dist, 11 + (dist - 11) * 0.25) * (1 + 0.25 * smooth(6, 10, dist)) + 1.7 * (1 - smooth(2, 7, dist)) * smooth(1.2, 2.4, dist);
function fromAbove(eye: V3, tar: V3, k: number): { eye: V3; tar: V3; fov: number } {
  const dist = Math.hypot(...sub(eye, tar)), half = sheet(dist), whole = smooth(6, 10, dist), x = tar[0] * (1 - whole), z = tar[2] * (1 - whole) + k * half * 0.3, H = half / Math.tan((30 * Math.PI) / 360);
  return { tar: [x, 0, z], eye: [x + H * 0.004, H, z + H * 0.05], fov: 30 };
}

const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform mat4 VP; uniform sampler2D T, A, N; uniform vec3 Eye, Sun, SunC, Amb, Top, Hor, Glow, Mist, Rock, Snow, Wood, Line, Gnd, Low, High, MLine, Ink, Acc, Sol, Lun; uniform float Sink, Dip, Day, Dusk, Glo, Hz, Map, Time, Cloud, Px, Clear;
const float W=${W.toFixed(1)}, HS=${HS.toFixed(2)};
/* past the edge of the map the land goes on: the same ground mirrored, bent a little and pressed down into foothills. Ground.alt does the same sums */
float past(vec2 uv){ return smoothstep(0.,.32,length(max(abs(uv-.5)-.5,0.))); }
vec2 bend(vec2 uv, float k){ return uv+k*.12*vec2(sin(uv.y*7.1+uv.x*3.),sin(uv.x*6.3-uv.y*2.)); }
float hgt(vec2 uv){ float k=past(uv); if(k<=0.) return textureLod(T,uv,0.).r*HS; float h=textureLod(T,bend(uv,k),0.).r; return mix(h,.045+h*.24,k)*HS; }
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return texture(N,(i+f+.5)/256.).r; }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.03+3.)*.27+vn(p*4.1+7.)*.14+vn(p*8.3+1.)*.09; }
/* Dip: from high up the horizon lies below eye level, and the sky starts there */
vec3 air(vec3 d, float clouds){ d=normalize(vec3(d.x,d.y+Dip,d.z)); float y=max(d.y,0.); vec3 e=normalize(vec3(d.x,y*.8,d.z)); vec2 g=max(vec2(dot(e,normalize(vec3(Sol.x,max(Sol.y+Dip,0.)*.4,Sol.z))),dot(e,normalize(vec3(Lun.x,max(Lun.y+Dip,0.)*.4,Lun.z)))),0.), gw=vec2(Glo*mix(.30,1.,Dusk),(1.-Glo)*mix(.34,1.,Dusk)); float m=dot(g,gw);
  vec3 c=mix(Hor,Top,1.-exp(-y*mix(5.2,7.2,Day))); c+=Glow*(dot(pow(g,vec2(4.)),gw)*mix(.10,.22,Day)+dot(pow(g,vec2(12.)),gw)*.50+dot(pow(g,vec2(60.)),gw)*.45)*exp(-y*mix(5.6,4.4,Day));
  if(clouds<.5||d.y<=0.) return c;
  /* two layers: heaped cloud low down, lit from the side of the sun or the moon, and thin streaks of ice high up. Both seen on a flat ceiling, so they crowd together towards the horizon */
  vec2 q=d.xz/(d.y+.16), t=vec2(Time*.006,Time*.0025); vec2 p=q*.62+t; p+=.55*vec2(fb(p*.8+2.)-.5,fb(p*.8+9.)-.5); vec2 to=normalize(mix(Lun.xz,Sol.xz,Glo)); float bit=fb(p*7.5+3.)-.5, a=fb(p*1.5)+bit*.13, b=fb(p*1.5+to*.13)+(fb(p*7.5+to*.5+3.)-.5)*.13, clear=1.-smoothstep(.985,.9985,max(g.x*Glo,g.y*(1.-Glo)))*.9, thick=smoothstep(mix(.50,.44,Dusk),mix(.66,.70,Dusk),a+.05*smoothstep(.35,.0,y))*clear, lit=clamp(.55+(a-b)*5.,0.,1.);
  vec3 sun=SunC*mix(.36,.42,Day)+Glow*pow(m,3.)*1.5, dark=mix(Hor,Top,.35)*.75+Amb*mix(.30,.62,Day); vec3 heap=mix(dark,dark*.55+sun,lit*(1.-.45*smoothstep(.45,1.,thick)));
  float ice=smoothstep(.47,.82,fb(vec2(p.x*.55+p.y*.25,p.y*2.6-p.x*.7)+20.))*smoothstep(.10,.5,y)*mix(.16,.42,Day); c=mix(c,Hor*.5+sun*.8,ice*clear); return mix(c,mix(heap,Hor*1.05+Glow*.15,exp(-y*9.)*.6),thick*smoothstep(.0,.07,y)*mix(.80,.94,Day)); }
vec3 sky(vec3 d){ return air(d,1.); }
/* distance: far ground takes the colour of the air in front of it, and mist lies in the valleys */
vec3 haze(vec3 c, vec3 w){ vec3 v=w-Eye; float d=length(v); v/=d; float rim=smoothstep(19.,29.,length(w.xz)); d=max(0.,d-Clear); float f=1.-exp(-pow(d*mix(.046,.027,Day),1.7)), lo=exp(-max(w.y-.10,0.)*mix(3.4,3.2,Day))*(.15+1.05*fb(w.xz*.46+vec2(Time*.012,Time*.005)))*(1.-exp(-d*.13)); f=clamp(f+lo*mix(.46,.20,Day),0.,1.);
  vec3 b=air(normalize(vec3(v.x,.02-Dip,v.z)),0.); return mix(mix(c,mix(Mist*1.2,b,.55),f),air(v,0.),rim); }
vec3 tone(vec3 c){ c=max(c,0.); c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
vec3 flatc(vec3 c){ return pow(max(c,0.),vec3(1./2.2)); }`;
const LAND_V = HEAD + `
layout(location=0) in vec2 g; out vec3 w; out vec2 uv; invariant gl_Position; void main(){ uv=g; w=vec3((g.x-.5)*W, hgt(g)-Sink*step(.0001,min(min(g.x,1.-g.x),min(g.y,1.-g.y))), (g.y-.5)*W); gl_Position=VP*vec4(w,1.); }`;
const LAND_F = HEAD + `
in vec3 w; in vec2 uv; out vec4 o; uniform sampler2D Cov, Woods, Lit6;
void main(){
  vec3 v=normalize(w-Eye), s=normalize(Sun); if(length(w.xz)>29.){ vec3 c=mix(tone(air(v,0.)),flatc(Gnd),Map); o=vec4(mix(c,tone(Mist*1.15),Cloud),1.); return; }
  float off=past(uv), dist=length(w-Eye), alt=w.y/HS, rim=smoothstep(19.,29.,length(w.xz)); vec2 cu=bend(uv,off); vec4 cov=texture(Cov,cu); vec2 sq=(uv+${EDGE.toFixed(2)})/${SPAN.toFixed(2)}; float past2=smoothstep(.5,.42,max(abs(sq.x-.5),abs(sq.y-.5))), wood=mix(smoothstep(.35,.60,fb(w.xz*.5))*.8,texture(Woods,sq).r,past2), sh=mix(1.,texture(Lit6,sq).r,past2), // what was worked out ends a little past the map; beyond, a plain pattern in the haze
     ao=mix(texture(A,cu).r,.85,off);
  vec2 odd=1.-2.*mod(floor(cu),2.), d=(cov.ba*2.-1.)*odd; if(off>0.){ float e=1./700.; vec2 g=vec2(hgt(uv+vec2(e,0.))-hgt(uv-vec2(e,0.)),hgt(uv+vec2(0.,e))-hgt(uv-vec2(0.,e)))/(2.*e*W); vec3 b=normalize(vec3(-g.x,1.,-g.y)); d=mix(d,b.xz+d*.25,smoothstep(0.,.06,off)); }
  float close=exp(-dist*.55); vec2 rip=vec2(vn(w.xz*34.+7.)-.5,vn(w.xz*34.+31.)-.5)+.6*vec2(vn(w.xz*95.)-.5,vn(w.xz*95.+17.)-.5); d+=rip*.10*close; vec3 n=normalize(vec3(d.x,sqrt(max(.04,1.-dot(d,d))),d.y));
  // snow: a sharp, ragged edge up close, a grey average far away. The grain is slanted by height so that it doesn't smear down a cliff
  vec2 gp=w.xz+w.y*vec2(.71,.58); float g1=fb(gp*30.)-.5, g2=fb(gp*110.+5.)-.5;
  float blur_=clamp(max(length(dFdx(cu)),length(dFdy(cu)))*${SIZES.surface}.*.16,.0,1.), edge=mix(.09,.50,blur_), sn=smoothstep(.5-edge,.5+edge,cov.r+mix(0.,.18,off)+(g1*1.15+g2*1.05*close)*(1.-blur_*.85));
  vec3 rock=Rock*(.30+1.15*cov.g)*max(.25,1.+g1*1.9+g2*2.4*close)*mix(vec3(1.12,1.,.88),vec3(.92,1.,1.10),smoothstep(.15,.5,alt+cov.g*.2)); vec3 alb=mix(rock,Snow,sn);
  // under and between the trees: needles, trunks and their shade. Trees too far away to draw one by one are only this
  float stand=wood*mix(.42,.80,smoothstep(5.,17.,dist)), cell=vn(w.xz*27.)*.6+vn(w.xz*61.)*.4; alb=mix(alb,Wood*1.1,clamp(stand*mix(.45+1.3*cell,1.1,smoothstep(6.,20.,dist)),0.,.94)); ao*=1.-.35*wood;
  float nl=max(dot(n,s),0.), lake=smoothstep(.0295,.0235,alt); vec3 c=alb*(SunC*(nl*sh+.045*(.4+.6*ao))+Amb*(.42+.58*n.y)*mix(.34,1.08,ao)+Glow*.16*max(dot(n,normalize(vec3(-s.x,.35,-s.z))),0.)*ao);
  if(lake>0.){ vec3 r=reflect(v,normalize(vec3(sin(w.x*38.+Time*.6)*.006,1.,cos(w.z*44.+Time*.5)*.006))); float fr=.05+.95*pow(1.-max(-v.y,0.),4.), ice=max(smoothstep(.50,.60,smoothstep(.016,.027,alt)*.80+(fb(w.xz*5.+2.)-.5)*.55),smoothstep(.52,.80,fb(vec2(w.x*1.4+w.z*.8,w.z*7.-w.x*4.)))*.34); vec3 water=mix(mix(vec3(.010,.022,.028),vec3(.016,.060,.075),Day)*(.4+.6*sh),air(normalize(vec3(r.x,abs(r.y),r.z)),0.),fr)+SunC*pow(max(dot(r,s),0.),240.)*.5; c=mix(c,mix(water,Snow*(SunC*s.y*sh+Amb*.9)*.86,ice),lake); }
  c=tone(haze(c,w));
  if(Map>0.){ float k=alt*34., fw=max(fwidth(k),1e-4), dl=abs(fract(k-.5)-.5)/fw, mj=step(3.5,mod(floor(k+.5),4.)), band=floor(k)/34.; vec3 m=mix(Low,High,smoothstep(.05,.75,band)); m+=(nl-.45)*mix(.006,.035,Day)*(.5+.5*ao); float lm=(1.-smoothstep(mix(.40,.85,mj)*Px,mix(.40,.85,mj)*Px+1.,dl))*smoothstep(1.4,.5,fw); m=mix(m,MLine,lm*mix(.62,1.,mj)); m=mix(mix(m,mix(Low,MLine,.35),lake),Gnd,rim); c=mix(c,flatc(m),Map); }
  c=mix(c,tone(Mist*1.15),Cloud); o=vec4(c,1.);
}`;
/** depth only, drawn before the ground itself */
const DEEP_F = `#version 300 es
precision mediump float; void main(){}`;
const SKY_V = `#version 300 es
layout(location=0) in vec2 g; out vec2 q; void main(){ q=g*2.-1.; gl_Position=vec4(g*2.-1.,.99999,1.); }`;
const SKY_F = HEAD + `
in vec2 q; out vec4 o; uniform vec3 R, U, F; uniform vec2 Tn; uniform float Off;
void main(){ vec3 d=normalize(F+R*(q.x-Off)*Tn.x+U*q.y*Tn.y); vec3 c=sky(d); if(Day<.98&&d.y>.0){ vec2 sp=vec2(atan(d.x,-d.z),asin(d.y))*150.; vec2 id=floor(sp); float r=h1(id); vec2 c2=fract(sp)-.5-(vec2(h1(id+3.),h1(id+9.))-.5)*.6; c+=vec3(.9,.95,1.)*step(.975,r)*smoothstep(.13,.0,length(c2))*(.35+.65*h1(id+1.))*smoothstep(.06,.34,d.y)*(1.-Day)*.8; }
  float rise=smoothstep(-.012,.016,d.y-Hz), a=length(d-Sol), ra=mix(.023,.028,Dusk), wa=fwidth(a); vec3 sun=mix(vec3(11.,10.,8.2),vec3(7.,2.3,.55),Dusk); c+=sun*(.034*exp(-a*7.)+.16*exp(-a*30.))*smoothstep(-.10,.02,Sol.y-Hz)*rise; c=mix(c,sun,(1.-smoothstep(ra-wa,ra+wa,a))*rise);
  float b=length(d-Lun), rb=.021, wb=fwidth(b), out_=1.-smoothstep(.08,.75,Day); if(out_>0.){ vec3 s1=normalize(vec3(-Lun.z,0.,Lun.x)), s2=cross(s1,Lun); vec2 p=vec2(dot(d-Lun,s1),dot(d-Lun,s2))/rb; float z=sqrt(max(0.,1.-dot(p,p))); vec3 moon=vec3(.90,.94,1.)*mix(.46,1.,smoothstep(.36,.60,fb(p*1.15+vec2(5.3,2.1))))*(.72+.28*z)*1.25; c+=vec3(.42,.56,.78)*(.07*exp(-b*9.)+.26*exp(-b*42.))*out_*rise*smoothstep(-.10,.02,Lun.y-Hz); c=mix(c,moon,(1.-smoothstep(rb-wb,rb+wb,b))*rise*out_); }
  vec3 t=tone(c); t=mix(t,flatc(Gnd),Map); t=mix(t,tone(Mist*1.15),Cloud); t+=(h1(gl_FragCoord.xy)-.5)/255.*1.6; o=vec4(t,1.); }`;
const ROAD_V = HEAD + `
layout(location=0) in vec3 a; layout(location=1) in vec3 b; layout(location=2) in vec2 k; uniform vec2 Res; uniform float Wd, Rel; out vec2 t; out float far, hw;
void main(){ vec4 A0=VP*vec4((a+vec3(0.,.024,0.))*vec3(1.,Rel,1.),1.), B0=VP*vec4((b+vec3(0.,.024,0.))*vec3(1.,Rel,1.),1.); vec2 d=normalize((B0.xy/B0.w-A0.xy/A0.w)*Res+1e-5); float s=k.y; far=length(a-Eye); float wd=Wd*clamp(4.4/max(far,.1),.46,1.); hw=wd; A0.xy+=vec2(-d.y,d.x)*s*wd/Res*2.*A0.w; A0.z-=.0016*A0.w; gl_Position=A0; t=vec2(k.x,s); }`;
const ROAD_F = HEAD + `
in vec2 t; in float far, hw; out vec4 o; uniform sampler2D Lit; uniform float Row, Steps, Show, Ghost, Len, Dim, Dot; void main(){ if(t.x>Show) discard; float e=abs(t.y), w=texture(Lit,vec2(t.x,Row)).r; float core=1.-smoothstep(.20,.30,e), halo=pow(1.-clamp(e,0.,1.),2.2); float dash=smoothstep(.42,.36,abs(fract(t.x*Len)-.5));
  float lit=smoothstep(.12,.40,Day), rimmed=smoothstep(.20,.34,e); vec3 hot=mix(Acc,vec3(1.),.28*(1.-Day)); vec3 c=mix(mix(mix(vec3(.90,.96,.98),vec3(.010,.016,.030),rimmed),mix(vec3(.035,.075,.10),vec3(1.),rimmed),lit),mix(hot,Acc,smoothstep(.0,.25,e)),w); float a=mix((1.-smoothstep(.30,.42,e))*mix(.66,.74,lit)*dash, max(core, halo*mix(.42,.16,Day)), w)*Ghost*Dim*(1.-Cloud);
  if(Steps>0.){ float px=max(length(vec2(dFdx(t.x),dFdy(t.x))),1e-7), gap=1./(Steps*px), r=length(vec2((fract(t.x*Steps)-.5)*gap, e*hw)); float on=smoothstep(Dot*2.6,Dot*4.,gap)*step(.9,w)*step(.9,Ghost), b=(1.-smoothstep(Dot-1.,Dot,r))*on, lamp=pow(max(0.,1.-r/hw),2.)*on*(1.-Day)*.8; c=mix(c,mix(Acc,vec3(1.,.86,.62),.6),lamp); a=max(a,lamp*Dim*(1.-Cloud)); c=mix(c,mix(vec3(1.),Acc*.35,smoothstep(Dot*.42,Dot*.62,r)),b); a=mix(a,Dim*(1.-Cloud),b); } o=vec4(pow(max(c,0.),vec3(1./2.2))*a,a); }`;

export interface TrailGeo { id: TrailId; n: number; len: number; strip: Float32Array; point: (t: number) => V3 }
/** one mountain's ground: heights, sight lines and trails. Viewpoints are worked out from this alone */
export class Ground {
  trails = {} as Record<TrailId, TrailGeo>; readonly summit: [number, number]; readonly lake: [number, number];
  constructor(readonly id: Place, private H: Float32Array, private N: number) {
    this.summit = MAPS[id].summit; this.lake = MAPS[id].lake; for (const t of trailsOf(id)) this.trails[t] = this.route(t, MAPS[id].trails[t]!);
  }
  /** height of the ground (0–1) at map position u, v. Beyond 0–1 it goes on as the foothills the shader draws (hgt) */
  alt = (u: number, v: number) => { const e = clamp(Math.hypot(Math.max(Math.abs(u - 0.5) - 0.5, 0), Math.max(Math.abs(v - 0.5) - 0.5, 0)) / 0.32), k = e * e * (3 - 2 * e); if (k <= 0) return this.raw(u, v); const h = this.raw(u + k * 0.12 * Math.sin(v * 7.1 + u * 3), v + k * 0.12 * Math.sin(u * 6.3 - v * 2)); return mixN(h, 0.045 + h * 0.24, k); };
  private raw(u: number, v: number) { const H = this.H, N = this.N, fold = (t: number) => { const m = Math.abs(t % 2); return m > 1 ? 2 - m : m; }, x = fold(u) * (N - 1), y = fold(v) * (N - 1), i = Math.min(N - 2, x | 0), j = Math.min(N - 2, y | 0), a = x - i, b = y - j, k = j * N + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + N] * (1 - a) + H[k + N + 1] * a) * b; }
  at = (u: number, v: number, up = 0): V3 => [(u - 0.5) * W, this.alt(u, v) * HS + up, (v - 0.5) * W];
  gy = (x: number, z: number) => this.alt(x / W + 0.5, z / W + 0.5) * HS;
  /** can you see b from a, over the ground? */
  sees(a: V3, b: V3) { const top = HS * 1.02, k0 = a[1] > top && b[1] < top ? (a[1] - top) / (a[1] - b[1]) : 0, end = Math.max(0.95, 1 - 0.4 / Math.hypot(...sub(a, b))); for (let i = 2; i < 40; i++) { const k = k0 + ((1 - k0) * i) / 41, p = mix3(a, b, k); if (k < end && this.gy(p[0], p[2]) > p[1] + 0.02) return false; } return true; }
  clear(e: V3, min = 0.28): V3 { return [e[0], Math.max(e[1], this.gy(e[0], e[2]) + min), e[2]]; }
  private route(id: TrailId, P: [number, number][]): TrailGeo {
    let w = [] as V3[]; for (let i = 0; i < P.length - 1; i++) for (let s = 0; s < 3; s++) { const t = s / 3; w.push(this.at(P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t)); } w.push(this.at(...P[P.length - 1]));
    const soft = (n: number) => { for (let k = 0; k < n; k++) w = w.map((p, i) => (i && i < w.length - 1 ? [p[0], (w[i - 1][1] + 2 * p[1] + w[i + 1][1]) / 4, p[2]] as V3 : p)); }; soft(10); w = w.map((p) => [p[0], Math.max(p[1], this.gy(p[0], p[2])), p[2]]); soft(3);
    const L = [0]; for (let i = 1; i < w.length; i++) L.push(L[i - 1] + Math.hypot(...sub(w[i], w[i - 1]))); const T = L.map((x) => x / L[L.length - 1]), d: number[] = []; w.forEach((p, i) => { const n = w[Math.min(w.length - 1, i + 3)], m = w[Math.max(0, i - 3)], q = p.map((x, k) => x + (n[k] - m[k]) * 0.5); for (const s of [-1, 1]) d.push(...p, ...q, T[i], s); });
    return { id, n: w.length * 2, len: L[L.length - 1], strip: new Float32Array(d), point: (t: number) => { let i = T.findIndex((x) => x >= t); if (i < 1) i = i < 0 ? T.length - 1 : 1; const k = (t - T[i - 1]) / (T[i] - T[i - 1] || 1); return mix3(w[i - 1], w[i], clamp(k)); } };
  }
}
/** what only the winter mountain needs: snow and rock, the forest and its trees */
interface Winter { surface: WebGLTexture; woods: WebGLTexture; trees: Trees; treeBuf: WebGLBuffer; treeV: WebGLVertexArrayObject }
/** the houses and trees of the Village look, and how many steps each trail had when they were placed */
interface Village { key: string; n: number; trees: number; house: WebGLVertexArrayObject; tree: WebGLVertexArrayObject; roof: WebGLVertexArrayObject; air: WebGLVertexArrayObject; bufs: WebGLBuffer[] }
interface Loaded { ground: Ground; im: HTMLImageElement; H: Float32Array; heights: WebGLTexture; shade: WebGLTexture; winter?: Winter; village?: Village; roads: Partial<Record<TrailId, WebGLVertexArrayObject>> }
interface Cam { eye: V3; F: V3; R: V3; U: V3; tx: number; ty: number; off: number; ry: number; M: Float32Array; k: number; /** 0–1, how deep in cloud */ cloud: number }

const HOUSE_N = houseMesh().length / 9;
export class Landscape {
  ok = false;
  /** the mountain on screen now */
  here: Ground | null = null;
  cam: Cam | null = null; w = 1; h = 1;
  private gl!: WebGL2RenderingContext; private maps: Partial<Record<Place, Loaded>> = {}; private coming: Partial<Record<Place, Promise<Ground | null>>> = {};
  private view: View = { eye: [0, 2, 8], tar: [0, 1, 0], fov: 36, rise: 0.5, off: 0, calm: 0 };
  private s = 0; private sTo = 0; private sV = 0; private glide = false; private cloud = 0; private mx = 0; private my = 0; private tmx = 0; private tmy = 0; private time = 0; private goal: Held | null = null; private held: Held | null = null; /** looking straight down at the flat map */ flat = false; private dest: View | null = null;
  private light: Light | null = null; private phase: number = REST.dark; private page = 0; /** when a change of theme began, or 0. The whole sky moves then, so the picture is drawn a little softer (soft: the most pixels per point) and sharpens again once it rests */ private turning = 0; private soft = 9; private beam = [1, 0.25, 0.07]; private sky: Sky = { az: 0, from: 0.2, to: 0.5, top: 0.3, base: 0 }; private acc = [1, 0.25, 0.07]; private focus: TrailId | "all" | null = "all"; private dims: Record<string, number> = {}; private steps: Partial<Record<TrailId, number>> = {}; private show = 1;
  private dpr = 1; private maxDpr = 1.75; private slow = 0; private prev = 0; private on = false; private dirty = true; private last = 0; private seen = 0; private idle = true; private still: MediaQueryList; private dead = false;
  private anims: Record<string, { at: number; ms: number; f: (t: number) => void }> = {}; private subs = new Set<(c: Cam) => void>();
  private progs = {} as Record<"land" | "deep" | "sky" | "road" | "sunlit" | "surface" | "woods" | "tree" | "shade" | "draft" | "draftDeep" | "draftRoad" | "desk" | "deskRoad" | "trainLand" | "trainSky" | "trainRoad" | "villageLand" | "villageSky" | "lane" | "house" | "bush" | "patch" | "air", { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }>; style: Style | null = null; /** how much of a drawing is drawn, 0–1 */ private plot = 1; private pointed = false; private landV!: WebGLVertexArrayObject; private skyV!: WebGLVertexArrayObject; private nIdx = 0; private wideV!: WebGLVertexArrayObject; private nWide = 0; private litData = new Uint8Array(LIT_W * TRAIL_IDS.length); private litTex!: WebGLTexture; private fbo!: WebGLFramebuffer; private suns!: { tex: WebGLTexture; n: number }[]; private sunKey = ""; private sunAt = 0; private quad!: WebGLBuffer; private ro?: ResizeObserver;

  constructor(private cv: HTMLCanvasElement) {
    this.still = matchMedia("(prefers-reduced-motion: reduce)");
    const gl = cv.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
    if (!gl) return;
    this.gl = gl; this.ok = true; this.build();
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(this.cv);
    addEventListener("pointermove", this.move, { passive: true }); addEventListener("keydown", this.wake); document.addEventListener("visibilitychange", this.wake);
  }
  destroy() { this.dead = true; clearTimeout(this.later); this.ro?.disconnect(); removeEventListener("pointermove", this.move); removeEventListener("keydown", this.wake); document.removeEventListener("visibilitychange", this.wake); this.gl?.getExtension("WEBGL_lose_context")?.loseContext(); }
  private move = (e: PointerEvent) => { this.seen = performance.now(); if (e.pointerType === "touch") return; this.tmx = (e.clientX / innerWidth - 0.5) * 2; this.tmy = (e.clientY / innerHeight - 0.5) * 2; this.pointed = true; if (this.awake() || (this.style === "blueprint" && this.s < 0.85)) this.kick(); };
  private wake = () => { this.seen = performance.now(); if (!document.hidden) this.kick(); };

  private prog(v: string, f: string) { const gl = this.gl, p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); const u: Record<string, WebGLUniformLocation | null> = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i)!.name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; }
  private vao(f: () => void) { const v = this.gl.createVertexArray()!; this.gl.bindVertexArray(v); f(); this.gl.bindVertexArray(null); return v; }
  private buf(t: number, d: AllowSharedBufferSource) { this.gl.bindBuffer(t, this.gl.createBuffer()); this.gl.bufferData(t, d, this.gl.STATIC_DRAW); }
  private build() {
    const gl = this.gl;
    const G = 512, grid = new Float32Array((G + 1) ** 2 * 2), idx = new Uint32Array(G * G * 6); for (let j = 0, k = 0; j <= G; j++) for (let i = 0; i <= G; i++) { grid[k++] = i / G; grid[k++] = j / G; } for (let j = 0, k = 0; j < G; j++) for (let i = 0; i < G; i++) { const a = j * (G + 1) + i; idx[k++] = a; idx[k++] = a + G + 1; idx[k++] = a + 1; idx[k++] = a + 1; idx[k++] = a + G + 1; idx[k++] = a + G + 2; } this.nIdx = idx.length;
    this.landV = this.vao(() => { this.buf(gl.ARRAY_BUFFER, grid); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); this.buf(gl.ELEMENT_ARRAY_BUFFER, idx); });
    // the land around the map: finer near its edge, coarser far out. It reaches one row under the map so there is no gap between the two
    const out = Array.from({ length: 90 }, (_, i) => 1.6 * ((i + 1) / 90) ** 1.6), line = [...out.map((d) => -d).reverse(), ...Array.from({ length: 161 }, (_, i) => i / 160), ...out.map((d) => 1 + d)], n = line.length, wide = new Float32Array(n * n * 2), cells: number[] = [], inside = (i: number) => i > 90 && i < 90 + 159;
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++) { wide[k++] = line[i]; wide[k++] = line[j]; if (i < n - 1 && j < n - 1 && !(inside(i) && inside(j)) && Math.hypot(line[i] - 0.5, line[j] - 0.5) < 2.1) { const a = j * n + i; cells.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } } this.nWide = cells.length;
    this.wideV = this.vao(() => { this.buf(gl.ARRAY_BUFFER, wide); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); this.buf(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(cells)); });
    this.skyV = this.vao(() => { this.buf(gl.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); });
    this.litTex = this.tex(2, gl.R8, gl.RED, gl.UNSIGNED_BYTE, LIT_W, TRAIL_IDS.length, this.litData, gl.NEAREST);
    this.fbo = gl.createFramebuffer()!; this.quad = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, 0, 0.5, 0, -0.5, 1, 0.5, 1]), gl.STATIC_DRAW);
    // the grain of rock, snow and cloud, looked up instead of worked out for every pixel. The same on every visit
    let seed = 7; const grain = Uint8Array.from({ length: 65536 }, () => (seed = (seed * 16807) % 2147483647) >> 8); this.tex(3, gl.R8, gl.RED, gl.UNSIGNED_BYTE, 256, 256, grain, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.REPEAT);
  }
  /** what one style needs before it can draw anything, made the first time it is used */
  private tools(st: Style) {
    const P = this.progs, gl = this.gl;
    if (st === "blueprint") { if (!P.draft) Object.assign(P, { draft: this.prog(DRAFT_V(HEAD), DRAFT_F(HEAD)), draftDeep: this.prog(DRAFT_V(HEAD), DEEP_F), draftRoad: this.prog(ROAD_V, DRAFT_ROAD_F(HEAD)) }); return; }
    if (st === "desk") { if (!P.desk) Object.assign(P, { desk: this.prog(DESK_V(HEAD), DESK_F(HEAD)), deskRoad: this.prog(ROAD_V, DRAFT_ROAD_F(HEAD, "mix(Low,High,.72)")) }); return; }
    P.deep ??= this.prog(LAND_V, DEEP_F);
    if (st === "train") { if (!P.trainLand) Object.assign(P, { trainLand: this.prog(LAND_V, TRAIN_LAND_F(HEAD)), trainSky: this.prog(SKY_V, TRAIN_SKY_F(HEAD)), trainRoad: this.prog(ROAD_V, TRAIN_ROAD_F(HEAD)) }); return; }
    if (st === "village") { if (!P.house) Object.assign(P, { villageLand: this.prog(LAND_V, VILLAGE_LAND_F(HEAD)), villageSky: this.prog(SKY_V, VILLAGE_SKY_F(HEAD)), lane: this.prog(ROAD_V, LANE_F(HEAD)), house: this.prog(HOUSE_V(HEAD), HOUSE_F(HEAD)), bush: this.prog(BUSH_V(HEAD), BUSH_F(HEAD)), patch: this.prog(PATCH_V(HEAD), PATCH_F(HEAD)), air: this.prog(AIR_V(HEAD), AIR_F(HEAD)) }); return; }
    if (P.land) return; Object.assign(P, { land: this.prog(LAND_V, LAND_F), sky: this.prog(SKY_V, SKY_F), road: this.prog(ROAD_V, ROAD_F), sunlit: this.prog(FULL_V, SUNLIT_F(HEAD)), surface: this.prog(FULL_V, SURFACE_F(W, HS)), woods: this.prog(FULL_V, WOODS_F(HEAD)), tree: this.prog(TREE_V(HEAD), TREE_F(HEAD)), shade: this.prog(SHADE_V(HEAD), SHADE_F(HEAD)) });
    this.suns = [SIZES.sun, SIZES.sunMoving].map((n) => ({ tex: this.tex(6, gl.R8, gl.RED, gl.UNSIGNED_BYTE, n, n, null, gl.LINEAR), n }));
    { const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, treeArt()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); this.mips(); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); }
  }
  /** how far up each trail anything is walked */
  private walked: Partial<Record<TrailId, number>> = {}; private next: Style | null = null;
  /** Draw it another way from now on. Resolves once the mountains fetched so far are ready for it */
  async setStyle(st: Style): Promise<void> {
    if (!this.ok) return; this.next = st; if (this.style === st) return; this.tools(st); const ids = (Object.keys(this.maps) as Place[]).sort((a) => (a === this.here?.id ? -1 : 1));
    if (st === "mountain" && this.here) { this.wanted.add(this.here.id); await this.clothe(this.here.id); } if (this.dead || this.next !== st) return; // another one was chosen meanwhile
    this.style = st; this.sunKey = ""; if (this.here) this.rebind(); if (st === "blueprint") this.draught(); else this.plot = 1; this.dirty = true; this.kick(); if (st === "mountain") for (const id of ids.slice(1)) void this.clothe(id);
  }
  /** the drawing appears from the foot of the mountain up */
  private draught() { this.plot = 0; this.run("plot", 1500, (t) => { this.plot = t >= 1 ? 1 : 1 - (1 - t) ** 2.2; }); }
  private tex(unit: number, inner: number, f: number, t: number, w: number, h: number, d: ArrayBufferView | null, filter: number) { const gl = this.gl, x = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, f, t, d); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; }
  private mips() { const gl = this.gl; gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const x = gl.getExtension("EXT_texture_filter_anisotropic"); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
  /** fill a texture with what a shader works out; `rows` does only that part of it */
  private paint(name: "sunlit" | "surface" | "woods", tex: WebGLTexture, n: number, set: (u: Record<string, WebGLUniformLocation | null>) => void, rows?: [number, number]) { const gl = this.gl, p = this.progs[name]; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.viewport(0, 0, n, n); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); if (rows) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, rows[0], n, rows[1]); } gl.useProgram(p.p); set(p.u); gl.bindVertexArray(this.skyV); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); }
  /** Fetch one of the mountains; asking again returns the same one. `quiet` prepares it a little at a time, between frames, for later; asking without it hurries that along */
  load(id: Place, quiet = false): Promise<Ground | null> {
    if (!this.ok) return Promise.resolve(null); if (!quiet) this.wanted.add(id);
    return (this.coming[id] ??= new Promise<HTMLImageElement>((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { delete this.coming[id]; fail(new Error("The landscape could not be loaded.")); }; im.fetchPriority = "low"; /* the page itself comes first */ im.src = MAPS[id].src; }).then((im) => this.work(id, this.make(id, im)))).then((g) => (g && (!this.style || this.style === "mountain") ? this.clothe(id).then(() => g) : g));
  }
  private clothing: Partial<Record<Place, Promise<unknown>>> = {};
  /** snow, rock and trees for a mountain that has its shape already */
  private clothe(id: Place) { this.tools("mountain"); return (this.clothing[id] ??= this.work(id, this.dress(id))); }
  private wanted = new Set<Place>();
  private async work<T>(id: Place, work: Generator<void, T>): Promise<T | null> {
    const wait = (ms: number) => new Promise<void>((f) => setTimeout(f, ms)), free = () => new Promise<void>((f) => ("requestIdleCallback" in window ? requestIdleCallback(() => f(), { timeout: 400 }) : setTimeout(f, 24))); let since = performance.now();
    for (;;) {
      if (this.dead) return null; const r = work.next(); this.rebind(); if (r.done) return r.value;
      if (this.wanted.has(id)) { if (performance.now() - since > 40) { await wait(0); since = performance.now(); } } // someone is waiting for it: straight on, only letting the page breathe
      else { await free(); while (!this.wanted.has(id) && !this.dead && (this.turning || Object.keys(this.anims).length)) await wait(120); }
    }
  }
  private *make(id: Place, im: HTMLImageElement): Generator<void, Ground> {
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(im, 0, 0); yield; const n = im.width * im.height, a = new Uint8Array(n), H = new Float32Array(n), band = Math.ceil(im.height / 4);
    for (let y = 0; y < im.height; y += band) { const d = x.getImageData(0, y, im.width, Math.min(band, im.height - y)).data, o = y * im.width; for (let i = 0; i < d.length / 4; i++) { H[o + i] = (d[i * 4] * 256 + d[i * 4 + 1]) / 65535; a[o + i] = d[i * 4 + 2]; } yield; }
    const gl = this.gl, ground = new Ground(id, H, im.width); yield; const heights = this.tex(0, gl.R16F, gl.RED, gl.FLOAT, im.width, im.height, H, gl.LINEAR), shade = this.tex(1, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im.width, im.height, a, gl.LINEAR), roads: Loaded["roads"] = {}, put = (unit: number, t: WebGLTexture | null) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }, fold = () => { for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.MIRRORED_REPEAT); };
    for (const t of trailsOf(id)) roads[t] = this.vao(() => { this.buf(gl.ARRAY_BUFFER, ground.trails[t].strip); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, k, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 32, o); }); });
    put(0, heights); fold(); put(1, shade); fold(); yield;
    this.maps[id] = { ground, im, H, heights, shade, roads }; return ground;
  }
  private *dress(id: Place): Generator<void, void> {
    const gl = this.gl, m = this.maps[id]!, { im, H, heights, shade, ground } = m, put = (unit: number, t: WebGLTexture | null) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }, fold = () => { for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.MIRRORED_REPEAT); }, c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d")!; put(0, heights);
    // the surface from exact heights, then the forest with the trails kept open, then every tree. Other things are drawn between the steps, so each one says again which textures it reads
    const N = SIZES, exact = this.tex(4, gl.R32F, gl.RED, gl.FLOAT, im.width, im.height, H, gl.NEAREST), surface = this.tex(5, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, N.surface, N.surface, null, gl.LINEAR), part = N.surface / 8;
    for (let y = 0; y < N.surface; y += part) { put(1, shade); put(4, exact); put(5, null); this.paint("surface", surface, N.surface, (u) => { gl.uniform1i(u.H, 4); gl.uniform1i(u.A, 1); }, [y, part]); yield; }
    gl.deleteTexture(exact); put(4, surface); this.mips(); fold(); yield;
    x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = "#fff"; x.lineJoin = "round"; x.filter = "blur(3px)"; for (const t of trailsOf(id)) { const l = MAPS[id].trails[t]!; x.lineWidth = 13; x.beginPath(); l.forEach(([u, v], i) => (i ? x.lineTo(u * c.width, v * c.height) : x.moveTo(u * c.width, v * c.height))); x.stroke(); }
    const path = this.tex(5, gl.R8, gl.RED, gl.UNSIGNED_BYTE, 1, 1, new Uint8Array(1), gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); yield;
    const woods = this.tex(6, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, N.woods, N.woods, null, gl.LINEAR), got = new Uint8Array(N.woods * N.woods * 4); put(6, null); put(0, heights); put(1, shade); put(4, surface); put(5, path); this.paint("woods", woods, N.woods, (u) => { gl.uniform1i(u.T, 0); gl.uniform1i(u.Path, 5); });
    if (this.wanted.has(id)) gl.readPixels(0, 0, N.woods, N.woods, gl.RGBA, gl.UNSIGNED_BYTE, got);
    else { const b = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.bufferData(gl.PIXEL_PACK_BUFFER, got.length, gl.STREAM_READ); gl.readPixels(0, 0, N.woods, N.woods, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!; gl.flush(); for (let i = 0; i < 60 && !this.wanted.has(id) && gl.getSyncParameter(done, gl.SYNC_STATUS) !== gl.SIGNALED; i++) yield; gl.deleteSync(done); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, got); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(b); } // read it back once the card is done, without making the page wait
    gl.deleteTexture(path); yield; const trees = yield* plant(got, ground.gy, W), treeBuf = gl.createBuffer()!; yield; gl.bindBuffer(gl.ARRAY_BUFFER, treeBuf); gl.bufferData(gl.ARRAY_BUFFER, trees.data, gl.STATIC_DRAW);
    const treeV = this.vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); for (const l of [1, 2]) { gl.enableVertexAttribArray(l); gl.vertexAttribDivisor(l, 1); } });
    m.winter = { surface, woods, trees, treeBuf, treeV };
  }
  /** give the textures back to the mountain on screen */
  private rebind() { const m = this.here && this.maps[this.here.id], gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (m) [m.heights, m.shade, null, null, m.winter?.surface, m.winter?.woods, this.suns?.[this.sunFine ? 0 : 1].tex].forEach((t, i) => { if (t) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); } }); }
  /** put a loaded mountain on screen */
  private enter(id: Place) { this.here = this.maps[id]!.ground; this.rebind(); this.sunKey = ""; if (this.style === "blueprint") this.draught(); this.dirty = true; }

  private solve(): Cam {
    const st = this.view, all = io(clamp(Math.max(this.s, st.calm))), swing = this.style === "train" || this.style === "village", /* these looks don't tip into a map as the page scrolls: the camera walks round the mountain */ k = swing ? io(clamp(st.calm)) : all, z = st.high ?? 1, over: V3 = [st.tar[0], 6.6 * z, st.tar[2] + 1.1 * z]; let eye: V3 = swing ? this.round(st, io(clamp(this.s))) : [...st.eye], tar: V3 = [...st.tar]; const quiet = (1 - k) * (this.held ? Math.min(1, this.held.dist / HOME) * 0.5 : 1);
    eye = mix3(eye, over, k); tar = mix3(tar, [st.tar[0], 0, st.tar[2] - 0.2], k); eye = [eye[0] + this.mx * 0.14 * quiet, eye[1] - this.my * 0.06 * quiet, eye[2]]; eye[1] = Math.max(eye[1], this.here!.gy(eye[0], eye[2]) + 0.2); let angle = mixN(st.fov, 46, k), n = 0.05, f = 60; if (this.style === "desk") { const l = fromAbove(st.eye, st.tar, k); eye = l.eye; tar = l.tar; angle = l.fov; n = 1; f = 90; } else if (this.style === "blueprint") { const l = longLens(eye, tar, angle); eye = l.eye; angle = l.fov; n = Math.max(0.05, l.dist - 24); f = l.dist + 46; }
    const F = norm(sub(tar, eye)), R = norm(cross(F, [0, 1, 0])), U = cross(R, F), ty = Math.tan((angle * Math.PI) / 360) * (this.w < this.h ? 1.35 : 1), tx = (ty * this.w) / this.h, off = this.w < 900 ? st.offN ?? 0 : st.off, ry = -(st.rise - 0.5) * 2 * (st.free ? 1 : quiet);
    const V = [R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, -dot(R, eye), -dot(U, eye), dot(F, eye), 1], P = [1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, -off, -ry, -(f + n) / (f - n), -1, 0, 0, (-2 * f * n) / (f - n), 0], M = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let i = 0; i < 4; i++) s += P[i * 4 + r] * V[c * 4 + i]; M[c * 4 + r] = s; }
    return { eye, F, R, U, tx, ty, off, ry, M, k: all, cloud: this.cloud };
  }
  /** the viewpoint, walked some way round what it looks at, over any ground in between */
  private round(st: View, k: number): V3 { if (!k) return [...st.eye]; const d = sub(st.eye, st.tar), a = Math.atan2(d[2], d[0]) + k * 0.8, r = Math.hypot(d[0], d[2]), x = st.tar[0] + Math.cos(a) * r, z = st.tar[2] + Math.sin(a) * r; let y = st.eye[1] + k * 0.5; for (let i = 0; i <= 4; i++) y = Math.max(y, this.here!.gy(mixN(x, st.tar[0], i * 0.08), mixN(z, st.tar[2], i * 0.08)) + 0.45 * k); return [x, y, z]; }
  /** a viewpoint as this style looks from it */
  lens(v: View): View { if (this.style === "desk") return { ...v, ...fromAbove(v.eye, v.tar, 0) }; if (this.style !== "blueprint") return v; const l = longLens(v.eye, v.tar, v.fov); return { ...v, eye: l.eye, fov: l.fov }; }
  /** where a point of the ground is in this style: on the desk everything lies on the sheet */
  put(p: V3): V3 { return this.style === "desk" ? [p[0], 0, p[2]] : p; }
  /** can you see it from there? Nothing hides anything on a sheet of paper */
  sees(a: V3, b: V3) { return this.style === "desk" || !!this.here?.sees(a, b); }
  project(at: V3): [number, number, number] { const p = this.put(at), m = this.cam!.M, x = (i: number) => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i], q = x(3); return [((x(0) / q) * 0.5 + 0.5) * this.w, (0.5 - (x(1) / q) * 0.5) * this.h, q]; }

  private common({ u }: { u: Record<string, WebGLUniformLocation | null> }, L: Light) {
    const gl = this.gl, c = this.cam!; gl.uniformMatrix4fv(u.VP, false, c.M); const v3 = (n: string, a: number[]) => u[n] && gl.uniform3fv(u[n], a);
    const H = heavens(this.phase, this.sky); v3("Eye", c.eye); v3("Sun", H.from); v3("Sol", H.sol); v3("Lun", H.lun); gl.uniform1f(u.Hz, Math.sin(this.sky.base)); gl.uniform1f(u.Dip, Math.sin(dipOf(c.eye))); gl.uniform1f(u.Dusk, lowOf(this.phase)); gl.uniform1f(u.Glo, smooth(-0.3, 0.05, height(this.phase))); v3("SunC", L.sunC); v3("Amb", L.amb); v3("Top", L.top); v3("Hor", L.hor); v3("Glow", L.glow); v3("Mist", L.mist); v3("Rock", L.rock); v3("Snow", L.snow); v3("Wood", L.wood); v3("Line", L.line); v3("Gnd", L.gnd); v3("Low", L.low); v3("High", L.high); v3("MLine", L.mline); v3("Ink", L.ink); v3("Acc", this.acc);
    gl.uniform1f(u.Day, L.day); gl.uniform1f(u.Map, clamp((c.k - 0.25) / 0.6)); gl.uniform1f(u.Time, this.time); gl.uniform1f(u.Cloud, this.cloud); gl.uniform1f(u.Px, this.dpr); gl.uniform1f(u.Clear, this.view.clear ?? 0); gl.uniform1i(u.T, 0); gl.uniform1i(u.A, 1); gl.uniform1i(u.N, 3); gl.uniform1f(u.Rel, this.style === "desk" ? 0 : 1); if (u.Cov) { gl.uniform1i(u.Cov, 4); gl.uniform1i(u.Woods, 5); gl.uniform1i(u.Lit6, 6); }
  }
  /** Which ground is lit. Only worked out when the light has moved: roughly while it is moving, finely once it stays where it is */
  private sunlight(id: Place) {
    const gl = this.gl, from = heavens(this.phase, this.sky).from, key = id + from.map((x) => x.toFixed(4)).join(), now = performance.now(), moved = key !== this.sunKey; if (moved) { const jump = !this.sunKey || now - this.sunAt > 400; this.sunKey = key; this.sunAt = now; this.sunFine = jump && !Object.keys(this.anims).length; } else if (this.sunFine || Object.keys(this.anims).length) return; else this.sunFine = true;
    const t = this.suns[this.sunFine ? 0 : 1]; gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, null); this.paint("sunlit", t.tex, t.n, (u) => { gl.uniform1i(u.T, 0); gl.uniform3fv(u.Sun, from); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, t.tex); if (!this.sunFine) this.again();
  }
  private sunFine = false; private later?: ReturnType<typeof setTimeout>;
  private again() { clearTimeout(this.later); this.later = setTimeout(() => { this.dirty = true; this.kick(); }, 60); }
  /** the forest, square by square: none that are out of sight, fewer trees further away */
  private forest(m: Winter, L: Light, c: Cam) {
    if (c.k > 0.82) return; const gl = this.gl, far = 1.7, X = c.tx * (1 + Math.abs(c.off)), Y = c.ty * (1 + Math.abs(c.ry)), rx = far * Math.hypot(1, X), ry = far * Math.hypot(1, Y); gl.bindVertexArray(m.treeV); gl.bindBuffer(gl.ARRAY_BUFFER, m.treeBuf);
    const seen = m.trees.chunks.map((q) => { const d = sub([q.x, q.y, q.z], c.eye), z = dot(d, c.F); return { q, l: Math.hypot(...d), on: z > -far && Math.abs(dot(d, c.R)) < Math.max(z, 0) * X + rx && Math.abs(dot(d, c.U)) < Math.max(z, 0) * Y + ry }; }).filter((o) => o.on), each = (most: number) => { for (const { q, l } of seen) { if (l > most) continue; gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 20, q.from * 20); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, q.from * 20 + 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.ceil(q.n * clamp(1.35 - l / 22, 0.35, 1))); } };
    const S = this.progs.shade; gl.useProgram(S.p); this.common(S, L); gl.uniform1i(S.u.Lit6, 6); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.depthMask(false); each(11); gl.disable(gl.BLEND); gl.depthMask(true);
    const P = this.progs.tree; gl.useProgram(P.p); this.common(P, L); gl.uniform3fv(P.u.Up, c.U); gl.uniform1i(P.u.Tree, 7); gl.uniform1i(P.u.Lit6, 6); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); each(99);
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  }
  draw() {
    const L = this.light, gl = this.gl, map = this.here && this.maps[this.here.id]; if (!map || !L || this.dead || !this.style) return; this.cam = this.solve(); const c = this.cam; if (this.style === "blueprint" || this.style === "desk") { this[this.style === "desk" ? "desk" : "draft"](map, L, c); return this.subs.forEach((f) => f(c)); } if (this.style === "train" || this.style === "village") { this[this.style === "train" ? "poster" : "village"](map, L, c); return this.subs.forEach((f) => f(c)); } if (!map.winter) return; this.sunlight(map.ground.id);
    gl.viewport(0, 0, this.cv.width, this.cv.height); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
    // depth first, so slopes hidden behind others are never shaded: about half the work from low viewpoints
    const ground = (sink: WebGLUniformLocation | null) => { gl.uniform1f(sink, 0); gl.bindVertexArray(this.landV); gl.drawElements(gl.TRIANGLES, this.nIdx, gl.UNSIGNED_INT, 0); gl.uniform1f(sink, 0.05); gl.bindVertexArray(this.wideV); gl.drawElements(gl.TRIANGLES, this.nWide, gl.UNSIGNED_INT, 0); };
    gl.colorMask(false, false, false, false); gl.useProgram(this.progs.deep.p); gl.uniformMatrix4fv(this.progs.deep.u.VP, false, c.M); gl.uniform1i(this.progs.deep.u.T, 0); ground(this.progs.deep.u.Sink); gl.colorMask(true, true, true, true);
    gl.useProgram(this.progs.land.p); this.common(this.progs.land, L); ground(this.progs.land.u.Sink); this.forest(map.winter, L, c);
    const S = this.progs.sky; gl.useProgram(S.p); this.common(S, L); gl.uniform3fv(S.u.R, c.R); gl.uniform3fv(S.u.U, c.U); gl.uniform3fv(S.u.F, c.F.map((x, i) => x - c.U[i] * c.ry * c.ty)); gl.uniform2f(S.u.Tn, c.tx, c.ty); gl.uniform1f(S.u.Off, c.off); gl.bindVertexArray(this.skyV); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const D = this.progs.road; gl.useProgram(D.p); this.common(D, L); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1i(D.u.Lit, 2); gl.uniform2f(D.u.Res, this.cv.width, this.cv.height);
    gl.uniform1f(D.u.Dot, 4.6 * this.dpr); this.roads(D, map, 14, 11);
    this.subs.forEach((f) => f(c));
  }
  private roads(D: { u: Record<string, WebGLUniformLocation | null> }, map: Loaded, wide: number, slim: number, each?: (id: TrailId, r: TrailGeo) => void) {
    const gl = this.gl;
    for (const id of trailsOf(map.ground.id)) { const r = map.ground.trails[id], dim = this.dims[id] ?? 1; if (dim < 0.01) continue; const lead = this.focus === id; each?.(id, r); gl.uniform1f(D.u.Row, (TRAIL_IDS.indexOf(id) + 0.5) / TRAIL_IDS.length); gl.uniform1f(D.u.Steps, this.steps[id] ?? 0); gl.uniform1f(D.u.Wd, (lead ? wide : slim) * this.dpr); gl.uniform1f(D.u.Dim, dim); gl.uniform1f(D.u.Show, lead ? this.show : 1); gl.uniform1f(D.u.Len, r.len * 9); gl.bindVertexArray(map.roads[id]!); if (lead) { gl.disable(gl.DEPTH_TEST); gl.uniform1f(D.u.Ghost, 0.16); gl.drawArrays(gl.TRIANGLE_STRIP, 0, r.n); gl.enable(gl.DEPTH_TEST); } gl.uniform1f(D.u.Ghost, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, r.n); }
  }
  /** the ground in two passes: depth first, so that slopes hidden behind others are never shaded */
  private relief(P: { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }, L: Light, c: Cam) {
    const gl = this.gl, D = this.progs.deep, ground = (sink: WebGLUniformLocation | null) => { gl.uniform1f(sink, 0); gl.bindVertexArray(this.landV); gl.drawElements(gl.TRIANGLES, this.nIdx, gl.UNSIGNED_INT, 0); gl.uniform1f(sink, 0.05); gl.bindVertexArray(this.wideV); gl.drawElements(gl.TRIANGLES, this.nWide, gl.UNSIGNED_INT, 0); };
    gl.viewport(0, 0, this.cv.width, this.cv.height); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.colorMask(false, false, false, false); gl.useProgram(D.p); gl.uniformMatrix4fv(D.u.VP, false, c.M); gl.uniform1i(D.u.T, 0); ground(D.u.Sink); gl.colorMask(true, true, true, true); gl.useProgram(P.p); this.common(P, L); this.cover(P.u); ground(P.u.Sink);
  }
  /** for looks that don't become a map under the page: how far the page covers the picture, and how far it was tipped by hand */
  private cover(u: Record<string, WebGLUniformLocation | null>) { set1(this.gl, u.Veil, clamp((io(clamp(this.s)) - 0.15) / 0.6)); set1(this.gl, u.Map, clamp((io(clamp(this.view.calm)) - 0.25) / 0.6)); }
  private heaven(S: { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }, L: Light, c: Cam) { const gl = this.gl; gl.useProgram(S.p); this.common(S, L); this.cover(S.u); gl.uniform3fv(S.u.R, c.R); gl.uniform3fv(S.u.U, c.U); gl.uniform3fv(S.u.F, c.F.map((x, i) => x - c.U[i] * c.ry * c.ty)); gl.uniform2f(S.u.Tn, c.tx, c.ty); gl.uniform1f(S.u.Off, c.off); gl.bindVertexArray(this.skyV); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  /** put up the village of one mountain, again when a trail has gained a page */
  private settled(map: Loaded): Village {
    const ids = trailsOf(map.ground.id), key = ids.map((id) => this.steps[id] ?? 0).join(), old = map.village; if (old?.key === key) return old; const gl = this.gl; if (old) { old.bufs.forEach((b) => gl.deleteBuffer(b)); [old.house, old.tree, old.roof, old.air].forEach((v) => gl.deleteVertexArray(v)); }
    const { houses, trees } = settle(map.ground, (id) => this.steps[id as TrailId] ?? 0, (id) => (TRAIL_IDS.indexOf(id as TrailId) + 0.5) / TRAIL_IDS.length, W), bufs = [houses, trees, houseMesh()].map((d) => { const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; });
    const at = (b: WebGLBuffer, l: number, n: number, stride: number, off: number, each = 1) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride * 4, off * 4); gl.vertexAttribDivisor(l, each); }, card = () => at(this.quad, 0, 2, 2, 0, 0);
    return (map.village = { key, bufs, n: houses.length / 8, trees: trees.length / 5, house: this.vao(() => { for (let i = 0; i < 3; i++) at(bufs[2], i, 3, 9, i * 3, 0); at(bufs[0], 3, 4, 8, 0); at(bufs[0], 4, 4, 8, 4); }), tree: this.vao(() => { card(); at(bufs[1], 1, 4, 5, 0); at(bufs[1], 2, 1, 5, 4); }), roof: this.vao(() => { card(); at(bufs[0], 1, 3, 8, 0); }), air: this.vao(() => { card(); at(bufs[0], 3, 4, 8, 0); at(bufs[0], 4, 4, 8, 4); }) });
  }
  /** the Village look */
  private village(map: Loaded, L: Light, c: Cam) {
    const gl = this.gl, P = this.progs, V = this.settled(map), begin = (S: { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }) => { gl.useProgram(S.p); this.common(S, L); this.cover(S.u); if (S.u.Lit) gl.uniform1i(S.u.Lit, 2); if (S.u.Up) gl.uniform3fv(S.u.Up, c.U); return S.u; };
    this.relief(P.villageLand, L, c);
    begin(P.patch); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.depthMask(false); gl.bindVertexArray(V.tree); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, V.trees); gl.disable(gl.BLEND); gl.depthMask(true);
    begin(P.house); gl.bindVertexArray(V.house); gl.drawArraysInstanced(gl.TRIANGLES, 0, HOUSE_N, V.n); begin(P.bush); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(V.tree); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, V.trees); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); this.heaven(P.villageSky, L, c);
    const D = P.lane; begin(D); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform2f(D.u.Res, this.cv.width, this.cv.height); this.roads(D, map, 11, 9);
    const A = begin(P.air); gl.bindVertexArray(V.air); for (const k of L.day < 0.98 ? [-1, 0, 1, 2] : [0, 1, 2]) { gl.uniform1f(A.Puff, k); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, V.n); }
  }
  /** the Night train look */
  private poster(map: Loaded, L: Light, c: Cam) {
    const gl = this.gl, P = this.progs, D = P.trainRoad; this.relief(P.trainLand, L, c); this.heaven(P.trainSky, L, c);
    gl.useProgram(D.p); this.common(D, L); this.cover(D.u); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1i(D.u.Lit, 2); gl.uniform2f(D.u.Res, this.cv.width, this.cv.height); gl.uniform1f(D.u.Dot, 4 * this.dpr);
    this.roads(D, map, 15, 12, (id, r) => { const span = (this.walked[id] ?? 0) * r.len, a = (this.time * 0.8) / Math.max(1.2, span) + 1.1 + TRAIL_IDS.indexOf(id), way = Math.sin(a); if (span < 0.8 || (this.focus !== "all" && this.focus !== id)) gl.uniform4f(D.u.Train, 0, 1, 0, r.len); else gl.uniform4f(D.u.Train, clamp(((span - 0.75) * (0.5 - 0.5 * Math.cos(a)) + (way > 0 ? 0.75 : 0)) / r.len) /* its front: the upper end going up, the lower one coming down */, way > 0 ? 1 : -1, 0.15 + 0.85 * Math.abs(way), r.len); });
  }
  /** the Paper desk look: one flat picture of cork, paper and map, with the trails pencilled on top */
  private desk(map: Loaded, L: Light, c: Cam) {
    const gl = this.gl, P = this.progs, D = P.desk; gl.viewport(0, 0, this.cv.width, this.cv.height); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false); gl.useProgram(D.p); this.common(D, L); gl.bindVertexArray(this.skyV); gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.pencil(P.deskRoad, map, L, c, 11, 9); gl.enable(gl.DEPTH_TEST);
  }
  /** trails as lines on paper */
  private pencil(R: { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }, map: Loaded, L: Light, c: Cam, wide: number, slim: number) {
    const gl = this.gl; gl.useProgram(R.p); this.common(R, L); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1i(R.u.Lit, 2); gl.uniform2f(R.u.Res, this.cv.width, this.cv.height); gl.uniform1f(R.u.Plot, this.plot); gl.uniform1f(R.u.Dot, 4.4 * this.dpr); this.roads(R, map, wide, slim);
  }
  /** the Blueprint look: paper, then the ground as lines, then the trails */
  private draft(map: Loaded, L: Light, c: Cam) {
    const gl = this.gl, P = this.progs, g = L.gnd.map((x) => Math.max(0, x) ** (1 / 2.2)); gl.viewport(0, 0, this.cv.width, this.cv.height); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearColor(g[0], g[1], g[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const ground = (sink: WebGLUniformLocation | null) => { gl.uniform1f(sink, 0); gl.bindVertexArray(this.landV); gl.drawElements(gl.TRIANGLES, this.nIdx, gl.UNSIGNED_INT, 0); gl.uniform1f(sink, 0.05); gl.bindVertexArray(this.wideV); gl.drawElements(gl.TRIANGLES, this.nWide, gl.UNSIGNED_INT, 0); };
    gl.colorMask(false, false, false, false); gl.useProgram(P.draftDeep.p); gl.uniformMatrix4fv(P.draftDeep.u.VP, false, c.M); gl.uniform1i(P.draftDeep.u.T, 0); ground(P.draftDeep.u.Sink); gl.colorMask(true, true, true, true);
    const D = P.draft, at = this.pointed && c.k < 0.6 && !this.anims.cam ? this.under((this.mx / 2 + 0.5) * this.w, (this.my / 2 + 0.5) * this.h) : null; gl.useProgram(D.p); this.common(D, L); gl.uniform1f(D.u.Plot, this.plot); gl.uniform4f(D.u.Cut, at?.[0] ?? 0, at?.[1] ?? -9, at?.[2] ?? 0, at ? 1 : 0); ground(D.u.Sink);
    this.pencil(P.draftRoad, map, L, c, 11, 9);
  }

  // ---- one clock for everything that moves. It counts drawn time: while the page is busy loading, motion waits instead of skipping ahead ----
  private run(id: string, ms: number, f: (t: number) => void) { if (this.still.matches || ms <= 0) { delete this.anims[id]; f(1); this.dirty = true; this.kick(); return; } this.anims[id] = { at: 0, ms, f }; this.kick(); }
  private awake() { return this.ok && !!this.style && !STILL.has(this.style) && this.idle && !this.still.matches && Math.max(this.s, this.view.calm) < 0.85 && !document.hidden && performance.now() - this.seen < 25000; }
  private loop = (now: number) => {
    if (this.dead) return; const ids = Object.keys(this.anims), dt = this.prev ? Math.min(40, now - this.prev) : 16;
    if (ids.length && this.prev && now - this.prev < 200 && !(this.turning && now - this.turning < 1000)) { // in the first second of a change of theme the page is busy too, so late frames say nothing about the machine
       this.slow = this.slow * 0.9 + (now - this.prev) * 0.1; if (this.slow > 23 && this.dpr > 0.8) { if (this.turning) this.soft = this.dpr - 0.25; else this.maxDpr = this.dpr - 0.25; this.slow = 12; this.size(); } } this.prev = now;
    let busy = ids.length > 0; for (const id of ids) { const a = this.anims[id], t = clamp((a.at += dt) / a.ms); a.f(t); if (t >= 1 && this.anims[id] === a) delete this.anims[id]; }
    const gap = this.s - this.sTo; if (!this.glide && (gap || this.sV)) { const w = 26, x = dt / 1000, c = this.sV + w * gap, e = Math.exp(-w * x); this.s = this.sTo + (gap + c * x) * e; this.sV = (this.sV - w * c * x) * e; if (Math.abs(this.s - this.sTo) < 4e-4 && Math.abs(this.sV) < 4e-3) { this.s = this.sTo; this.sV = 0; } busy = true; }
    if (this.goal && this.held) { const g = this.goal, h = this.held, k = this.still.matches ? 1 : 1 - Math.exp(-dt / 80), off = Math.abs(g.az - h.az) + Math.abs(g.el - h.el) + Math.abs(g.dist - h.dist) / h.dist + Math.hypot(...sub(g.tar, h.tar)) / h.dist; if (off > 1e-5) { this.held = off < 4e-4 ? { ...g } : { tar: mix3(h.tar, g.tar, k), az: mixN(h.az, g.az, k), el: mixN(h.el, g.el, k), dist: h.dist * (g.dist / h.dist) ** k }; this.settle(); busy = true; } }
    const dx = this.tmx - this.mx, dy = this.tmy - this.my; if (Math.abs(dx) + Math.abs(dy) > 0.002 && this.s < 0.9) { this.mx += dx * 0.06; this.my += dy * 0.06; busy = true; }
    const rest = this.awake(); if (busy || this.dirty || (rest && now - this.last > 32)) { if (rest) this.time += Math.min(0.05, (now - this.last) / 1000); this.last = now; this.dirty = false; this.draw(); }
    if (busy || rest || this.dirty) requestAnimationFrame(this.loop); else this.on = false;
  };
  private kick() { if (!this.on && !this.dead && this.ok) { this.on = true; this.last = performance.now(); this.prev = 0; requestAnimationFrame(this.loop); } }
  private size() { const r = this.cv.getBoundingClientRect(); this.w = r.width || 1; this.h = r.height || 1; this.dpr = Math.min(this.maxDpr, this.soft, devicePixelRatio || 1); this.cv.width = Math.round(this.w * this.dpr); this.cv.height = Math.round(this.h * this.dpr); if (this.dest && !this.held && !this.anims.cam) this.sky = this.skyOf(this.dest); this.dirty = true; this.draw(); this.kick(); }

  onFrame(f: (c: Cam) => void) { this.subs.add(f); this.dirty = true; this.kick(); return () => { this.subs.delete(f); }; }
  /** the open part of the sky as seen from a viewpoint: the right half of the picture, above the ridge and below the buttons */
  private skyOf(v: View): Sky {
    const F = norm(sub(v.tar, v.eye)), R = norm(cross(F, [0, 1, 0])), U = cross(R, F), ty = Math.tan((v.fov * Math.PI) / 360) * (this.w < this.h ? 1.35 : 1), tx = (ty * this.w) / this.h, off = this.w < 900 ? v.offN ?? 0 : v.off, ry = -(v.rise - 0.5) * 2, az = Math.atan2(F[2], F[0]);
    const at = (x: number, y: number) => { const d = F.map((f, i) => f + R[i] * (x * 2 - 1 - off) * tx + U[i] * (1 - y * 2 - ry) * ty); return { side: ((Math.atan2(d[2], d[0]) - az + Math.PI * 3) % (Math.PI * 2)) - Math.PI, up: Math.atan2(d[1], Math.hypot(d[0], d[2])) }; };
    const base = -dipOf(v.eye), top = clamp(at(0.82, 0.17).up, base + 0.06, 0.8); return { az, from: at(0.6, 0.2).side, to: at(0.97, 0.2).side, top, base }; // the land reaches the horizon, so that is where they rise and set, also when the camera looks down
  }
  /** Fly to a viewpoint on a loaded mountain from wherever the camera is now: around the mountain, not through it, and over any
   *  ridge in between. To the other mountain, the way goes up into cloud and down out of it. */
  fly(to: Place, v: View, still = false) {
    if (!this.maps[to]) return; const cross = !!this.here && this.here.id !== to; if (!this.here) this.enter(to); const g = this.here!, c0 = this.cloud, over = (w: View, h: number): View => ({ ...w, eye: [w.eye[0], w.eye[1] + h, w.eye[2]], tar: [w.tar[0], w.tar[1] + h * 0.8, w.tar[2]] });
    const blend = (p: View, q: View, k: number): View => ({ eye: mix3(p.eye, q.eye, k), tar: mix3(p.tar, q.tar, k), fov: mixN(p.fov, q.fov, k), rise: mixN(p.rise, q.rise, k), off: mixN(p.off, q.off, k), offN: mixN(p.offN ?? 0, q.offN ?? 0, k), calm: mixN(p.calm, q.calm, k), high: mixN(p.high ?? 1, q.high ?? 1, k), clear: mixN(p.clear ?? 0, q.clear ?? 0, k), free: q.free });
    // start from what is on screen: however the camera was left by hand becomes part of the way there
    this.goal = this.held = null; if (!v.free) this.flat = false; if (v.free) { const d = Math.hypot(...sub(v.eye, v.tar)); v = { ...v, calm: this.flat ? 1 : 0, high: high(d), clear: clearOf(d) }; } this.dest = v; const a = { ...this.view }, s0 = this.sky, s1 = this.skyOf(v), spin = ((s1.az - s0.az + Math.PI * 3) % (Math.PI * 2)) - Math.PI, spinTo = (k: number) => { this.sky = { az: s0.az + spin * k, from: mixN(s0.from, s1.from, k), to: mixN(s0.to, s1.to, k), top: mixN(s0.top, s1.top, k), base: mixN(s0.base, s1.base, k) }; };
    if (cross) return this.run("cam", still ? 0 : 1900, (t) => { const up = t < 0.5; spinTo(up ? 0 : 1); if (!up && this.here!.id !== to) this.enter(to); this.view = up ? blend(a, over(a, 1.3), (t * 2) ** 2) : blend(over(v, 1.3), v, 1 - (2 - t * 2) ** 3); this.cloud = t >= 1 ? 0 : Math.max(c0 * (1 - t * 2), clamp(1.35 - Math.abs(t - 0.5) * 3.1)); });
    const C = g.at(...g.summit), pol = (e: V3) => [Math.hypot(e[0] - C[0], e[2] - C[2]), Math.atan2(e[2] - C[2], e[0] - C[0])], [r0, a0] = pol(a.eye), [r1, a1] = pol(v.eye), turn = ((a1 - a0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI, way = (k: number): V3 => { const r = mixN(r0, r1, k), q = a0 + turn * k; return [C[0] + Math.cos(q) * r, mixN(a.eye[1], v.eye[1], k), C[2] + Math.sin(q) * r]; };
    let hop = 0, far = 0; for (let i = 1; i <= 24; i++) { const p = way(i / 24), q = way((i - 1) / 24); far += Math.hypot(...sub(p, q)); if (i > 1 && i < 23) hop = Math.max(hop, (g.gy(p[0], p[2]) + 0.42 - p[1]) / Math.sin((Math.PI * i) / 24)); } hop = Math.min(3, Math.max(hop, far * 0.06));
    this.run("cam", still ? 0 : clamp(1150 + far * 130, 1250, 2600), (t) => { const k = ease(t), w = blend(a, v, k), e = way(k); w.eye = [e[0], e[1] + hop * Math.sin(Math.PI * k), e[2]]; this.view = w; spinTo(k); this.cloud = c0 * (1 - k); });
  }

  // ---- exploring by hand: every gesture moves a goal, and the camera eases after it ----
  private take(): Held | null {
    if (this.cloud > 0.05 || !this.here) return null; if (this.goal) return this.goal; delete this.anims.cam; const { eye, tar } = this.view, d = sub(eye, tar), dist = Math.hypot(...d);
    this.held = { tar: [...tar], az: Math.atan2(d[2], d[0]), el: Math.asin(d[1] / dist), dist }; return (this.goal = { ...this.held, tar: [...tar] });
  }
  private settle() { const h = this.held!, c = Math.cos(h.el) * h.dist; this.view = { ...this.view, tar: h.tar, eye: [h.tar[0] + Math.cos(h.az) * c, h.tar[1] + Math.sin(h.el) * h.dist, h.tar[2] + Math.sin(h.az) * c], high: high(h.dist), clear: clearOf(h.dist) }; this.dirty = true; }
  private nudge() { this.seen = performance.now(); this.kick(); }
  /** is the camera on its way somewhere? */
  get flying() { return !!this.anims.cam; }
  /** the ground under a point of the screen */
  private under(px: number, py: number): V3 | null {
    const c = this.cam; if (!c) return null; const x = ((px / this.w) * 2 - 1 - c.off) * c.tx, y = (1 - (py / this.h) * 2 - c.ry) * c.ty, d = norm(c.F.map((f, i) => f + c.R[i] * x + c.U[i] * y) as V3); if (this.style === "desk") { const t = -c.eye[1] / d[1], p = c.eye.map((e, i) => e + d[i] * t) as V3; return Math.max(Math.abs(p[0]), Math.abs(p[2])) < W / 2 ? p : null; }
    const t0 = d[1] < 0 && c.eye[1] > HS * 1.05 ? Math.max(0.15, (c.eye[1] - HS * 1.05) / -d[1]) : 0.15; // from far above, start where the land can begin
    for (let t = t0; t < t0 + 40; t += 0.03 + (t - t0) * 0.006) { const p = c.eye.map((e, i) => e + d[i] * t) as V3; if (Math.abs(p[0]) < W / 2 && Math.abs(p[2]) < W / 2 && p[1] <= this.here!.gy(p[0], p[2])) return p; } return null;
  }
  /** turn around the mountain: it follows the pointer. On the flat map a drag moves it instead */
  orbit(dx: number, dy: number) { const g = this.take(); if (!g) return; if (this.flat || this.style === "desk") return this.slide(dx, dy); g.az += dx * 0.0032; g.el = clamp(g.el + dy * 0.0042, 0.07, 1.3); this.nudge(); }
  /** slide along the ground: the place under the pointer stays under it */
  slide(dx: number, dy: number) {
    const g = this.take(); if (!g) return; const paper = this.flat || this.style === "desk", px = this.style === "desk" ? (2 * sheet(g.dist)) / this.h : (2 * Math.tan(((this.flat ? 46 : this.view.fov) * Math.PI) / 360) * (this.flat ? 6.6 * high(g.dist) : g.dist)) / this.h * (this.style === "blueprint" ? roomy(g.dist) : 1), a = paper ? Math.PI / 2 : g.az, deep = paper ? 1 : Math.max(0.4, Math.sin(this.style === "blueprint" ? raised(g.el) : g.el)), f = [-Math.cos(a), -Math.sin(a)], r = [-f[1], f[0]], R = W / 2 - 2;
    const x = clamp(g.tar[0] - r[0] * dx * px + (f[0] * dy * px) / deep, -R, R), z = clamp(g.tar[2] - r[1] * dx * px + (f[1] * dy * px) / deep, -R, R), near = 1 - clamp((g.dist - 3) / 6); g.tar = [x, mixN(g.tar[1], this.here!.gy(x, z), near), z]; this.nudge();
  }
  /** closer (f > 1) or further, towards a point of the screen when there is one. All the way out, the mountain is back in the middle */
  zoom(f: number, px?: number, py?: number) {
    const g = this.take(); if (!g) return; const d = clamp(g.dist / f, NEAR, FAR), k = this.style === "desk" ? sheet(d) / sheet(g.dist) : this.flat ? high(d) / high(g.dist) : d / g.dist, p = px === undefined ? null : this.under(px, py!); if (k === 1) return;
    if (k < 1 && p) g.tar = p.map((x, i) => x + (g.tar[i] - x) * k) as V3; else if (k > 1) { const c = this.here!.at(...this.here!.summit); const far = clamp((d - g.dist) / Math.max(0.01, HOME - g.dist)); g.tar = mix3(g.tar, [c[0], HS * 0.34, c[2]], far); g.el = Math.max(g.el, mixN(g.el, 0.4, far)); } else { const y = this.here!.gy(g.tar[0], g.tar[2]); g.tar = [g.tar[0], mixN(g.tar[1], y, 1 - k), g.tar[2]]; }
    g.dist = d; this.nudge();
  }
  /** the flat map, seen from straight above, or back to the mountain */
  setFlat(on: boolean) { if (on === this.flat) return; const g = this.take(); if (!g) return; this.flat = on; const from = this.view.calm; this.run("flat", 900, (t) => { this.view = { ...this.view, calm: mixN(from, on ? 1 : 0, t) }; }); }
  /** what the view is aimed at: a point on the ground, and from how far. During a flight it answers for where the flight ends */
  aim(): { tar: V3; dist: number; held: boolean } | null { const v = this.dest; if (this.goal) return { tar: this.goal.tar, dist: this.goal.dist, held: true }; return v ? { tar: v.tar, dist: Math.hypot(...sub(v.eye, v.tar)), held: false } : null; }
  /** put the middle of the picture somewhere else on the page (fractions of the window) */
  centre(x: number, y: number, ms = 350) { const a = this.view, off = x * 2 - 1; this.run("centre", ms, (t) => { const k = ease(t); this.view = { ...this.view, off: mixN(a.off, off, k), offN: mixN(a.offN ?? 0, off, k), rise: mixN(a.rise, y, k) }; }); }
  /** the time of day and the colour of the light. phase: the real one, or null for a fixed day or night. A change of theme runs the sky forward
   *  through sunset or sunrise to get there */
  setLight(theme: "dark" | "light", phase: number | null, accent: string, beam: string, still = false, paper?: Paper) {
    const p1 = phase ?? REST[theme], g1 = theme === "light" ? 1 : 0, b1 = hex(beam), c1 = hex(accent), first = !this.light, p0 = first ? p1 : this.phase, g0 = this.page, b0 = this.beam, c0 = this.acc, s0 = this.light, s1 = paper && { gnd: hex(paper.gnd), low: hex(paper.low), high: hex(paper.high), mline: hex(paper.line), ink: hex(paper.ink) }, own = lightAt(p1, b1, g1), old = first ? own : { gnd: s0!.gnd, low: s0!.low, high: s0!.high, mline: s0!.mline, ink: s0!.ink }, flat = s1 ?? own;
    const ahead = (((p1 - p0) % 1) + 1) % 1, way = ahead > 0.75 ? ahead - 1 : ahead; // undone half way: back the way it came
    const to = (k: number, q: number, page: number) => { this.phase = (((p0 + way * k) % 1) + 1) % 1; this.page = page; this.beam = mix(b0, b1, q); this.acc = mix(c0, c1, q); const turned = g0 === g1 ? q : clamp((page - g0) / (g1 - g0)); this.light = { ...lightAt(this.phase, this.beam, page), gnd: mix(old.gnd, flat.gnd, turned), low: mix(old.low, flat.low, turned), high: mix(old.high, flat.high, turned), mline: mix(old.mline, flat.mline, turned), ink: mix(old.ink, flat.ink, turned) }; };
    const turn = (on: boolean) => { const was = this.soft; this.turning = on ? performance.now() : 0; this.soft = on ? 1.35 : 9; if (this.soft !== was) this.size(); };
    if (first || still) { delete this.anims.light; turn(false); to(1, 1, g1); this.dirty = true; return this.kick(); }
    const big = Math.abs(way) > 0.1; turn(big);
    // from rest, soon at full speed, then slowly into place. The page fades while the sky is still on its way down (html.relight in globals.css has the same times)
    const go = (t: number) => (t < 0.25 ? 5.3333 * t * t : 1 - 1.5802 * (1 - t) ** 3);
    this.run("light", big ? 3000 : 1300, (t) => { to(big ? go(t) : 1 - (1 - t) ** 3, io(t), mixN(g0, g1, io(clamp(big ? (t * 3000 - 300) / 650 : t * 3)))); if (t >= 1 && big) turn(false); });
  }
  /** which trail leads; the others stay visible but step back ("all" shows every trail equally) */
  setFocus(id: TrailId | "all" | null, ms = 700) { const was = this.focus; this.focus = id; const from = { ...this.dims }; if (was !== id && id && id !== "all") { const s0 = 0; this.run("show", ms * 1.8, (t) => { this.show = mixN(s0, 1, 1 - (1 - t) ** 3); }); } this.run("dims", ms, (t) => { for (const k of TRAIL_IDS) this.dims[k] = mixN(from[k] ?? 1, id === "all" || id === k ? 1 : id === null ? 0.5 : 0.34, t); }); }
  /** which stretches of a trail are walked: [from, to, how much] with 1 = finished, less = started. steps = beads to set along the walked part, one per page */
  setWalked(id: TrailId, parts: [number, number, number][], steps = 0) { if (!this.ok) return; const row = TRAIL_IDS.indexOf(id) * LIT_W; for (let x = 0; x < LIT_W; x++) { const t = (x + 0.5) / LIT_W; let v = 0; for (const [a, b, k] of parts) if (t >= a && t < b && k > v) v = k; this.litData[row + x] = v * 255; } this.steps[id] = steps; this.walked[id] = Math.max(0, ...parts.map((p) => p[1])); const gl = this.gl; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.litTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, LIT_W, TRAIL_IDS.length, 0, gl.RED, gl.UNSIGNED_BYTE, this.litData); this.dirty = true; this.kick(); }
  /** how far the page is scrolled (0–1) tilts the view into the map. It follows the hand closely, and glides when a new page starts at its top */
  scroll(v: number) { const to = this.still.matches ? (v > 0.5 ? 1 : 0) : clamp(v); if (to === this.sTo) return; const leap = Math.abs(to - this.sTo) > 0.3; this.sTo = to; if (this.still.matches || !this.here) { this.s = to; this.sV = 0; this.dirty = true; }
    else if (leap || (!this.glide && Math.abs(to - this.s) > 0.3)) { this.glide = true; const k0 = io(this.s); this.run("tilt", 1400, (t) => { const k = mixN(k0, io(this.sTo), ease(t)); this.s = t >= 1 ? this.sTo : k < 0.5 ? Math.cbrt(k / 4) : 1 - Math.cbrt(2 * (1 - k)) / 2; this.sV = 0; if (t >= 1) this.glide = false; }); }
    this.kick(); }
  /** draw once more: something on top of the picture changed */
  look() { this.dirty = true; this.kick(); }
  hold(b: boolean) { this.idle = !b; if (!b) this.kick(); }
}
