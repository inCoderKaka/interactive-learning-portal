// The Paper desk look: the survey map of the mountain, printed, folded, and pinned to a cork board. Seen from straight above,
// so the ground is flat here and the trails are pencil on paper.

export const DESK_V = (head: string) => head + `
layout(location=0) in vec2 g; out vec3 w; void main(){ w=vec3((g.x*2.-1.)*60.,0.,(g.y*2.-1.)*60.); gl_Position=VP*vec4(w,1.); }`;

/** how far the sheet reaches past the map on every side, and where its pins are, in the engine's units */
const HALF = 8.42, PIN = 8.17;
export const DESK_F = (head: string) => head + `
in vec3 w; out vec4 o; const float HALF=${HALF.toFixed(2)}, PIN=${PIN.toFixed(2)};
float soft(vec2 u){ float r=2.4/1024., s=hgt(u)*2.; for(int i=0;i<6;i++){ float a=float(i)*1.0472; s+=hgt(u+r*vec2(cos(a),sin(a))); s+=.5*hgt(u+2.1*r*vec2(cos(a+.52),sin(a+.52))); } return s/11.; }
float line(float d, float px, float wide){ return 1.-smoothstep(wide*Px*.5,wide*Px*.5+1.,d/max(px,1e-6)); }
float box(vec2 p, float r){ vec2 d=abs(p)-r; return length(max(d,0.))+min(max(d.x,d.y),0.); }
/* cork: crumbs of bark pressed together, two sizes of them, with darker glue between */
vec2 crumb(vec2 p){ vec2 i=floor(p), f=fract(p); float a=9., b=9., id=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 c=vec2(x,y), q=i+c; float d=length(c+vec2(h1(q),h1(q+17.3))-f); if(d<a){ b=a; a=d; id=h1(q+41.7); } else b=min(b,d); } return vec2(id,b-a); }
vec3 cork(vec2 p){ vec2 q=p+.05*vec2(fb(p*5.)-.5,fb(p*5.+9.)-.5), a=crumb(q*7.3), b=crumb(q*19.+5.); float far=smoothstep(.02,.10,fwidth(p.x)*3.); vec3 c=mix(vec3(.50,.300,.140),vec3(.66,.44,.235),a.x); c=mix(c,vec3(.27,.140,.058),step(.90,a.x)*.75*(1.-far)); c*=mix(.82,1.12,b.x)*mix(.80,1.,smoothstep(.0,.16,a.y+far)); c=mix(c,vec3(.17,.085,.035),step(.93,b.x)*.6*(1.-far)); return c*(.84+.32*fb(p*.9)); }
void main(){
  vec2 p=w.xz, uv=p/W+.5; float hi=max(Eye.y,1.), day=Day;
  // the light of a window by day, of a lamp by night
  vec2 at=(p-Eye.xz)/hi; float pool=exp(-dot(at-vec2(.10,-.05),at-vec2(.10,-.05))*9.5); vec3 lamp=mix(vec3(1.,.80,.55)*(.05+.44*pool),vec3(1.03,1.,.95)*(.98-.30*dot(at,vec2(.6,.8))),day);
  vec3 c=cork(p)*lamp; c=mix(c,Gnd,Map*.86);
  // a blank sheet under the map, turned a little, so the map doesn't float
  vec2 r=vec2(p.x*.9994-p.y*.0349,p.x*.0349+p.y*.9994)+vec2(.05,.10); vec3 sheetLight=mix(vec3(1.,.91,.77)*(.74+1.25*pool),vec3(1.02,1.,.97)*(1.-.10*dot(at,vec2(.6,.8))),day); float here=1.-Cloud*.92, gone=here*(1.-Map*.55);
  float s2=box(r-vec2(.10,.17),HALF); c*=1.-.42*(1.-smoothstep(-.10,.34,s2))*gone; float d2=box(r,HALF); c=mix(c,mix(Low,Gnd,.4)*sheetLight*.93,(1.-smoothstep(0.,fwidth(d2)*1.2,d2))*gone);
  float s1=box(p-vec2(.09,.15),HALF); c*=1.-.40*(1.-smoothstep(-.08,.26,s1))*gone;
  float d=box(p,HALF), on=1.-smoothstep(0.,fwidth(d)*1.2,d);
  if(on>0.){
    float e=1./420., h=soft(uv)/HS; vec2 g=vec2(hgt(uv+vec2(e,0.))-hgt(uv-vec2(e,0.)),hgt(uv+vec2(0.,e))-hgt(uv-vec2(0.,e)))/(2.*e*W); vec3 n=normalize(vec3(-g.x,1.,-g.y)); float lit=dot(n,normalize(vec3(-.55,.70,-.45)));
    vec3 paper=mix(Low,High,.72), m=mix(mix(Low,High,.30),High,smoothstep(.02,.85,h)); m*=mix(1.,mix(.70,1.12,smoothstep(.20,.95,lit)),mix(.8,.62,day));
    float inside=step(max(abs(uv.x-.5),abs(uv.y-.5)),.5), lake=smoothstep(.0300,.0270,h);
    // woodland as a printer would show it: a scatter of dots
    vec2 dg=uv*150., di=floor(dg), df=fract(dg)-.5-(vec2(h1(di),h1(di+7.))-.5)*.55; float wood=smoothstep(.040,.060,h)*smoothstep(.36,.30,h+.05*fb(p*.8))*smoothstep(.42,.56,fb(p*.75+4.)); m=mix(m,MLine,(1.-smoothstep(.13,.13+fwidth(dg.x)*1.2,length(df)))*wood*.75*smoothstep(.42,.12,fwidth(dg.x))+wood*.10);
    float k=h*34., fk=max(fwidth(k),1e-5), dl=abs(fract(k-.5)-.5), major=step(3.5,mod(floor(k+.5),4.)); m=mix(m,mix(MLine,Ink,major*.42),line(dl,fk,mix(.8,1.4,major))*smoothstep(.95,.4,fk*mix(1.,.45,major))*(1.-lake)*mix(.8,1.,major));
    m=mix(m,mix(Low,MLine,.55),lake*(.55+.45*line(abs(fract(uv.y*170.)-.5),fwidth(uv.y*170.),1.)));
    vec2 gq=uv*8., gf=max(fwidth(gq),1e-6), gd=abs(fract(gq-.5)-.5)/gf; m=mix(m,Ink,(1.-smoothstep(Px*.4,Px*.4+1.,min(gd.x,gd.y)))*.20);
    m=mix(paper,m,inside);
    // the neat line: a rule, and a black and white scale just outside it
    float edge=max(abs(p.x),abs(p.y))-W*.5, bar=step(0.,edge)*step(edge,.085), along=abs(p.x)>abs(p.y)?uv.y:uv.x; m=mix(m,mix(paper,Ink,step(.5,fract(along*16.))),bar*.8); m=mix(m,Ink,max(line(abs(edge),fwidth(edge),1.3),line(abs(edge-.085),fwidth(edge),1.))*.85);
    // paper: a little grain, and the folds it was kept in
    m*=1.+(fb(p*9.)-.5)*.07+(vn(p*46.)-.5)*.035; vec2 fx=vec2(min(min(abs(uv.x-.25),abs(uv.x-.5)),abs(uv.x-.75)),abs(uv.y-.5)), sx=vec2(sign(uv.x-(uv.x<.375?.25:uv.x<.625?.5:.75)),sign(uv.y-.5)); m*=1.+dot(sx*exp(-fx/.011),vec2(.10,.09))-.12*(exp(-fx.x/.0011)+exp(-fx.y/.0011));
    c=mix(c,mix(m*sheetLight,mix(Gnd,m,.55),Map),on*here);
  }
  // one pin in every corner
  vec2 q=abs(p)-PIN; vec2 b=(p-sign(p)*PIN); float ps=length(b-vec2(.10,.17)), pr=length(b), pf=fwidth(pr); c*=1.-.5*(1.-smoothstep(.06,.26,ps))*gone; vec3 head=Acc*(.55+.75*smoothstep(.2,-.12,dot(b,vec2(.6,.8))))*(.45+.55*sheetLight); head=mix(head,vec3(1.),.75*(1.-smoothstep(.0,.06,length(b+vec2(.055,.07))))*mix(.55,1.,day)); head*=1.-.35*smoothstep(.075,.085,pr)*smoothstep(.11,.095,pr); c=mix(c,head,(1.-smoothstep(.17-pf,.17+pf,pr))*gone);
  o=vec4(flatc(c),1.);
}`;
