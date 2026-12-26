// The Village look: the mountain as a picture-book hillside. Every page is a house beside its trail, and its windows light up
// once the page is finished. Meadows and clouds by day, a dark hillside full of lights by night.
import type { Ground } from "./scene";

/** a colour as the shaders count it */
const C = (hex: string) => `vec3(${[1, 3, 5].map((i) => ((parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2).toFixed(4)).join(",")})`;
const BOOK = `
uniform float Veil;
vec3 two(vec3 night, vec3 day){ return mix(night,day,Day); }
vec3 dawn(vec3 c, float k){ return mix(c,c*vec3(1.16,.92,.80)+vec3(.05,.012,.0),Dusk*k); }
vec3 heaven(vec3 d){ float up=clamp((d.y-Hz)/.62,0.,1.); vec3 c=mix(two(${C("#3c6b78")},${C("#fdf0d8")}),two(${C("#1a3b50")},${C("#c3e2ea")}),smoothstep(.0,.30,up)); c=mix(c,two(${C("#0c1c30")},${C("#85bfdd")}),smoothstep(.18,1.,up)); c=mix(c,mix(Acc,${C("#ffd9a8")},.5),exp(-up*7.)*mix(.05,.62,Dusk)); return c; }
/* the further away, the more of the sky is in it */
vec3 mist(vec3 c, vec3 w){ vec3 v=w-Eye; float d=length(v), k=max(0.,d-Clear*.6); v/=d; vec3 a=heaven(normalize(vec3(v.x,Hz+.02,v.z))); float f=1.-exp(-pow(k*.047,1.9)); return mix(c,mix(a,c,.10),mix(f,1.,smoothstep(17.,29.,length(w.xz)))*(1.-Map*.95)); }
vec3 under(vec3 c){ c=mix(c,Gnd,Veil*.84); return mix(c,two(${C("#28485a")},${C("#f4f1e6")}),Cloud); }`;

export const VILLAGE_SKY_F = (head: string) => head + BOOK + `
in vec2 q; out vec4 o; uniform vec3 R, U, F; uniform vec2 Tn; uniform float Off;
/* one bank of cloud: round heads on a flat foot */
float bank(vec2 p, float seed){ float c=0.; for(int i=-1;i<=1;i++){ float id=floor(p.x)+float(i), r=h1(vec2(id,seed)); vec2 q2=p-vec2(id+.5+(r-.5)*.5,0.); float k=.17+.17*h1(vec2(id,seed+4.)); c=max(c,1.-smoothstep(-.012,.012,length(q2*vec2(1.,1.15)-vec2(0.,k*.55))-k)); c=max(c,1.-smoothstep(-.012,.012,length(q2-vec2(k*.95,k*.28))-k*.62)); c=max(c,1.-smoothstep(-.012,.012,length(q2+vec2(k*1.05,-k*.22))-k*.54)); } return c*smoothstep(-.004,.012,p.y); }
void main(){ vec3 d=normalize(F+R*(q.x-Off)*Tn.x+U*q.y*Tn.y), c=heaven(d); float az=atan(d.x,-d.z), up=asin(clamp(d.y,-1.,1.))-asin(clamp(Hz,-1.,1.)), rise=smoothstep(-.012,.016,d.y-Hz);
  if(Day<.98&&d.y>0.){ vec2 sp=vec2(az,up)*62., id=floor(sp), f=fract(sp)-.5-(vec2(h1(id+3.),h1(id+9.))-.5)*.6; float r=h1(id), tw=.65+.35*sin(Time*(.6+r*1.4)+r*40.), s=smoothstep(.12,.03,length(f))+.7*smoothstep(.30,.0,abs(f.x)*9.+abs(f.y))+.7*smoothstep(.30,.0,abs(f.y)*9.+abs(f.x)); c+=${C("#fff3d6")}*step(.955,r)*min(s,1.)*tw*smoothstep(.05,.25,up)*(1.-Day)*.85; }
  float a=length(d-Lun), w=fwidth(a), b=length(d-Sol), wb=fwidth(b); c+=${C("#a9d0cf")}*(.34*exp(-a*9.)+.20*(1.-smoothstep(.118-w,.118+w,a)))*(1.-smoothstep(.1,.8,Day))*smoothstep(-.1,.02,Lun.y-Hz)*rise; c=mix(c,${C("#fff6df")},(1.-smoothstep(.052-w,.052+w,a))*rise*(1.-smoothstep(.2,.8,Day)));
  vec3 sun=mix(${C("#fff7dc")},${C("#ffb36b")},Dusk); c=mix(c,sun,(.46*exp(-b*7.)+.22*(1.-smoothstep(.13-wb,.13+wb,b)))*smoothstep(-.1,.02,Sol.y-Hz)*rise); c=mix(c,sun*1.05,(1.-smoothstep(.062-wb,.062+wb,b))*rise);
  float far=bank(vec2(az*2.1+Time*.004,(up-.20)*3.6),1.), near=bank(vec2(az*1.45+Time*.007+.4,(up-.34)*2.9),7.); vec3 puff=dawn(two(${C("#2b5266")},${C("#ffffff")}),1.); c=mix(c,puff,far*mix(.42,.72,Day)*(1.-smoothstep(1.2,1.4,up))); c=mix(c,puff,near*mix(.50,.86,Day));
  c=under(mix(c,Gnd,Map)); o=vec4(flatc(c)+(h1(gl_FragCoord.xy)-.5)*.008,1.); }`;

