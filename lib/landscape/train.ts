// The Night train look: a printed travel poster. Black ridges with the snow cut out of them, one strong colour in the sky,
// and a railway for every trail. A lit train runs along the part that is walked.

/** Veil: how far the page is scrolled, when text lies over the picture. Disc: where the moon or the sun is */
const POSTER = `
uniform float Veil;
vec3 ember(){ return Acc; }
/* rings of colour around the moon and the sun, in even steps like a screen print */
float ring(float a){ float x=a*5.2, i=floor(x), f=fract(x), w=max(fwidth(x),1e-4); return exp(-(i+smoothstep(1.-w*1.5,1.,f))*.52); }
/* the same without the steps, for the air over the land */
float fade_(float a){ return exp(-(a*5.2-.5)*.52); }
vec3 heaven(vec3 d, float even){ float up=max(d.y-Hz,0.), night=1.-Day, m=mix(ring(length(d-Lun)),fade_(length(d-Lun)),even)*smoothstep(-.16,.04,Lun.y-Hz)*night, s=mix(ring(length(d-Sol)),fade_(length(d-Sol)),even)*smoothstep(-.16,.04,Sol.y-Hz)*mix(.35,1.,Day);
  vec3 base=mix(mix(Gnd*.55,Gnd*1.5,exp(-up*3.2)),mix(Gnd*.93,Gnd,exp(-up*3.)),Day); float g=clamp(max(m*.60,s*.72),0.,1.); return mix(base,mix(Acc*.80,Acc,Day),g*mix(.72,.62,Day)); }`;

export const TRAIN_SKY_F = (head: string) => head + POSTER + `
in vec2 q; out vec4 o; uniform vec3 R, U, F; uniform vec2 Tn; uniform float Off;
void main(){ vec3 d=normalize(F+R*(q.x-Off)*Tn.x+U*q.y*Tn.y), c=heaven(d,0.);
  if(Day<.98&&d.y>0.){ vec2 sp=vec2(atan(d.x,-d.z),asin(d.y))*95., id=floor(sp), f=fract(sp)-.5-(vec2(h1(id+3.),h1(id+9.))-.5)*.6; float r=h1(id); c+=Ink*step(.965,r)*smoothstep(.085,.045,length(f))*(.3+.7*h1(id+1.))*smoothstep(.05,.30,d.y)*(1.-Day)*.75; }
  float a=length(d-Lun), w=fwidth(a), b=length(d-Sol), wb=fwidth(b), rise=smoothstep(-.012,.016,d.y-Hz);
  c=mix(c,mix(Ink,Acc,.10),(1.-smoothstep(.074-w,.074+w,a))*rise*(1.-smoothstep(.2,.8,Day))); c=mix(c,Acc,(1.-smoothstep(.092-wb,.092+wb,b))*rise);
  c=mix(c,Gnd,max(Veil*.80,Map)); c=mix(c,mix(Gnd,Acc,.10),Cloud); vec3 t=flatc(c); t+=(h1(gl_FragCoord.xy)-.5)*.022; o=vec4(t,1.); }`;

export const TRAIN_LAND_F = (head: string) => head + POSTER + `
in vec3 w; in vec2 uv; out vec4 o;
vec2 slope(vec2 u, float e){ return vec2(hgt(u+vec2(e,0.))-hgt(u-vec2(e,0.)),hgt(u+vec2(0.,e))-hgt(u-vec2(0.,e)))/(2.*e*W); }
float cut(float x, float at){ float f=max(fwidth(x),.004); return smoothstep(at-f,at+f,x); }
void main(){
  vec3 v=w-Eye; float far=length(v), alt=w.y/HS, rad=length(w.xz); v/=far; vec3 air_=heaven(normalize(vec3(v.x,max(v.y,Hz+.015),v.z)),1.); air_=mix(mix(air_,Gnd*.3,.34),mix(air_,Ink,.13),Day);
  vec2 g=slope(uv,1./430.)*.55+slope(uv,1./150.)*.45; vec3 n=normalize(vec3(-g.x,1.,-g.y)), s=normalize(vec3(Sun.x,max(Sun.y,.42),Sun.z)); float lit=dot(n,s), grain=fb(w.xz*7.+w.y*3.)-.5;
  // black rock, with one lighter black where the light falls, and snow cut out in one piece
  vec3 black=mix(Gnd*.22,Ink*.34,Day), second=mix(mix(Gnd,Acc,.13)*1.15,mix(Ink,Gnd,.10),Day), snow=mix(mix(Gnd,Ink,.50),mix(Gnd,vec3(1.),.4),Day); vec3 c=mix(black,second,cut(lit+grain*.16,.60));
  // gouges of the knife along the slope, finer the closer you are, so that a black face still has a shape
  float q=alt*30.+(fb(w.xz*2.2)-.5)*1.1, fq=max(fwidth(q),1e-5), lod=max(0.,log2(.045/fq)), l0=exp2(floor(lod)), pick=fract(lod), wide=.015+.13*smoothstep(0.,.8,lit)*(.5+vn(w.xz*5.+3.)), g1=1.-smoothstep(wide,wide+fq*l0*1.3,abs(fract(q*l0)-.5)), g2=1.-smoothstep(wide,wide+fq*l0*2.6,abs(fract(q*l0*2.)-.5)), gouge=mix(g1,max(g1,g2),pick)*smoothstep(.30,.10,fq)*step(.032,alt);
  c=mix(c,mix(mix(Gnd,Acc,.17)*1.2,mix(Ink,Gnd,.13),Day),gouge*mix(.40,.62,Day)*(1.-.45*smoothstep(3.,12.,far)));
  float high=smoothstep(.16,.52,alt), white=cut(lit+grain*.22+high*.30-(1.-high)*.5,.86); c=mix(c,snow,white*mix(.92,1.,Day)*smoothstep(.10,.2,alt));
  // the snow's own shade, so that big white faces keep their shape
  c=mix(c,mix(snow,black,mix(.30,.22,Day)),white*(1.-cut(lit+grain*.10,.74))*.9);
  float lake=smoothstep(.0295,.0265,alt); if(lake>0.){ vec3 r=reflect(v,vec3(0.,1.,0.)); vec3 water=heaven(normalize(vec3(r.x,abs(r.y),r.z)),1.); water=mix(water,Ink,step(.72,vn(vec2(w.x*3.+7.,w.z*46.)))*.16); c=mix(c,water*mix(.9,1.,Day),lake); }
  // ridges step back into the colour of the sky behind them
  float d=max(0.,far-Clear*.6), f=1.-exp(-pow(d*mix(.040,.044,Day),2.3)); f=clamp(f+exp(-max(w.y,0.)*2.6)*(1.-exp(-pow(d*.09,2.)))*.22,0.,1.); c=mix(c,air_,mix(f,1.,smoothstep(19.,29.,rad))*(1.-Map*.94));
  c=mix(c,Gnd,smoothstep(.0,.9,past(uv))*Map); c=mix(c,Gnd,Veil*.80); c=mix(c,mix(Gnd,Acc,.10),Cloud); o=vec4(flatc(c)+(h1(gl_FragCoord.xy)-.5)*.022,1.);
}`;

