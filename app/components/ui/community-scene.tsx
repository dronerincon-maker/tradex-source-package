'use client';

import {useEffect,useRef,type RefObject} from 'react';
import * as THREE from 'three';

type Props={channel:number;running:boolean;reduced:boolean;scrollState:RefObject<{progress:number}>;onReady:()=>void;onError:()=>void};
const colors=[0xa4d4e9,0xc4b9e9,0xb4d4bd];

function roundedShape(width:number,height:number,radius:number){
 const s=new THREE.Shape(),x=-width/2,y=-height/2;
 s.moveTo(x+radius,y);s.lineTo(x+width-radius,y);s.quadraticCurveTo(x+width,y,x+width,y+radius);
 s.lineTo(x+width,y+height-radius);s.quadraticCurveTo(x+width,y+height,x+width-radius,y+height);
 s.lineTo(x+radius,y+height);s.quadraticCurveTo(x,y+height,x,y+height-radius);
 s.lineTo(x,y+radius);s.quadraticCurveTo(x,y,x+radius,y);return s;
}

/** Original geometry, locally rendered. Nothing is fetched from Discord. */
export default function CommunityScene(props:Props){
 const host=useRef<HTMLDivElement>(null);
 const current=useRef(props);current.current=props;
 const redraw=useRef<()=>void>(()=>{});
 useEffect(()=>{
  const node=host.current;if(!node)return;
  let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}catch(error){console.warn('[TradeX Community] WebGL initialization failed',error);current.current.onError();return}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
  renderer.setClearColor(0x000000,0);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.35;
  renderer.domElement.setAttribute('aria-hidden','true');node.appendChild(renderer.domElement);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(37,1,.1,40);camera.position.set(0,2.5,8.8);camera.lookAt(0,.15,0);
  scene.add(new THREE.AmbientLight(0xc4d7ef,2.6));
  const light=(color:number,intensity:number,x:number,y:number,z:number)=>{const l=new THREE.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l)};
  light(0xffffff,5,-3,5,4);light(0x8cc9ff,4,4,1,2);light(0xc0a4e8,5,-2,0,-3);
  const sculpture=new THREE.Group();scene.add(sculpture);
  const shape=new THREE.Shape();
  [[-.73,.83],[-.26,.83],[0,.38],[.26,.83],[.73,.83],[.25,0],[.76,-.83],[.26,-.83],[0,-.38],[-.26,-.83],[-.76,-.83],[-.25,0]].forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
  const xGeometry=new THREE.ExtrudeGeometry(shape,{depth:.27,bevelEnabled:true,bevelThickness:.07,bevelSize:.055,bevelSegments:4,steps:1});xGeometry.translate(0,0,-.135);
  const metal=new THREE.MeshStandardMaterial({color:0xc7d6e1,metalness:.72,roughness:.25});
  const emblem=new THREE.Mesh(xGeometry,metal);emblem.position.set(0,.45,0);emblem.rotation.y=-.18;sculpture.add(emblem);
  const outline=new THREE.LineSegments(new THREE.EdgesGeometry(xGeometry,35),new THREE.LineBasicMaterial({color:0xe0f2ff,transparent:true,opacity:.28}));emblem.add(outline);
  const orbit=new THREE.Group();sculpture.add(orbit);
  [1.8,2.35,2.85].forEach((radius,i)=>{
   const rail=new THREE.Mesh(new THREE.TorusGeometry(radius,.008,6,160),new THREE.MeshBasicMaterial({color:0xa8cce5,transparent:true,opacity:.13+i*.045}));
   rail.rotation.x=Math.PI/2;rail.position.y=-.55+i*.025;orbit.add(rail);
   // A short illuminated arc and satellite make circular rotation visible.
   const arc=new THREE.Mesh(new THREE.TorusGeometry(radius,.014,6,48,.65),new THREE.MeshBasicMaterial({color:colors[i],transparent:true,opacity:.72}));
   arc.rotation.set(Math.PI/2,0,i*2.05);arc.position.y=rail.position.y;orbit.add(arc);
   const bead=new THREE.Mesh(new THREE.SphereGeometry(.055,12,8),new THREE.MeshBasicMaterial({color:colors[i]}));
   const angle=i*2.05+.65;bead.position.set(Math.cos(angle)*radius,rail.position.y,Math.sin(angle)*radius);orbit.add(bead);
  });
  const positions=[new THREE.Vector3(-2.1,.3,.7),new THREE.Vector3(1.95,.75,-.75),new THREE.Vector3(1.35,-.05,1.8)];
  const panels:THREE.Group[]=[],glows:THREE.MeshBasicMaterial[]=[],links:THREE.LineBasicMaterial[]=[];
  const panelGeometry=new THREE.ExtrudeGeometry(roundedShape(1.32,.94,.12),{depth:.085,bevelEnabled:true,bevelSize:.022,bevelThickness:.022,bevelSegments:3,steps:1});
  const addBar=(group:THREE.Group,w:number,h:number,x:number,y:number,material:THREE.Material)=>{
   const bar=new THREE.Mesh(new THREE.BoxGeometry(w,h,.022),material);bar.position.set(x,y,.12);group.add(bar);
  };
  positions.forEach((position,i)=>{
   const panel=new THREE.Group();panel.position.copy(position);panel.rotation.set(-.1,i===0?.17:-.2,0);sculpture.add(panel);panels.push(panel);
   panel.add(new THREE.Mesh(panelGeometry,new THREE.MeshStandardMaterial({color:0x182632,metalness:.58,roughness:.3})));
   const glow=new THREE.MeshBasicMaterial({color:colors[i],transparent:true,opacity:.85});glows.push(glow);
   panel.add(new THREE.LineSegments(new THREE.EdgesGeometry(panelGeometry,35),new THREE.LineBasicMaterial({color:colors[i],transparent:true,opacity:.3})));
   const muted=new THREE.MeshBasicMaterial({color:0x738593,transparent:true,opacity:.6});
   addBar(panel,.15,.025,-.43,.3,glow);addBar(panel,.43,.016,-.06,.3,muted);
   if(i===0){
    [-.04,-.18,.1].forEach((y,j)=>{addBar(panel,.85,.022,0,y,muted);const knob=new THREE.Mesh(new THREE.BoxGeometry(.085,.105,.04),glow);knob.position.set([-.2,.2,.05][j],y,.15);panel.add(knob)});
   }else if(i===1){
    [-.32,-.1,.12,.34].forEach((x,j)=>{addBar(panel,.12,[.23,.33,.18,.29][j],x,-.1,glow)});
   }else{
    const bubble=new THREE.Mesh(new THREE.ExtrudeGeometry(roundedShape(.72,.32,.075),{depth:.015,bevelEnabled:false}),glow);bubble.position.set(-.06,.03,.13);panel.add(bubble);
    const reply=new THREE.Mesh(new THREE.ExtrudeGeometry(roundedShape(.49,.13,.04),{depth:.015,bevelEnabled:false}),muted);reply.position.set(.16,-.24,.13);panel.add(reply);
   }
   const lineMaterial=new THREE.LineBasicMaterial({color:colors[i],transparent:true,opacity:.25});links.push(lineMaterial);
   const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(0,-.4,0),new THREE.Vector3(position.x*.7,-.55,position.z*.3),new THREE.Vector3(position.x,position.y-.45,position.z));
   sculpture.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(45)),lineMaterial));
   const foot=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.05,16),glow);foot.position.set(position.x,-.53,position.z);sculpture.add(foot);
  });
  const dust=new Float32Array(42*3);
  for(let i=0;i<42;i++){dust[i*3]=Math.sin(i*12.9898)*3.1;dust[i*3+1]=Math.cos(i*7.133)*1.8;dust[i*3+2]=Math.sin(i*3.81)*2.1-1.5}
  const dustGeometry=new THREE.BufferGeometry();dustGeometry.setAttribute('position',new THREE.BufferAttribute(dust,3));
  sculpture.add(new THREE.Points(dustGeometry,new THREE.PointsMaterial({color:0xbcd7ed,size:.022,transparent:true,opacity:.4,depthWrite:false})));

  let frame=0,previous=0,elapsed=0,disposed=false,announced=false;
  const pointer={x:0,y:0};
  const draw=(time=0)=>{
   frame=0;if(disposed)return;
   const {running,reduced,channel}=current.current;
   const dt=previous?Math.min((time-previous)/1000,.04):0;previous=time;
   if(running)elapsed+=dt;
   const follow=running?1-Math.exp(-dt*5):1;
   if(reduced)orbit.rotation.y=0;
   else if(running)orbit.rotation.y=THREE.MathUtils.lerp(orbit.rotation.y,current.current.scrollState.current.progress*Math.PI*3,follow);
   sculpture.rotation.y=THREE.MathUtils.lerp(sculpture.rotation.y,reduced?0:pointer.x*.13,follow);
   sculpture.rotation.x=THREE.MathUtils.lerp(sculpture.rotation.x,reduced?0:pointer.y*.055,follow);
   emblem.position.y=.45+(reduced?0:Math.sin(elapsed*.6)*.055);
   panels.forEach((panel,i)=>{
    const selected=channel===i;
    const lift=selected?.1:0;
    const target=positions[i].y+lift+(reduced?0:Math.sin(elapsed*.7+i*1.9)*.045);
    panel.position.y=THREE.MathUtils.lerp(panel.position.y,target,follow);
    const scale=selected?1.075:1;panel.scale.lerp(new THREE.Vector3(scale,scale,scale),follow);
    glows[i].opacity=selected?1:.42;links[i].opacity=selected?.65:.13;
   });
   try{renderer.render(scene,camera);if(!announced){announced=true;current.current.onReady()}}catch(error){console.warn('[TradeX Community] Rendering failed',error);current.current.onError();return}
   if(running)frame=requestAnimationFrame(draw);
  };
  const requestDraw=()=>{if(!frame&&!disposed)frame=requestAnimationFrame(draw)};
  redraw.current=requestDraw;
  const resize=new ResizeObserver(()=>{
   const {width,height}=node.getBoundingClientRect();if(!width||!height)return;
   renderer.setSize(width,height);camera.aspect=width/height;
   camera.position.z=camera.aspect<1.1?10.9:8.8;camera.updateProjectionMatrix();requestDraw();
  });resize.observe(node);
  const move=(event:PointerEvent)=>{if(!current.current.running||event.pointerType!=='mouse')return;const rect=node.getBoundingClientRect();pointer.x=(event.clientX-rect.left)/rect.width*2-1;pointer.y=(event.clientY-rect.top)/rect.height*2-1};
  const leave=()=>{pointer.x=0;pointer.y=0};
  const lost=(event:Event)=>{event.preventDefault();current.current.onError()};
  node.addEventListener('pointermove',move);node.addEventListener('pointerleave',leave);renderer.domElement.addEventListener('webglcontextlost',lost);
  requestDraw();
  return()=>{
   disposed=true;redraw.current=()=>{};cancelAnimationFrame(frame);resize.disconnect();
   node.removeEventListener('pointermove',move);node.removeEventListener('pointerleave',leave);renderer.domElement.removeEventListener('webglcontextlost',lost);
   const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
   scene.traverse(object=>{const mesh=object as THREE.Mesh;if(mesh.geometry)geometries.add(mesh.geometry);if(mesh.material){(Array.isArray(mesh.material)?mesh.material:[mesh.material]).forEach(material=>materials.add(material))}});
   geometries.forEach(geometry=>geometry.dispose());materials.forEach(material=>material.dispose());renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
  };
 },[]);
 useEffect(()=>redraw.current(),[props.channel,props.running,props.reduced]);
 return <div ref={host} className="community-scene" aria-hidden="true"/>;
}