export const VILLAGE_LAND_F = (head: string) => head + BOOK + `
in vec3 w; in vec2 uv; out vec4 o;
vec2 slope(vec2 u, float e){ return vec2(hgt(u+vec2(e,0.))-hgt(u-vec2(e,0.)),hgt(u+vec2(0.,e))-hgt(u-vec2(0.,e)))/(2.*e*W); }
void main(){
  float alt=w.y/HS, far=length(w-Eye); vec2 g=slope(uv,1./400.)*.30+slope(uv,1./120.)*.70; vec3 n=normalize(vec3(-g.x,1.,-g.y)), s=normalize(vec3(Sun.x,max(Sun.y,.40),Sun.z)); float lit=dot(n,s), steep=1.-n.y, soft=fb(w.xz*1.3)-.5, fine=fb(w.xz*9.)-.5;
  vec3 low=two(${C("#2c5b5b")},${C("#b5d48f")}), mid=two(${C("#1f474f")},${C("#86b585")}), up=two(${C("#34566b")},${C("#b3b7c4")}), top=two(${C("#a7c3d2")},${C("#fffaf0")});
  float h=alt+soft*.10; vec3 c=mix(low,mid,smoothstep(.10,.26,h)); c=mix(c,up,smoothstep(.34,.52,h+steep*.35)); c=mix(c,top,smoothstep(.60,.64,h-steep*.22+fine*.10));
  // fields on the flat land: every one its own green, with a hedge between
  vec2 p=w.xz*1.15+vec2(fb(w.xz*.6),fb(w.xz*.6+8.))*1.5, id=floor(p), f=abs(fract(p)-.5); float field=smoothstep(.15,.10,alt)*smoothstep(.16,.07,steep)*smoothstep(.034,.045,alt), tone_=h1(id+2.); c=mix(c,mix(c,two(${C("#3f6a55")},${C("#ddd98c")}),step(.62,tone_)*.8)*(.90+.2*h1(id+5.)),field); float rows=smoothstep(.35,.5,abs(fract((h1(id+9.)>.5?p.x:p.y)*11.)-.5)); c*=1.-rows*step(.45,h1(id+7.))*field*.13*smoothstep(14.,5.,far); c=mix(c,mid*.80,smoothstep(.455,.475,max(f.x,f.y))*field*.75);
  // three flat tones of light, a little soft at the edges, as if painted
  float e=.045, tones=.66+.18*smoothstep(.38-e,.38+e,lit+fine*.07)+.20*smoothstep(.66-e,.66+e,lit+fine*.07)+.10*smoothstep(.88-e,.88+e,lit); c*=mix(mix(vec3(.80,.90,1.12),vec3(.72,.84,1.08),Day),vec3(1.),smoothstep(.7,1.02,tones))*tones;
  // strokes of the brush, only seen from close by
  float near=smoothstep(4.5,1.2,far), dab=smoothstep(.66,.72,vn(w.xz*vec2(34.,78.)+w.y*30.)), fleck=smoothstep(.80,.84,vn(w.xz*vec2(61.,120.)+19.)); c*=1.+near*(dab*.10-fleck*.13);
  c*=1.+fine*.10; float lake=smoothstep(.0300,.0275,alt); if(lake>0.){ vec3 r=reflect(normalize(w-Eye),vec3(0.,1.,0.)), water=mix(two(${C("#2f6273")},${C("#8fcbd8")}),heaven(normalize(vec3(r.x,abs(r.y),r.z))),.45); water=mix(water,two(${C("#8fb9c0")},${C("#ffffff")}),step(.74,vn(vec2(w.x*4.+Time*.12,w.z*52.)))*.45); c=mix(c,water,lake); c=mix(c,two(${C("#54808a")},${C("#f6ecd0")}),smoothstep(.0345,.0318,alt)*(1.-lake)*.8); }
  c=mist(dawn(c,.8),w); c=mix(c,Gnd,smoothstep(0.,.9,past(uv))*Map); o=vec4(flatc(under(c)),1.);
}`;