/** Train: where its front is (0–1 along the trail), the way it is going and how fast, and how long the trail is */
export const TRAIN_ROAD_F = (head: string) => head + `
in vec2 t; in float far, hw; out vec4 o; uniform sampler2D Lit; uniform float Row, Steps, Show, Ghost, Len, Dim, Dot, Veil; uniform vec4 Train; const float CAR=.150, CARS=5.;
float bar(float x, float at, float wide, float px){ return 1.-smoothstep(wide,wide+px,abs(x-at)); }
void main(){ if(t.x>Show) discard; float px=1.3/max(hw,1.), e=abs(t.y), run=t.x*Train.w, k=texture(Lit,vec2(t.x,Row)).r, w=step(.15,k)*mix(.3,1.,k), fine=fwidth(run)*1.2;
  // two rails and their sleepers close by, one line from far away
  float near=smoothstep(9.,15.,hw), rails=mix(bar(e,0.,mix(.13,.22,w),px),bar(e,.26,.045,px),near), tie=near*(1.-smoothstep(.42,.42+px,e))*bar(fract(run*22.),.5,.10,fine*22.)*.45, dash=mix(mix(smoothstep(.36,.30,abs(fract(t.x*Len)-.5)),1.,near),1.,w);
  float line=max(rails,tie)*dash, under=1.-smoothstep(.36,.62,e); vec3 K=mix(Gnd*.3,Ink*.5,Day), off=mix(mix(Gnd,Ink,.62),mix(Ink,Gnd,.78),Day), c=mix(off,mix(Acc,vec3(1.),.10*(1.-Day)),w); float a=max(line*mix(.85,1.,w),under*.62); c=mix(K,c,line/max(a,1e-4));
  float glow=pow(1.-clamp(e,0.,1.),2.)*w*(1.-Day)*.34; c=mix(c,Acc,glow*(1.-line)); a=max(a,glow);
  if(Steps>0.){ float q=max(length(vec2(dFdx(t.x),dFdy(t.x))),1e-7), gap=1./(Steps*q), r=length(vec2((fract(t.x*Steps)-.5)*gap,e*hw)), on=smoothstep(Dot*3.,Dot*5.,gap)*w; c=mix(c,mix(Ink*mix(1.,.0,Day)+vec3(Day),K,smoothstep(Dot*.50,Dot*.66,r)),(1.-smoothstep(Dot-1.,Dot,r))*on); a=max(a,(1.-smoothstep(Dot-1.,Dot,r))*on); }
  // the train: five carriages with their windows lit, and a lamp in front
  if(Train.z>0.){ float s=(Train.x*Train.w-run)*Train.y, len=CAR*CARS, in_=step(0.,s)*step(s,len), u=fract(s/CAR), ends=min(u,1.-u)*CAR, tip=min(s,len-s), wide=.58-.22*smoothstep(.05,.0,tip), body=in_*smoothstep(.006-fine*.5,.006+fine*.5,ends)*(1.-smoothstep(wide,wide+px,e));
    vec3 warm=mix(vec3(1.,.74,.36),vec3(1.,.90,.70),Day), shell=mix(vec3(.012),vec3(.02),Day); float pane=bar(fract(u*4.),.5,.27,fine/CAR*4.)*step(.06,u)*step(u,.94)*(1.-smoothstep(.20,.20+px,e)), seen=smoothstep(.05,.022,fine/CAR*.9); pane=mix(.80*(1.-smoothstep(.20,.34,e)),pane,seen);
    float halo=exp(-max(max(-s,s-len),0.)*16.)*pow(1.-clamp(e,0.,1.),1.6)*mix(.75,.30,Day), beam=step(s,0.)*exp(s*2.6)*(1.-smoothstep(.10-s*.5,.5-s*.7,e))*Train.z*mix(.85,.35,Day);
    c=mix(c,warm,clamp(max(halo*(1.-body),beam),0.,1.)); a=max(a,max(halo,beam)); c=mix(c,mix(shell,warm*1.15,pane),body); a=max(a,body); }
  a*=mix(.40,1.,Dim)*mix(1.,.20,step(Ghost,.9))*(1.-Cloud)*(1.-Veil*.80); o=vec4(flatc(c)*a,a); }`;
