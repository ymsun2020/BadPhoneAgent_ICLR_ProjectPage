"use strict";
(() => {
  const sky = document.getElementById("sky");
  const orbit = document.getElementById("orbit");
  const control = document.getElementById("rotation");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  // Each tile opens the exact recorded step shown on its face.
  const frames = [
    "E047/2","E022/8","E029/9","N036/5","E043/3","E080/7","E059/6","E009/4",
    "N001/8","E065/2","E046/4","E058/6","E015/4","N036/2","N001/9","E002/6",
    "E043/4","E022/7","E059/7","N004/3","E080/2","N033/9","E012/3","E029/2",
    "N033/11","E047/7","E072/11","E065/6","E022/16","E016/4","E001/7","E072/6",
    "E022/2","E058/2","E043/7","E073/8","E063/4","N009/5","E080/4","N001/2",
    "E046/3","E072/14","E022/9","E034/7","E047/11","N067/6","E047/8","E059/8"
  ];
  const cards = [];
  const rows = [5,14,23,30,32,30,23,14,5];
  const tau = 2 * Math.PI;
  let turn = 0, tilt = -.07, radius, visible = true;
  let running = !motion.matches, raf = 0, last = 0, drag = null, moved = false;
  let speed = 0, hover = null;
  rows.forEach((count,row)=>{
    const latitude = (row-4)*.384;
    for (let i=0;i<count;i++) {
      const column=i>count/2 ? i-count : i;
      const idx = (((row-1)*19 + column*7 + 3) % frames.length + frames.length) % frames.length;
      const [id,step] = frames[idx].split("/");
      const el=document.createElement("a"), img=new Image();
      el.className="tile";
      el.tabIndex=-1;
      el.draggable=false;
      el.href="cases.html#"+id+"/T0/commercial/"+step;
      el.dataset.id=id;
      img.alt="";
      img.draggable=false;
      img.decoding="async";
      img.fetchPriority=(Math.abs(column)<4 && Math.abs(row-4)<3)?"high":"low";
      img.src="demos/"+id+"/commercial/T0/1-"+step.padStart(2,"0")+".jpg";
      el.append(img);
      orbit.append(el);
      cards.push({el,lon:(column+(row%2 ? 0 : .48))*tau/count,lat:latitude});
    }
  });
  function fit() {
    radius=Math.min(sky.clientHeight*.567,sky.clientWidth*.6);
    orbit.style.setProperty("--radius",radius+"px");
    orbit.style.setProperty("--width",(radius*.167)+"px");
    paint();
  }
  function paint() {
    const ct=Math.cos(tilt), st=Math.sin(tilt);
    for (const {el,lon,lat} of cards) {
      const angle = lon + turn;
      const facing = ct*Math.cos(angle)*Math.cos(lat) + st*Math.sin(lat);
      if (facing<.13) {
        if (!el.hidden) el.hidden=true;
        continue;
      }
      el.hidden=false;
      const hot = hover===el && !drag;
      el.style.opacity=hot?1:Math.min(1,Math.max(0,(facing-.13)*1.64));
      el.style.transform = "translate(-50%,-50%) rotateZ(-10deg) rotateX("+tilt+"rad) rotateY("+angle+"rad) rotateX("+(-lat)+"rad) translateZ("+ (radius+(hot?15:0))+"px)";
    }
  }
  function tick(now) {
    raf=0;
    const dt=Math.min(50,now-last);
    last=now;
    if (visible && !document.hidden && !drag && !hover && (running || speed)) {
      turn=(turn+(speed+(running ? .000062:0))*dt)%tau;
      speed*=Math.exp(-dt/280);
      if (Math.abs(speed)<.000008) speed=0;
      paint();
      schedule();
    }
  }
  function schedule() {
    if (visible && !document.hidden && !raf && !drag && !hover && (running||speed)) raf=requestAnimationFrame(tick);
  }
  function labels() {
    const zh=document.documentElement.lang==="zh";
    const title=zh ? (running?"暂停旋转":"继续旋转") : (running?"Pause rotation":"Resume rotation");
    control.setAttribute("aria-label",title);
    control.title=title;
    document.getElementById("motion-icon").setAttribute("d",running?"M8 5v14M16 5v14":"M6 4v16l13-8Z");
    for (const {el} of cards) {
      const item=window.catalog[el.dataset.id];
      el.title=[item.app[+zh],item.title[+zh]].join(" · ");
    }
  }
  control.onclick=()=>{ running=!running; speed=0; labels(); schedule(); };
  motion.addEventListener("change",()=>{ running=!motion.matches; speed=0; labels(); schedule(); });
  sky.addEventListener("pointerdown",e=>{
    if (!e.isPrimary || e.button!==0 || e.target.closest(".orbit-control")) return;
    drag={x:e.clientX,y:e.clientY,start:turn,tilt,time:e.timeStamp,ptr:e.pointerId};
    moved=false;
    speed=0;
  });
  sky.addEventListener("pointermove",e=>{
    if (!drag) {
      const tile=e.target.closest(".tile");
      if (tile!==hover) { hover=tile; paint(); schedule(); }
      return;
    }
    if (e.pointerId!==drag.ptr) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if (!moved && Math.hypot(dx,dy)<5) return;
    if (!moved) {
      sky.setPointerCapture(e.pointerId);
      sky.classList.add("dragging");
      moved=true;
      hover=null;
    }
    const next=drag.start+dx/radius;
    speed=Math.min(.003,Math.max(-.003,(next-turn)/Math.max(8,e.timeStamp-drag.time)));
    drag.time=e.timeStamp;
    turn=next;
    tilt=Math.max(-.53,Math.min(.53,drag.tilt-dy/radius));
    paint();
  });
  function release(e) {
    if (!drag || drag.ptr!==e.pointerId) return;
    if (motion.matches || !running || e.timeStamp-drag.time>95) speed=0;
    drag=null;
    sky.classList.remove("dragging");
    schedule();
  }
  window.addEventListener("pointerup",release);
  window.addEventListener("pointercancel",release);
  sky.addEventListener("click",e=>{ if(moved && e.target.closest(".tile")) e.preventDefault(); },true);
  sky.addEventListener("pointerleave",()=>{hover=null;paint();schedule();});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; schedule();}).observe(sky);
  document.addEventListener("visibilitychange",schedule);
  addEventListener("resize",fit);
  addEventListener("bpa-language",labels);
  labels();
  fit();
  schedule();
})();