const LITE = `float on(float t, float row){ return step(.9,textureLod(Lit,vec2(t,row),0.).r); }`;
/** I: where a house stands and which way it faces. J: its size, its place on the trail, the trail's row, and a number of its own */
export const HOUSE_V = (head: string) => head + `
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 m; layout(location=3) in vec4 I; layout(location=4) in vec4 J; uniform sampler2D Lit; out vec3 w, nn, mm; flat out vec2 who;
${LITE}
void main(){ float c=cos(I.w), s=sin(I.w); vec3 q=p; q.y*=mix(.86,1.25,step(.5,fract(J.w*7.3))); q*=J.x; w=I.xyz+vec3(c*q.x-s*q.z,q.y,s*q.x+c*q.z); nn=vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z); mm=m; who=vec2(J.w,on(J.y,J.z)); gl_Position=VP*vec4(w,1.); }`;
export const HOUSE_F = (head: string) => head + BOOK + `
in vec3 w, nn, mm; flat in vec2 who; out vec4 o;
float pane(vec2 p, vec2 at, vec2 r){ vec2 d=abs(p-at)-r, f=max(fwidth(p),1e-4); vec2 k=1.-smoothstep(-f*.6,f*.6,d); return k.x*k.y; }
void main(){ vec3 s=normalize(vec3(Sun.x,max(Sun.y,.40),Sun.z)); float r=who.x, lit=dot(normalize(nn),s), t=.74+.26*smoothstep(.02,.10,lit)+.10*smoothstep(.6,.7,lit); float k=fract(r*5.7);
  vec3 wall=k<.34?${C("#fbf1dc")}:k<.58?${C("#f3d9b4")}:k<.80?${C("#eec5b5")}:${C("#d5e0dc")}, roof=fract(r*3.1)<.6?mix(Acc,${C("#b9553b")},.45):fract(r*3.1)<.82?${C("#8c5a4a")}:${C("#54707e")}; vec3 c=mm.z<.5?wall:mm.z<1.5?roof:roof*.7; c*=mix(vec3(.27,.36,.47),vec3(1.),Day)*t;
  if(mm.z<.5){ float w1=pane(mm.xy,vec2(.27,.42),vec2(.095,.115)), w2=pane(mm.xy,vec2(.73,.42),vec2(.095,.115)), door=pane(mm.xy,vec2(.5,.20),vec2(.075,.21)), up=pane(mm.xy,vec2(.5,.86),vec2(.065,.075)), win=max(max(w1,w2),up), bars=1.-.55*max(1.-smoothstep(.0,.018,abs(fract(mm.x*2.-.04)-.5)),0.);
    vec3 warm=${C("#ffd07a")}*mix(1.35,1.02,Day), dark_=mix(${C("#1a3040")},${C("#7d9aa3")},Day); c=mix(c,roof*mix(.32,.8,Day),door); c=mix(c,mix(dark_,warm*mix(1.,bars,.0),who.y),win); c=mix(c,c+${C("#ffb45c")}*.20*(1.-Day),who.y*(1.-win)*smoothstep(.75,.2,length(mm.xy-vec2(.5,.35)))); }
  c=mist(dawn(c,.6),w); o=vec4(flatc(under(c)),1.); }`;

