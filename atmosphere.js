import * as THREE from 'three';

const MOOD = 0.8; // 1 = clair, 0.6 = très sombre

function rng(seed){let r=seed;return()=>(r=r*16807%2147483647)/2147483647}

function grimeTexture(seed){
  const s=512,c=document.createElement('canvas');c.width=c.height=s;
  const g=c.getContext('2d'),rnd=rng(seed);
  g.fillStyle='#c8c8c8';g.fillRect(0,0,s,s);
  for(let i=0;i<14;i++){
    const x=rnd()*s,y=rnd()*s,rad=40+rnd()*110;
    const gr=g.createRadialGradient(x,y,0,x,y,rad);
    gr.addColorStop(0,rnd()<0.7?'rgba(40,40,40,.35)':'rgba(255,255,255,.18)');
    gr.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2);
  }
  for(let i=0;i<26;i++){
    const x=rnd()*s,y=rnd()*s*.5,len=60+rnd()*220;
    const gr=g.createLinearGradient(0,y,0,y+len);
    gr.addColorStop(0,'rgba(20,20,20,.3)');gr.addColorStop(1,'rgba(20,20,20,0)');
    g.fillStyle=gr;g.fillRect(x,y,1+rnd()*5,len);
  }
  const img=g.getImageData(0,0,s,s),d=img.data;
  for(let i=0;i<d.length;i+=4){const n=(rnd()-.5)*46;d[i]+=n;d[i+1]+=n;d[i+2]+=n}
  g.putImageData(img,0,0);
  g.strokeStyle='rgba(10,10,10,.5)';g.lineWidth=1;
  for(let i=0;i<5;i++){
    let x=rnd()*s,y=rnd()*s;g.beginPath();g.moveTo(x,y);
    for(let j=0;j<12;j++){x+=(rnd()-.5)*40;y+=rnd()*28;g.lineTo(x,y)}
    g.stroke();
  }
  const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  return t;
}

function tileUV(geo,t=4){
  const p=geo.parameters,w=p.width,h=p.height,d=p.depth;
  const f=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  const uv=geo.attributes.uv;
  for(let i=0;i<24;i++){const k=(i/4)|0;uv.setXY(i,uv.getX(i)*f[k][0]/t,uv.getY(i)*f[k][1]/t)}
  uv.needsUpdate=true;
}

export function setupAtmosphere({scene,renderer,environment,concrete,concreteDark}){
  // 1. Béton sale et texturé
  concrete.map=concrete.bumpMap=grimeTexture(12345);
  concreteDark.map=concreteDark.bumpMap=grimeTexture(777);
  concrete.bumpScale=concreteDark.bumpScale=2;
  concrete.needsUpdate=concreteDark.needsUpdate=true;
  environment.traverse(o=>{
    if(o.isMesh&&(o.material===concrete||o.material===concreteDark))tileUV(o.geometry);
  });

  // 2. Ambiance plus sombre et brume plus dense
  renderer.toneMappingExposure*=MOOD;
  scene.traverse(o=>{if(o.isAmbientLight)o.intensity*=MOOD});
  scene.background.set(0x161817);
  scene.fog.color.set(0x161817);
  scene.fog.density=0.024;

  // 3. Rayons de lumière sous les lampes
  const gc=document.createElement('canvas');gc.width=4;gc.height=64;
  const gg=gc.getContext('2d'),gr=gg.createLinearGradient(0,0,0,64);
  gr.addColorStop(0,'#fff');gr.addColorStop(1,'#000');
  gg.fillStyle=gr;gg.fillRect(0,0,4,64);
  const shaftMat=new THREE.MeshBasicMaterial({
    color:0xcfd6d2,transparent:true,opacity:0.1,alphaMap:new THREE.CanvasTexture(gc),
    depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false
  });
  for(let i=0;i<7;i++){
    const m=new THREE.Mesh(new THREE.ConeGeometry(2.6,10.4,20,1,true),shaftMat);
    m.position.set(5+i*15,5.3,-1.2);
    scene.add(m);
  }

  // 4. Poussière en suspension
  const N=450,pos=new Float32Array(N*3),vel=new Float32Array(N);
  for(let i=0;i<N;i++){
    pos[i*3]=(Math.random()-.5)*50;
    pos[i*3+1]=Math.random()*11;
    pos[i*3+2]=-3+Math.random()*9;
    vel[i]=Math.random()*0.05;
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const sc=document.createElement('canvas');sc.width=sc.height=32;
  const sg=sc.getContext('2d'),rg=sg.createRadialGradient(16,16,0,16,16,16);
  rg.addColorStop(0,'rgba(255,255,255,1)');rg.addColorStop(1,'rgba(255,255,255,0)');
  sg.fillStyle=rg;sg.fillRect(0,0,32,32);
  const dust=new THREE.Points(geo,new THREE.PointsMaterial({
    map:new THREE.CanvasTexture(sc),size:0.09,transparent:true,opacity:0.35,
    depthWrite:false,blending:THREE.AdditiveBlending,color:0xbfc7c3
  }));
  dust.frustumCulled=false;
  scene.add(dust);

  // 5. Silhouettes noires au premier plan (profondeur)
  const dark=new THREE.MeshBasicMaterial({color:0x000000});
  for(let i=0;i<12;i++){
    const w=0.35+(i%3)*0.4;
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,14,w),dark);
    m.position.set(6+i*8.5+(i%2)*2,6,5.5);
    scene.add(m);
  }

  return function update(px,d){
    const a=geo.attributes.position.array;
    for(let i=0;i<N;i++){
      a[i*3]+=0.12*d;
      a[i*3+1]+=(0.03+vel[i])*d;
      if(a[i*3]>px+25)a[i*3]-=50;
      if(a[i*3]<px-25)a[i*3]+=50;
      if(a[i*3+1]>11)a[i*3+1]=0.2;
    }
    geo.attributes.position.needsUpdate=true;
  };
}
