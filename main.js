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
const box=(w,h,d,x,y,z,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;sc.add(m);return m};
box(80,1,6,20,-0.5,0,0x2a2a2a);
box(80,12,0.5,20,5,-3,0x1c1c1c);
for(let i=0;i<14;i++){box(0.8+(i%3)*0.4,1+(i%4)*0.8,0.8,4+i*3.1,(1+(i%4)*0.8)/2,-0.5+(i%3)*0.5,0x3a3a3a)}
for(let i=0;i<10;i++){box(0.5,9,0.5,2+i*5,4.5,-2.5,0x111111)}
const hero=new THREE.Mesh(new THREE.CapsuleGeometry(0.3,0.9,4,8),new THREE.MeshStandardMaterial({color:0x050505,roughness:1}));
hero.position.set(0,0.75,0.5);hero.castShadow=true;sc.add(hero);
sc.add(new THREE.AmbientLight(0x888888,0.35));
const spot=new THREE.SpotLight(0xdddddd,400,30,0.55,1,2);
spot.castShadow=true;spot.shadow.mapSize.set(512,512);
sc.add(spot);sc.add(spot.target);
const cone=new THREE.Mesh(new THREE.ConeGeometry(3,8,24,1,true),new THREE.MeshBasicMaterial({color:0xffffff,opacity:0.05,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
sc.add(cone);
let dir=0;
addEventListener('pointerdown',e=>{dir=e.clientX>innerWidth/2?1:-1});
addEventListener('pointerup',()=>dir=0);
addEventListener('pointercancel',()=>dir=0);
addEventListener('resize',()=>{r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()});
const fps=document.getElementById('s');
const clk=new THREE.Clock();let n=0,t=0;
r.setAnimationLoop(()=>{
 const d=Math.min(clk.getDelta(),0.1);
 hero.position.x+=dir*2.2*d;
 const x=hero.position.x;
 spot.position.set(x-1,8,2);spot.target.position.set(x,0,0);
 cone.position.set(x-0.5,4,1);
 cam.position.x+=(x-cam.position.x)*Math.min(1,3*d);
 cam.position.set(cam.position.x,2.2,12);cam.lookAt(cam.position.x,1.2,0);
 r.render(sc,cam);
 n++;t+=d;if(t>=1){fps.textContent=n+' fps';n=0;t=0}
});