/** I: where a tree stands and how tall it is. S: a number of its own */
export const BUSH_V = (head: string) => head + `
layout(location=0) in vec2 g; layout(location=1) in vec4 I; layout(location=2) in float S; uniform vec3 Up; out vec2 q; out vec3 w; flat out float r;
void main(){ vec3 to=normalize(Eye-I.xyz), side=normalize(cross(vec3(0.,1.,0.),to)), up=normalize(mix(vec3(0.,1.,0.),Up,smoothstep(.55,.95,abs(to.y)))); q=vec2(g.x*2.,g.y); r=S; w=I.xyz+side*g.x*I.w*.86+up*(g.y-.04)*I.w; gl_Position=VP*vec4(w,1.); }`;
export const BUSH_F = (head: string) => head + BOOK + `
in vec2 q; in vec3 w; flat in float r; out vec4 o;
void main(){ float fir=step(.52,r), f=max(fwidth(q.y),1e-3); vec2 p=vec2(q.x*.86*.5,q.y); // the crown is a ball, or three skirts one over another
  float ball=min(min(length(p-vec2(0.,.62))-.285,length(p-vec2(-.15,.47))-.19),length(p-vec2(.16,.49))-.18), y=p.y-.14, tier=y*3.6, k=fract(tier), wide=(.30-.075*floor(tier))*(1.-k*.62), cone=max(abs(p.x)-wide,max(-y,y-.835)), d=mix(ball,cone*.8,fir), trunk=max(abs(p.x)-.032,max(p.y-.45,-p.y)), a=1.-smoothstep(-f*.5,f*.5,min(d,trunk)); if(a<.05) discard;
  vec3 leaf=mix(two(${C("#255550")},${C("#6fa66b")}),two(${C("#1b4247")},${C("#4f8a6d")}),fir); leaf=mix(leaf,two(${C("#48664f")},${C("#c4b457")}),step(.90,fract(r*9.1))*(1.-fir)); leaf*=.88+.24*fract(r*17.);
  float side=mix(length(p-vec2(-.09,.72))-.24,p.x+.02+.05*sin(p.y*40.),fir); vec3 c=mix(leaf*vec3(.74,.82,.92),leaf*1.12,1.-smoothstep(-.012,.012,side)); c=mix(two(${C("#24343a")},${C("#7a5c48")}),c,smoothstep(f*.6,-f*.6,d)); c=mist(dawn(c,.7),w); o=vec4(flatc(under(c)),a); }`;

