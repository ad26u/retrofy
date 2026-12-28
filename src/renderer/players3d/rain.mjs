// The window in the Tokyo room: a fogged pane at night with the city behind it. Drops gather, let go and run down, and clear
// the fog where they pass; your hand wipes it too, and it mists over again. The words are written in it with a finger.
export const RAIN = `
  uniform sampler2D city,sheet,wipe;uniform vec3 eye,right,up,fwd;uniform vec2 tanv;uniform vec4 pane;uniform float time,wet,said,flash;
  float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  vec3 ray(vec2 u){return fwd+right*(u.x*2.-1.)*tanv.x+up*(u.y*2.-1.)*tanv.y;}
  vec2 hitz(vec3 d,float z){float t=(z-eye.z)/d.z;return eye.xy+d.xy*t;}
  // drops that hold on, then run: xy how they bend the view, z how clear they leave the glass
  vec3 run(vec2 p,float sc,float seed){
    vec2 c=vec2(9.,2.2)*sc,g=p*c;float col=floor(g.x),r=h1(vec2(col,seed));g.y+=r*17.+time*(.10+.12*r)*sc;
    vec2 id=vec2(col,floor(g.y)),f=fract(g)-.5;float n=h1(id+seed);if(n>wet)return vec3(0.);
    float ph=fract(time*(.05+.09*n)+n*7.),y=.42-.84*(ph*ph*ph*.6+.4*ph+.03*sin(ph*37.));
    float path=(n-.5)*.55,x=path+.07*sin((id.y+f.y)*9.+n*20.)*(.4+n);
    vec2 d=(f-vec2(x,y))/c*vec2(1.,.80);float rad=(.0050+.0052*n)/sqrt(sc),q=length(d)/rad,drop=smoothstep(1.,.55,q);
    float above=smoothstep(y,y+.02,f.y),fade=smoothstep(.52,y,f.y),w=abs(f.x-x)/c.x,trail=smoothstep(rad*.85*sqrt(fade+.02),rad*.2,w)*above*fade;
    vec2 bead=vec2(w,(fract((f.y+n)*13.)-.5)/13./c.y);float bq=length(bead)/(rad*.42),b=smoothstep(1.,.4,bq)*above*fade;
    return vec3(-d/rad*drop*1.0-vec2(sign(f.x-x)*w,bead.y)/(rad*.42)*b*.6,max(max(drop,trail*.85),b));}
  vec3 still(vec2 p,float sc){vec2 g=p*sc,id=floor(g),f=fract(g)-.5;float n=h1(id),m=h1(id+7.1),life=fract(time*.03*(.4+n)+m);vec2 d=f-(vec2(n,m)-.5)*.6;
    float rad=.05+.17*n*n,q=length(d)/rad,k=smoothstep(1.,.6,q)*smoothstep(0.,.1,life)*smoothstep(1.,.75,life)*step(.35,m)*step(n,.35+wet*.65);return vec3(-d/rad*k*.8,k);}
  float fall(vec2 p,float sc,float sp){p.x+=p.y*.07;vec2 g=vec2(p.x*sc,p.y*2.2+time*sp);g.y+=h1(vec2(floor(g.x),3.))*9.;float n=h1(floor(g));vec2 f=fract(g);
    return step(n,.28*wet)*smoothstep(.10,.0,abs(f.x-.5))*smoothstep(0.,.5,f.y)*smoothstep(1.,.6,f.y);}
  vec3 outside(vec2 u,float lod){vec2 w=hitz(ray(u),-330.);vec2 q=vec2((w.x+320.)/640.,(w.y+74.)/320.);vec3 c=pow(textureLod(city,q,lod).rgb,vec3(.92))*1.12;return c;}
  vec3 rainy(vec2 u){
    vec2 p=vec2(u.x*1.7778,u.y);vec3 a=run(p,1.,1.),b=run(p+3.7,1.7,5.),c=still(p,26.),d=still(p+1.3,52.);
    vec2 w=hitz(ray(u),pane.w),sq=vec2((w.x-pane.x)/pane.z,1.-(pane.y-w.y)/(pane.z/2.4));float ink=0.,halo=0.;
    if(sq.x>-.15&&sq.x<1.15&&sq.y>-.3&&sq.y<1.3){ink=pow(texture2D(sheet,sq).a,.7)*said;for(int i=0;i<28;i++){float t=float(i)*2.399963,r=sqrt((float(i)+.5)/28.)*.075;vec2 z=sq+vec2(cos(t),sin(t)*2.4)*r,e=smoothstep(vec2(-.004),vec2(.03),z)*smoothstep(vec2(1.004),vec2(.97),z);halo+=textureLod(sheet,clamp(z,0.,1.),5.).a*e.x*e.y;}halo=smoothstep(.05,.58,sqrt(halo/28.))*said;}
    float rub=texture2D(wipe,u).r;c*=1.-halo*.8;d*=1.-halo*.8;
    float clear=max(max(max(a.z,b.z),max(c.z,d.z*.8)),max(ink,rub*.92));vec2 bend=a.xy+b.xy+c.xy+d.xy*.6;
    vec2 v=u+bend*vec2(.030,.053);
    vec3 fog=outside(u,5.6)*.80+outside(u,7.5)*.22+vec3(.030,.040,.075);fog=mix(fog,vec3(.58,.63,.78),halo*.85);   // breathed on, so the words stand out
    float st=fall(p*vec2(1.,1.),46.,5.2)*.10+fall(p+.37,80.,4.1)*.06;
    vec3 sharp=outside(v,1.2)+st*vec3(.7,.8,1.);sharp=mix(sharp,vec3(.02,.03,.09)+sharp*.16,ink*(1.-rub));
    vec3 col=mix(fog+st*.35,sharp,smoothstep(.0,.9,clear));
    float spec=max(0.,dot(normalize(vec3(bend+1e-4,.55)),normalize(vec3(-.45,.7,.55))));col+=pow(spec,24.)*max(a.z,max(b.z,c.z))*step(.05,length(bend))*vec3(.35,.40,.5);
    return col*(1.+flash*vec3(.9,1.1,1.6))+flash*vec3(.05,.07,.13);}
`;
// Where your hand has wiped: a small picture that mists over again.
export function createWipe(THREE) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d'); if (g) { g.fillStyle = '#000'; g.fillRect(0, 0, 320, 180); }
  const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; let last = null, left = 0, acc = 0;
  return { t,
    move(u, v) { const x = u * 320, y = (1 - v) * 180; if (last && g) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 13; g.lineCap = 'round'; g.filter = 'blur(2px)'; g.beginPath(); g.moveTo(...last); g.lineTo(x, y); g.stroke(); g.filter = 'none'; left = 14; t.needsUpdate = true; } last = [x, y]; },
    lift() { last = null; },
    step(dt) { if (left <= 0 || !g) return; left -= dt; if ((acc += dt) < .1) return; g.fillStyle = `rgba(0,0,0,${Math.min(1, acc * .32)})`; acc = 0; g.fillRect(0, 0, 320, 180); if (left <= 0) { g.fillStyle = '#000'; g.fillRect(0, 0, 320, 180); } t.needsUpdate = true; } };
}
