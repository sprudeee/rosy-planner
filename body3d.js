/* The spinning body. Plain WebGL2, no library.
   const b = Body3D(canvas, look); b.heat({chest:.8}); b.pick('chest'); b.turn(Math.PI); b.pulse(['chest'])
   Muscle ids match the order used in tools/make_body.py. */
window.Body3D=(cv,look,on={})=>{
const MUS=['','chest','abs','obliques','biceps','triceps','deltoids','trapezius','upper-back','lower-back','forearm','gluteal','quadriceps','hamstring','adductors','calves','tibialis','neck'];
const BACK=['triceps','trapezius','upper-back','lower-back','gluteal','hamstring','calves'];
const gl=cv.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'high-performance'});if(!gl||!window.MESH)return null;
const M=window.MESH,un=(s,T)=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new T(a.buffer)};
const pos=un(M.pos,Int16Array),uv=un(M.uv,Uint16Array),side=un(M.side,Int8Array),tri=un(M.tri,Uint16Array),nor=new Float32Array(M.n*3);
for(let i=0;i<tri.length;i+=3){const[a,b,c]=[tri[i]*3,tri[i+1]*3,tri[i+2]*3],ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const k of[a,b,c]){nor[k]+=x;nor[k+1]+=y;nor[k+2]+=z}}
for(let i=0;i<nor.length;i+=3){const l=Math.hypot(nor[i],nor[i+1],nor[i+2])||1;nor[i]/=l;nor[i+1]/=l;nor[i+2]/=l}
const VS=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 t;layout(location=3)in vec2 s;uniform vec4 cam;uniform vec2 view;out vec3 N,P;out vec4 T;out vec2 S;
void main(){float c=cos(cam.x),d=sin(cam.x);mat3 R=mat3(c,0,-d,0,1,0,d,0,c);float a=cos(cam.y),b=sin(cam.y);mat3 X=mat3(1,0,0,0,a,b,0,-b,a);vec3 q=p/32000.*32767.;q.y-=.5;q=X*R*q;N=X*R*n;P=q;T=t;S=s;float z=2.9-q.z;gl_Position=vec4(q.x*view.x,(q.y+cam.w)*view.y,(z-2.9)*.6*z*.5,z);}`;
const FS=`#version 300 es
precision highp float;in vec3 N,P;in vec4 T;in vec2 S;uniform sampler2D ids,rel;uniform float heat[18],flash[18];uniform float sel,hov,time,idpass;uniform float amb;uniform vec3 hair,skin,rest,groove,r0,r1,r2,r3,key,rim;out vec4 o;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
vec3 ramp(float x){x=clamp(x,0.,1.)*3.;return x<1.?mix(r0,r1,x):x<2.?mix(r1,r2,x-1.):mix(r2,r3,x-2.);}
void main(){vec2 u=S.x>0.?vec2(T.x*.5,T.y):vec2(T.z*.5+.5,T.w);vec4 a=texture(ids,u);int id=int(a.r*255.+.5);float body=1.-smoothstep(.45,.6,S.y);if(body<.5)id=0;
if(idpass>.5){o=vec4(float(id)/255.,0,0,1);return;}
vec4 w=texture(rel,u);float h=w.g*body;float an=a.b*3.14159;vec2 q=u*vec2(1448.);vec2 ax=vec2(cos(an),sin(an));float fib=id>0?ns(vec2(dot(q,ax)*.018,dot(q,vec2(-ax.y,ax.x))*.42)):.5;
vec2 ux=dFdx(u),uy=dFdy(u);if(abs(ux.x)+abs(uy.x)>.02){ux=vec2(0);uy=vec2(0);}float hx=texture(rel,u+ux).g*body,hy=texture(rel,u+uy).g*body;float m1=id>0&&id<18?.0010:0.;vec2 fd=vec2(-ax.y,ax.x);float fx=ns(vec2(dot(q+ux*1448.,ax)*.018,dot(q+ux*1448.,fd)*.42)),fy=ns(vec2(dot(q+uy*1448.,ax)*.018,dot(q+uy*1448.,fd)*.42));if(id==18){fib=ns(vec2(P.y*9.+P.x*3.,atan(P.x,P.z)*46.));}vec3 n=normalize(N),dx=dFdx(P),dy=dFdy(P);vec3 e1=cross(dy,n),e2=cross(n,dx);float det=dot(dx,e1);vec3 g=sign(det)*(((hx-h)*.0058+(fx-fib)*m1)*e1+((hy-h)*.0058+(fy-fib)*m1)*e2);n=id==18?n:normalize(abs(det)*n-g*1.25);
vec3 V=normalize(vec3(0,0,2.9)-P);if(dot(N,V)<0.)n=-n;float ht=id>0?heat[id]:0.,fl=id>0?flash[id]:0.;
vec3 hot=ramp(ht);float lit=smoothstep(0.,.05,ht);vec3 c=mix(skin,id>0?mix(rest,hot,lit):skin,id>0?1.:0.);float gv=smoothstep(0.,.5,textureLod(rel,u,2.5).g);c=id==18?hair*(.55+.75*fib):id>0?mix(groove,c,smoothstep(.05,.5,h)):mix(mix(skin,groove,.55),skin,1.-body)*mix(1.,.72,gv*body);if(id==18)id=0;
c*=.9+.2*fib;vec3 l1=normalize(vec3(-.55,.75,.75)),l2=normalize(vec3(.8,.15,.35));float d1=max(dot(n,l1),0.),d2=max(dot(n,l2),0.);vec3 hv=normalize(l1+V);float sp=pow(max(dot(n,hv),0.),38.)*.38+pow(max(dot(n,normalize(l2+V)),0.),20.)*.14;float fr=pow(1.-max(dot(n,V),0.),3.);
vec3 k=c*(amb+d1*.92*key+d2*.3*rim)+sp*mix(key,hot,lit*.4)*(.35+.65*h)+fr*rim*.62;k+=hot*lit*(.20+.22*ht)*(.55+.45*h);float me=float(id);k+=hot*fl*(.9*h+.2);
if(id>0&&abs(me-hov)<.5)k+=rim*.13*h;if(id>0&&abs(me-sel)<.5)k+=r2*(.16+.10*sin(time*3.))*(1.4-h);
k*=mix(.62,1.,smoothstep(-.52,-.2,P.y));o=vec4(pow(k,vec3(.94)),1);}`;
const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x};
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);const U=n=>gl.getUniformLocation(pr,n),loc={};for(const n of['cam','view','heat','flash','sel','hov','time','idpass','ids','rel','amb','hair','skin','rest','groove','r0','r1','r2','r3','key','rim'])loc[n]=U(n);
const buf=(d,i,n,t,norm)=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,norm,0,0)};
buf(pos,0,3,gl.SHORT,true);buf(nor,1,3,gl.FLOAT,false);buf(uv,2,4,gl.UNSIGNED_SHORT,true);buf(side,3,2,gl.BYTE,true);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,tri,gl.STATIC_DRAW);
gl.enable(gl.DEPTH_TEST);gl.uniform1i(loc.ids,0);gl.uniform1i(loc.rel,1);
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);gl.uniform1f(loc.amb,look.amb??.26);for(const k of['hair','skin','rest','groove','r0','r1','r2','r3','key','rim'])gl.uniform3fv(loc[k],hex(look[k]));
let ready=0;const im=new Image;im.onload=()=>{for(const[i,f]of[[0,gl.NEAREST],[1,gl.LINEAR_MIPMAP_LINEAR]]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,i?gl.LINEAR:f);if(i)gl.generateMipmap(gl.TEXTURE_2D);for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE)}ready=1;on.ready?.()};im.src=M.skin;
const fb=gl.createFramebuffer(),rb=gl.createTexture(),rd=gl.createRenderbuffer();let fw=0,fh=0;
const heat=new Float32Array(18),goal=new Float32Array(18),flash=new Float32Array(18),st={a:look.start??-.45,v:0,to:null,sel:0,hov:0,idle:0,drag:null,zoom:1};
const size=()=>{const q=Math.min(Math.max(devicePixelRatio||1,1.6),2.2),w=Math.round(cv.clientWidth*q),h=Math.round(cv.clientHeight*q);if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}return[w,h]};
const scene=(w,h,id)=>{const f=5.15*Math.min(1,w/h/.62);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform4f(loc.cam,st.a,.045,0,.0);gl.uniform2f(loc.view,f*h/w,f);gl.uniform1f(loc.idpass,id);gl.drawElements(gl.TRIANGLES,tri.length,gl.UNSIGNED_SHORT,0)};
const at=(x,y)=>{if(!ready)return 0;const w=Math.ceil(cv.width/3),h=Math.ceil(cv.height/3);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);if(w!=fw||h!=fh){fw=w;fh=h;gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,rb);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,rb,0);gl.bindRenderbuffer(gl.RENDERBUFFER,rd);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rd)}
scene(w,h,1);const r=cv.getBoundingClientRect(),px=new Uint8Array(4*25),X=Math.round((x-r.left)/r.width*w),Y=Math.round((1-(y-r.top)/r.height)*h);gl.readPixels(X-2,Y-2,5,5,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);const c={};for(let i=0;i<25;i++)if(px[i*4])c[px[i*4]]=(c[px[i*4]]||0)+1;return px[48]||+Object.keys(c).sort((a,b)=>c[b]-c[a])[0]||0};
let moved=0,hv=null;
cv.addEventListener('pointerdown',e=>{st.drag=e.clientX;moved=0;st.v=0;st.to=null;cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(st.drag!==null){const d=e.clientX-st.drag;st.drag=e.clientX;moved+=Math.abs(d);if(moved>4){st.a+=d*.0095;st.v=d*.0095}st.idle=0}else if(e.pointerType!='touch')hv=[e.clientX,e.clientY]});
cv.addEventListener('pointerup',e=>{st.drag=null;if(moved<=4){const m=at(e.clientX,e.clientY);on.pick?.(MUS[m]||'')}st.idle=0});cv.addEventListener('pointercancel',()=>st.drag=null);
cv.addEventListener('pointerleave',()=>{hv=null;if(st.hov){st.hov=0;on.hover?.('')}});
cv.addEventListener('keydown',e=>{const d={ArrowLeft:-.4,ArrowRight:.4}[e.key];if(d){e.preventDefault();st.to=(st.to??st.a)+d;st.idle=0}});
const face=m=>{const T=BACK.includes(m)?Math.PI:0,b=T+(m=='obliques'?.5:.28),k=Math.round((st.a-b)/(2*Math.PI));st.to=b+k*2*Math.PI;st.idle=0};
return{MUS,heat:h=>{goal.fill(0);for(const k in h){const i=MUS.indexOf(k);if(i>0)goal[i]=h[k]}},pick:(m,go)=>{st.sel=Math.max(0,MUS.indexOf(m));if(m&&go)face(m)},pulse:l=>{for(const m of l){const i=MUS.indexOf(m);if(i>0)flash[i]=1}},turn:a=>{const k=Math.round((st.a-a)/(2*Math.PI));st.to=a+k*2*Math.PI;st.idle=0},spin:()=>{st.to=st.a+2*Math.PI;st.idle=0},state:st,at,
frame:(t,dt,calm)=>{if(!ready||!cv.clientWidth)return;st.idle+=dt;if(st.drag===null){if(st.to!==null){const d=st.to-st.a;if(calm){st.a=st.to;st.to=null}else{st.a+=d*(1-.93**dt);if(Math.abs(d)<.002)st.to=null}}else{st.a+=st.v*dt;st.v*=.955**dt;if(!calm&&st.idle>150&&!st.hov)st.a+=.0042*dt*Math.min(1,(st.idle-150)/120)}}else st.v*=.8;
for(let i=0;i<18;i++){heat[i]+=(goal[i]-heat[i])*(calm?1:1-.95**dt);flash[i]*=calm?0:.965**dt}
if(hv&&st.drag===null){const m=at(...hv);if(m!=st.hov){st.hov=m;on.hover?.(MUS[m]||'');cv.style.cursor=m?'pointer':'grab'}hv=null}
const[w,h]=size();gl.uniform1fv(loc.heat,heat);gl.uniform1fv(loc.flash,flash);gl.uniform1f(loc.sel,st.sel);gl.uniform1f(loc.hov,st.hov);gl.uniform1f(loc.time,t/1000);scene(w,h,0)}}};