/** the shade under houses and trees: a patch that lies on the ground */
export const PATCH_V = (head: string) => head + `
layout(location=0) in vec2 g; layout(location=1) in vec4 I; out vec2 q; out float far; void main(){ q=vec2(g.x*2.,g.y*2.-1.); vec2 s=normalize(-Sun.xz+1e-4)*.34*I.w; vec3 w=vec3(I.x+q.x*I.w*.62+s.x,0.,I.z+q.y*I.w*.62+s.y); w.y=max(hgt(w.xz/W+.5),I.y-.3)+.004; far=length(w-Eye); gl_Position=VP*vec4(w,1.); gl_Position.z-=.0012*gl_Position.w; }`;
export const PATCH_F = (head: string) => head + BOOK + `
in vec2 q; in float far; out vec4 o; void main(){ float a=(1.-smoothstep(.55,1.,length(q)))*.30*smoothstep(15.,7.,far)*(1.-Veil)*(1.-Cloud)*(1.-Map*.4); o=vec4(mix(vec3(1.),vec3(.45,.60,.72),a),1.); }`;

/** light from a window at night, and smoke from a chimney. Puff: which of three puffs, or -1 for the light */
export const AIR_V = (head: string) => head + `
layout(location=0) in vec2 g; layout(location=3) in vec4 I; layout(location=4) in vec4 J; uniform sampler2D Lit; uniform vec3 Up; uniform float Puff; out vec2 q; out float a; out float far;
${LITE}
void main(){ q=vec2(g.x*2.,g.y*2.-1.); vec3 to=normalize(Eye-I.xyz), side=normalize(cross(vec3(0.,1.,0.),to)), at=I.xyz+vec3(0.,J.x*.45,0.); float s=J.x*1.9; a=on(J.y,J.z); far=length(at-Eye);
  if(Puff>=0.){ float life=fract(Time*.085+J.w*3.+Puff/3.); a*=step(.55,fract(J.w*11.))*smoothstep(0.,.15,life)*(1.-life); at=I.xyz+vec3(.12*life+.03*sin(Time*.5+J.w*20.+life*4.),J.x*1.35+life*J.x*2.4,.04*life); s=J.x*(.14+.40*life); } else { at+=to*J.x*.7; s=max(s,far*.010); }
  gl_Position=VP*vec4(at+side*q.x*s+Up*q.y*s,1.); if(a<=0.) gl_Position=vec4(2.,2.,2.,1.); }`;
export const AIR_F = (head: string) => head + BOOK + `
in vec2 q; in float a; in float far; uniform float Puff; out vec4 o; void main(){ float d=length(q), k=(1.-Veil)*(1.-Cloud)*(1.-Map*.8); if(Puff<0.){ float g=pow(max(0.,1.-d),2.2)*a*(1.-Day)*mix(.17,.62,smoothstep(1.2,7.,far))*k*smoothstep(26.,10.,far); o=vec4(pow(${C("#ffb85e")},vec3(1./2.2))*g,0.); } else { float s=pow(max(0.,1.-d*d),1.4)*a*mix(.26,.55,Day)*k*smoothstep(8.,4.,far); o=vec4(flatc(two(${C("#7fa0ab")},${C("#ffffff")}))*s,s); } }`;

/** the lane: pale and dotted where you haven't been, warm where you have */
export const LANE_F = (head: string) => head + `
in vec2 t; in float far, hw; out vec4 o; uniform sampler2D Lit; uniform float Row, Steps, Show, Ghost, Len, Dim, Dot, Veil;
void main(){ if(t.x>Show) discard; float px=1.3/max(hw,1.), e=abs(t.y), k=texture(Lit,vec2(t.x,Row)).r, w=step(.15,k)*mix(.3,1.,k), near=smoothstep(4.,9.,hw), wide=mix(.24,.36,w), lane=1.-smoothstep(wide,wide+px,e), rim=1.-smoothstep(wide+.13,wide+.13+px,e), dash=mix(smoothstep(.38,.30,abs(fract(t.x*Len*1.2)-.5)),1.,w);
  vec3 plain=mix(${C("#8fb0ad")},${C("#fff4d8")},Day), warm=mix(mix(Acc,${C("#ffd894")},.35),mix(Acc,${C("#ffd894")},.12),Day), edge=mix(${C("#12303a")},mix(${C("#5d8a66")},vec3(1.),w*.85),Day), c=mix(edge,mix(plain,warm,w),lane); float a=max(lane,rim*mix(.55,.85,w))*dash;
  float glow=pow(1.-clamp(e,0.,1.),2.)*w*(1.-Day)*.30; c=mix(c,Acc,glow*(1.-rim)); a=max(a,glow); a*=mix(.42,1.,Dim)*mix(1.,.20,step(Ghost,.9))*(1.-Cloud)*(1.-Veil*.85); o=vec4(flatc(c)*a,a); }`;

