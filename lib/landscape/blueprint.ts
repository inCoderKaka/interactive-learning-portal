// The Blueprint look: the same mountain as a drawing. Lines of equal height, a survey grid, hatching on the side away from
// the light, and a trail inked in as it is walked. Past the edge of the map the ground lies flat, so the drawing thins out
// into squared paper and nothing ever ends.

/** the ground as this look draws it: heights as they are on the map, flat beyond it */
const FLAT = `
float hd(vec2 uv){ return hgt(uv)*(1.-past(uv)); }`;
export const DRAFT_V = (head: string) => head + FLAT + `
layout(location=0) in vec2 g; out vec3 w; out vec2 uv; invariant gl_Position; void main(){ uv=g; w=vec3((g.x-.5)*W, hd(g)-Sink*step(.0001,min(min(g.x,1.-g.x),min(g.y,1.-g.y))), (g.y-.5)*W); gl_Position=VP*vec4(w,1.); }`;

/** Plot: how far up the mountain the drawing has got. Cut: the point of the ground under the pointer, and how much of it to show */
export const DRAFT_F = (head: string) => head + FLAT + `
in vec3 w; in vec2 uv; out vec4 o; uniform float Plot; uniform vec4 Cut;
/* heights with the small roughness taken out, for lines that run smoothly */
float soft(vec2 u){ float r=2.6/1024., s=hd(u)*2.; for(int i=0;i<6;i++){ float a=float(i)*1.0472; s+=hd(u+r*vec2(cos(a),sin(a))); s+=.5*hd(u+2.1*r*vec2(cos(a+.52),sin(a+.52))); } return s/11.; }
float ink(float d, float px, float wide){ return 1.-smoothstep(wide*Px*.5,wide*Px*.5+1.,d/px); }
float grid(vec2 p, float wide){ vec2 f=fwidth(p), d=abs(fract(p-.5)-.5)/max(f,1e-6); vec2 l=(1.-smoothstep(vec2(wide*Px*.5),vec2(wide*Px*.5+1.),d))*smoothstep(.34,.10,f); return max(l.x,l.y); }
void main(){
  float out_=length(max(abs(uv-.5)-.5,0.)), on=1.-smoothstep(.0,.26,out_), e=1./420., sy=soft(uv), h=max(sy,0.)/HS, tall=smoothstep(.10,.62,h);
  vec2 g=vec2(hd(uv+vec2(e,0.))-hd(uv-vec2(e,0.)),hd(uv+vec2(0.,e))-hd(uv-vec2(0.,e)))/(2.*e*W); vec3 n=normalize(vec3(-g.x,1.,-g.y)), v=normalize(w-Eye), s=normalize(vec3(-.62,.62,.48));
  float lit=dot(n,s), face=abs(dot(n,v)), done=smoothstep(Plot+.012,Plot-.012,h*.94), front=(1.-smoothstep(.0,.035,abs(h*.94-Plot)))*step(.001,Plot)*(1.-step(.999,Plot));
  // a thin wash of colour, so that the shape reads before the lines do
  vec3 dim=mix(Gnd*.48,mix(Gnd,Ink,.15),Day), bright=mix(mix(High,Ink,.10),mix(High,vec3(1.),.35),Day); vec3 c=mix(Gnd,mix(dim,bright,smoothstep(.05,.92,lit)),on*done*mix(smoothstep(.02,.22,h)*mix(.72,1.,tall),.35,Map));
  float coarse=grid(uv*16.,1.), fine=grid(uv*64.,.8); c=mix(c,MLine,max(coarse*mix(.34,.42,on),fine*.20)*(1.-smoothstep(.30,1.25,out_)*.55));
  // hatching: closer to the eye the lines divide, so there are always about as many on the screen
  float q=(w.x-w.z)*.7+w.y*1.1, fq=max(fwidth(q),1e-6), lod=log2(fq*9.), l0=exp2(floor(lod)), mixl=fract(lod), shade=smoothstep(.50,.06,lit)*on*done*(1.-Map*.6)*mix(.45,1.,tall);
  float a1=ink(abs(fract(q/l0-.5)-.5)*l0,fq,.7), a2=ink(abs(fract(q/(l0*2.)-.5)-.5)*l0*2.,fq,.7); c=mix(c,MLine,mix(a1,a2,mixl)*shade*.85);
  float k=h*40., fk=max(fwidth(k),1e-5), dl=abs(fract(k-.5)-.5), major=step(3.5,mod(floor(k+.5),4.)), low=smoothstep(.35,.9,k), line=ink(dl,fk,mix(.9,1.5,major))*smoothstep(.95,.35,fk*mix(1.,.45,major))*low*on*done; c=mix(c,mix(MLine,Ink,major*.55),line*mix(.55,.95,major)*mix(.55,1.,tall));
  c=mix(c,Ink,smoothstep(.16,.02,face)*on*done*(1.-Map)*.8*smoothstep(1.5,6.,k));
  c=mix(c,Acc,front*on*smoothstep(.2,1.,k)*.9);
  // the height under the pointer, all the way round
  float cl=ink(abs(sy-Cut.y),max(fwidth(sy),1e-6),1.7)*smoothstep(3.4,.3,length(w.xz-Cut.xz))*Cut.w*on*(1.-Map)*smoothstep(.3,1.,k); c=mix(c,Ink,cl);
  o=vec4(flatc(mix(c,Gnd,Cloud)),1.);
}`;

/** the trail on the drawing: dashes where you haven't been, a solid line where you have, a ring for every finished page */
export const DRAFT_ROAD_F = (head: string, paper = "Gnd") => head.replace("precision highp float;", `precision highp float;\n#define PAPER ${paper}\n`) + `
in vec2 t; in float far, hw; out vec4 o; uniform sampler2D Lit; uniform float Row, Steps, Show, Ghost, Len, Dim, Dot, Plot;
void main(){ if(t.x>Show) discard; float px=1./max(hw,1.), e=abs(t.y), w=step(.2,texture(Lit,vec2(t.x,Row)).r)*mix(.55,1.,texture(Lit,vec2(t.x,Row)).r), dash=smoothstep(.36,.30,abs(fract(t.x*Len)-.5));
  float thin=1.-smoothstep(.10,.10+px,e), bold=1.-smoothstep(.22,.22+px,e), line=mix(thin*dash,bold,step(.1,w)), clear=(1.-smoothstep(.42,.62,e))*.82; vec3 c=mix(Ink,Acc,step(.1,w)*max(w,.7));
  float a=max(line,clear); c=mix(PAPER,c,line/max(a,1e-4)); a*=mix(1.,.55,step(Ghost,.9))*mix(.45,1.,Dim);
  if(Steps>0.){ float q=max(length(vec2(dFdx(t.x),dFdy(t.x))),1e-7), gap=1./(Steps*q), r=length(vec2((fract(t.x*Steps)-.5)*gap,e*hw)), on=smoothstep(Dot*2.6,Dot*4.,gap)*step(.9,w)*step(.9,Ghost), b=(1.-smoothstep(Dot-1.,Dot,r))*on; c=mix(c,mix(PAPER,Acc,smoothstep(Dot*.46,Dot*.62,r)),b); a=mix(a,mix(.45,1.,Dim),b); }
  a*=(1.-Cloud)*smoothstep(.55,1.,Plot)*step(.5,Ghost+.4*w); o=vec4(flatc(c)*a,a); }`;
