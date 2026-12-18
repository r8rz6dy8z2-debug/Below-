import * as THREE from 'three';
const r=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
r.setPixelRatio(Math.min(devicePixelRatio,1.5));
r.setSize(innerWidth,innerHeight);
r.shadowMap.enabled=true;
document.body.prepend(r.domElement);
const sc=new THREE.Scene();
sc.background=new THREE.Color(0x070707);
sc.fog=new THREE.FogExp2(0x070707,0.06);
const cam=new THREE.PerspectiveCamera(40,innerWidth/innerHeight,0.1,100);
const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:0.95});
const solids=[];
const box=(w,h,d,x,y,z,c,solid)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;sc.add(m);if(solid)solids.push({a:x-w/2,b:x+w/2,c:y-h/2,d:y+h/2});return m};
box(80,1,6,20,-0.5,0,0x2a2a2a,true);
box(80,12,0.5,20,5,-3,0x1c1c1c);
for(let i=0;i<14;i++){const h=1+(i%4)*0.8;const s=(i%4)<2;box(1+(i%3)*0.4,h,0.8,4+i*3.1,h/2,s?0.5:-1.4,0x3a3a3a,s)}
for(let i=0;i<10;i++){box(0.5,9,0.5,2+i*5,4.5,-2.5,0x111111)}
const hero=new THREE.Mesh(new THREE.CapsuleGeometry(0.3,0.9,4,8),new THREE.MeshStandardMaterial({color:0x050505,roughness:1}));
hero.castShadow=true;sc.add(hero);
sc.add(new THREE.AmbientLight(0x888888,0.35));
const spot=new THREE.SpotLight(0xdddddd,400,30,0.55,1,2);
spot.castShadow=true;spot.shadow.mapSize.set(512,512);
sc.add(spot);sc.add(spot.target);
const cone=new THREE.Mesh(new THREE.ConeGeometry(3,8,24,1,true),new THREE.MeshBasicMaterial({color:0xffffff,opacity:0.05,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
sc.add(cone);
let dir=0,buf=0,coy=0;
const P=new Map();
addEventListener('pointerdown',e=>{const left=e.clientX<innerWidth/2;P.set(e.pointerId,{left,x0:e.clientX});if(!left)buf=0.12});
addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(p&&p.left){const dx=e.clientX-p.x0;dir=Math.abs(dx)<8?0:Math.max(-1,Math.min(1,dx/40))}});
const end=e=>{const p=P.get(e.pointerId);if(!p)return;P.delete(e.pointerId);if(p.left)dir=0;else if(vy>3)vy*=0.5};
addEventListener('pointerup',end);addEventListener('pointercancel',end);
addEventListener('resize',()=>{r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()});
const H=0.3,T=1.5;
let px=0,py=0.05,vx=0,vy=0,ground=false;
const hit=s=>px+H>s.a&&px-H<s.b&&py+T>s.c&&py<s.d-0.001;
function step(d){
 const tg=dir*2.6;
 vx+=(tg-vx)*Math.min(1,(tg!==0?12:16)*d);
 vy-=22*d;
 px+=vx*d;
 for(const s of solids)if(hit(s)){if(vx>0)px=s.a-H;else if(vx<0)px=s.b+H;vx=0}
 py+=vy*d;ground=false;
 for(const s of solids)if(hit(s)){if(vy<=0){py=s.d;ground=true}else py=s.c-T;vy=0}
 coy=ground?0.1:coy-d;buf-=d;
 if(buf>0&&coy>0){vy=9.5;buf=0;coy=0}
 if(py<-8){px=0;py=0.05;vx=0;vy=0}
}
const fps=document.getElementById('s');
const clk=new THREE.Clock();let n=0,t=0;
r.setAnimationLoop(()=>{
 const d=Math.min(clk.getDelta(),0.05);
 step(d);
 hero.position.set(px,py+0.75,0.5);
 spot.position.set(px-1,8,2);spot.target.position.set(px,0,0);
 cone.position.set(px-0.5,4,1);
 cam.position.x+=(px+vx*0.25-cam.position.x)*Math.min(1,3*d);
 cam.position.y=2.2;cam.position.z=12;
 cam.lookAt(cam.position.x,1.2,0);
 r.render(sc,cam);
 n++;t+=d;if(t>=1){fps.textContent=n+' fps';n=0;t=0}
});