/** a small house as triangles: place, normal, and [across, up, 0 wall / 1 roof / 2 chimney]. Its walls reach into the ground, so that it stands on a slope too */
export function houseMesh(): Float32Array {
  const v: number[] = [], D = 0.62, H = 0.72, T = 1.28, O = 0.09, F = -0.9; type P = [number, number, number];
  const tri = (a: P, b: P, c: P, n: P, m: P[]) => [a, b, c].forEach((p, i) => v.push(...p, ...n, ...m[i])), quad = (a: P, b: P, c: P, d: P, n: P, m: P[]) => { tri(a, b, c, n, [m[0], m[1], m[2]]); tri(a, c, d, n, [m[0], m[2], m[3]]); };
  for (const s of [1, -1]) {
    quad([-0.5 * s, F, D * s], [0.5 * s, F, D * s], [0.5 * s, H, D * s], [-0.5 * s, H, D * s], [0, 0, s], [[0, F / T, 0], [1, F / T, 0], [1, H / T, 0], [0, H / T, 0]]); tri([-0.5 * s, H, D * s], [0.5 * s, H, D * s], [0, T, D * s], [0, 0, s], [[0, H / T, 0], [1, H / T, 0], [0.5, 1, 0]]); // the gable, with the door and three windows
    quad([0.5 * s, F, D * s], [0.5 * s, F, -D * s], [0.5 * s, H, -D * s], [0.5 * s, H, D * s], [s, 0, 0], [[0, F / T, 0], [1, F / T, 0], [1, H / T, 0], [0, H / T, 0]]);
    const k = Math.hypot(0.5, T - H), n: P = [((T - H) / k) * s, 0.5 / k, 0], x = (0.5 + O) * s, y = H - (O * (T - H)) / 0.5, z = (D + O) * s, up = 0.05; quad([x, y + up, z], [x, y + up, -z], [0, T + up, -z], [0, T + up, z], n, [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]); quad([x, y, z], [x, y + up, z], [0, T + up, z], [0, T, z], [0, 0, s], [[0, 0, 2], [0, 0, 2], [0, 0, 2], [0, 0, 2]]); quad([0, T, -z], [0, T + up, -z], [x, y + up, -z], [x, y, -z], [0, 0, -s], [[0, 0, 2], [0, 0, 2], [0, 0, 2], [0, 0, 2]]);
  }
  const c = 0.07, [cx, cz] = [0.24, -0.28], at = (x: number, y: number, z: number): P => [cx + x * c, y, cz + z * c], M: P[] = [[0, 0, 2], [0, 0, 2], [0, 0, 2], [0, 0, 2]];
  for (const [a, b, n] of [[[-1, 1], [1, 1], [0, 0, 1]], [[1, 1], [1, -1], [1, 0, 0]], [[1, -1], [-1, -1], [0, 0, -1]], [[-1, -1], [-1, 1], [-1, 0, 0]]] as [number[], number[], P][]) quad(at(a[0], 0.8, a[1]), at(b[0], 0.8, b[1]), at(b[0], 1.34, b[1]), at(a[0], 1.34, a[1]), n, M);
  quad(at(-1, 1.34, 1), at(1, 1.34, 1), at(1, 1.34, -1), at(-1, 1.34, -1), [0, 1, 0], M); return new Float32Array(v);
}

/** Where everything stands: 8 numbers for a house (place, turn, size, step, trail, seed), 5 for a tree (place, height, seed) */
export function settle(G: Ground, steps: (id: string) => number, row: (id: string) => number, size: number): { houses: Float32Array; trees: Float32Array } {
  let s = 4711; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, N = 220, R = size * 0.72, taken = new Uint8Array(N * N), cell = (x: number, z: number) => { const i = Math.floor((x / (2 * R) + 0.5) * N), j = Math.floor((z / (2 * R) + 0.5) * N); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
  const mark = (x: number, z: number, r: number) => { const q = (2 * R) / N; for (let a = -r; a <= r; a += q * 0.8) for (let b = -r; b <= r; b += q * 0.8) if (a * a + b * b <= r * r) { const c = cell(x + a, z + b); if (c >= 0) taken[c] = 1; } }, houses: number[] = [], trees: number[] = [], lanes: [number, number, number][] = [];
  const trails = Object.values(G.trails); trails.forEach((t, k) => { for (let i = 0; i <= 260; i++) { const p = t.point(i / 260); lanes.push([p[0], p[2], k * 10 + i / 260]); mark(p[0], p[2], 0.07); } });
  trails.forEach((t, k) => {
    const n = steps(t.id) || 9, big = Math.min(0.078, Math.max(0.036, (t.len / n) * 0.82)); let side = 1;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, p = t.point(u), a = t.point(Math.max(0, u - 0.004)), b = t.point(Math.min(1, u + 0.004)), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / l, nz = (b[0] - a[0]) / l, off = big * 1.05 + 0.035;
      // on the other side from the last one, unless another bend of the trail runs there
      const room = (q: number) => { const x = p[0] + nx * off * q, z = p[2] + nz * off * q; let m = 9; for (const [c, d, w] of lanes) if (Math.abs(w - k * 10 - u) > 0.012) m = Math.min(m, Math.hypot(c - x, d - z)); return m; }; let q = -side; if (room(q) < big * 0.95 && room(-q) > room(q)) q = -q; side = q;
      const x = p[0] + nx * off * q, z = p[2] + nz * off * q; houses.push(x, G.gy(x, z), z, Math.atan2(nx * q, -nz * q) + (rnd() - 0.5) * 0.35, big * (0.86 + rnd() * 0.28), u, row(t.id), rnd()); mark(x, z, big * 0.9);
    }
  });
  // trees in groves, between the shore and the bare rock, never on a lane or in front of a door
  const wave = (x: number, z: number) => Math.sin(x * 1.9 + Math.sin(z * 1.3) * 1.7) * Math.sin(z * 2.3 + Math.cos(x * 1.1) * 1.4) + 0.5 * Math.sin(x * 5.1 + z * 3.7);
  for (let i = 0; i < 26000 && trees.length < 3400 * 5; i++) { const x = (rnd() * 2 - 1) * R, z = (rnd() * 2 - 1) * R, y = G.gy(x, z), h = y / G.gy(...top(G)), keep = rnd(); if (h < 0.045 || h > 0.46 || wave(x, z) < 0.15 + keep * 0.6 || taken[Math.max(0, cell(x, z))]) continue; const e = 0.06; if (Math.hypot(G.gy(x + e, z) - G.gy(x - e, z), G.gy(x, z + e) - G.gy(x, z - e)) / (2 * e) > 1.15) continue; const fir = keep * 0.5 + h * 1.5 > 0.45; trees.push(x, y, z, 0.10 + rnd() * 0.09, fir ? 0.52 + rnd() * 0.48 : rnd() * 0.51); }
  return { houses: new Float32Array(houses), trees: new Float32Array(trees) };
}
const top = (G: Ground): [number, number] => { const p = G.at(...G.summit); return [p[0], p[2]]; };
