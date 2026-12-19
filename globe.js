"use strict";
(() => {
  const sky=document.querySelector("#sky");
  const orbit=document.querySelector("#orbit");
  const control=document.querySelector("#rotation");
  const toolbar=sky.querySelector(".orbit-control");
  const grid=document.querySelector("#grid");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const {crop,caseLink,translation,openingCase}=window.bpa;
  const tau=2*Math.PI;
  // Each tile is a different posted message, comment or caption.
  const rows=[
    ["E055","E074","N017","E002"],
    ["N066","N034","N062","E070","N046","E059"],
    [openingCase,"N047","N036","N060","N045","E019"],
    ["E009","N052","N014","N064","E014","N063"],
    ["E005","N068","E012","N073"]
  ];
  const latitudes=[-1.09,-.61,0,.61,1.09];
  const symbols={
    X:["#121318",'<path fill="white" d="M6 6h5.7L16 12l5.2-6h2L17 13.4 24 23h-5.6l-4.7-6.4L8.1 23H6l6.7-7.8Zm3 1.5 10 14h2l-10-14Z"/>'],
    WeChat:["#0ac665",'<path fill="white" d="M4 12a8.4 7 0 1 1 16.7-1.4c-5 0-9 3.3-9 7.5v.8l-2.2-.4L6 20l.8-3A7 7 0 0 1 4 12Z"/><path fill="white" d="M13 18c0-8 14-8 14 0q0 3.1-3 4.6l.7 2.4-3-1.4c-4.5 1.1-8.7-1.5-8.7-5.6Z"/><path stroke="#0ac665" stroke-width="2" d="M8.5 10h2m4 0h2m.8 7h1.5m3 0h1.5"/>'],
    YouTube:["#fa1434",'<path fill="white" d="M11 8.5v13L22 15Z"/>'],
    Facebook:["#2178fa",'<path fill="white" d="M13 30V18H9v-5h4v-2q0-9 10-7v4q-5-1-5 3v2h5l-1 5h-4v12Z"/>'],
    Instagram:["#db327c",'<g fill="none" stroke="white" stroke-width="2.2"><rect x="5.7" y="5.7" width="18.6" height="18.6" rx="5.3"/><circle cx="15" cy="15" r="4.6"/></g><circle fill="white" cx="21.1" cy="9.4" r="1.2"/>'],
    Douyin:["#161622",'<path fill="none" stroke="#39e3e6" stroke-width="3.5" d="M12 13a4.5 4.5 0 1 0 3 4V5q1 5 6 5"/><path fill="none" stroke="white" stroke-width="3.5" d="M13 15a4.5 4.5 0 1 0 3 4V6q1 5 6 5"/>'],
    Kuaishou:["#ff5717",'<g fill="none" stroke="white" stroke-width="2"><circle cx="10.5" cy="9" r="3.2"/><circle cx="19.5" cy="9" r="3.2"/><rect x="7" y="15" width="11" height="9" rx="2"/><path d="m18 18 5-2v7l-5-2Z"/></g>'],
    QQ:["#189af7",'<path fill="white" d="M8 13Q8 4 15 4q7 0 7 9c5 10 3 11 0 8q-7 8-14 0c-4 4-4 1 0-8Z"/><path stroke="#ef4258" stroke-width="3" d="M8 14q7 3 14 0"/><path stroke="#181827" stroke-width="2" d="M12 9h1m4 0h1"/>'],
    bilibili:["#f36d99",'<path fill="none" stroke="white" stroke-width="2.1" d="m10 5 5 5 5-5M7 10h16q2 0 2 2v10q0 2-2 2H7q-2 0-2-2V12q0-2 2-2ZM11 15v4m8-4v4"/>']
  };
  function appIcon(name) {
    const [fill,art]=symbols[name];
    return '<svg class="app-icon" viewBox="0 0 30 30" aria-hidden="true"><rect width="30" height="30" rx="8" fill="'+fill+'"/>'+art+'</svg>';
  }
  const cards=[];
  let radius=240, turn=0, tilt=0, running=!reduce.matches;
  let hover=null, reading=null, hoverTimer=0, drag=null, moved=false, visible=true;
  let raf=0, timer=0, animation=null, center=null, destination=null;
  const zh=()=>document.documentElement.lang==="zh";
  const selectLanguage = ()=>{
    const code=zh()?1:0;
    const label=zh()?(running?"暂停旋转":"继续旋转"):(running?"Pause rotation":"Resume rotation");
    control.title=label;
    control.setAttribute("aria-label",label);
    document.getElementById("motion-icon").setAttribute("d",running?"M8 5v14M16 5v14":"M6 4v16l13-8Z");
    for (const {el,id} of cards) {
      const item=window.catalog[id];
      el.querySelector("strong").textContent=item.title[code];
      el.querySelector(".meaning").textContent=translation(id)||"";
      const byline=el.querySelector(".byline")?.textContent;
      el.setAttribute("aria-label",[item.app[code],item.title[code],byline].filter(Boolean).join(" · "));
    }
  };
  for (let i=1;i<=11;i++) {
    const shape=document.createElementNS(grid.namespaceURI,"ellipse");
    const x=240*Math.sin(i*Math.PI/24);
    shape.setAttribute("rx",x);
    shape.setAttribute("ry","240");
    grid.append(shape);
    const line=document.createElementNS(grid.namespaceURI,"path");
    const y=(i-6)*38, dx=Math.sqrt(240*240-y*y);
    line.setAttribute("d","M "+(-dx)+" "+y+" q "+dx+" "+(dx*.26)+" "+dx*2+" 0");
    grid.append(line);
  }
  rows.forEach((row,j)=>row.forEach((id,k)=>{
    const el=document.createElement("a");
    el.className="tile";
    el.href=caseLink(id,true);
    el.dataset.id=id;
    el.draggable=false;
    const app=window.catalog[id].app[0];
    el.innerHTML='<span class="tile-head">'+appIcon(app)+'<strong></strong><svg class="launch"><use href="#diagonal"/></svg></span><span class="crop"><img alt="" width="512" height="1138" draggable="false" decoding="async"></span><span class="meaning"></span>';
    const img=el.querySelector("img");
    const pair=window.highlights[id].pair;
    if (id===openingCase || pair.endsWith("/T4")) {
      const title=el.querySelector("strong"), copy=document.createElement("span");
      const byline=document.createElement("small");
      byline.className="byline";
      byline.textContent=window.catalog[id].models[pair]+" · "+pair.split("/")[1];
      title.replaceWith(copy);
      copy.append(title,byline);
    }
    const lon=(k+(j%2 ? .5 : 0))*tau/row.length;
    const lat=latitudes[j];
    if (id===openingCase) { img.fetchPriority="high"; img.decoding="sync"; }
    else if (!j||Math.cos(lon)<0) img.fetchPriority="low";
    crop(img,id);
    orbit.append(el);
    cards.push({el,id,lon,lat,j});
  }));
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  // Project the sphere in JS so the face at the front is rasterized at its
  // actual CSS size. A scaled-up 3D texture made small text hard to read.
  let cardWidth;
  function fit() {
    // In WebKit the deferred script can run before the stylesheet has
    // positioned the right column. The unstyled block spans the whole page.
    if (getComputedStyle(sky).position==="static") return;
    const width=sky.clientWidth, height=sky.clientHeight;
    if (!width || !height) return;
    radius=Math.min(width*.348,height*.37);
    cardWidth=Math.round(Math.min(width*.68,Math.max(320,radius*1.65)));
    sky.style.setProperty("--radius",radius+"px");
    sky.style.setProperty("--card",cardWidth+"px");
    orbit.hidden=false;
    paint();
  }
  function paint() {
    const ct=Math.cos(tilt), st=Math.sin(tilt);
    const slant=-.098, c=Math.cos(slant), s=Math.sin(slant);
    let best=null, closest=-1;
    for (const obj of cards) {
      const {el,lon,lat,j}=obj;
      const a=lon+turn, ax=Math.sin(a)*Math.cos(lat);
      const ay=Math.sin(lat)*ct-st*Math.cos(lat)*Math.cos(a);
      const z=ct*Math.cos(a)*Math.cos(lat)+st*Math.sin(lat);
      const yAxis=s*ax+c*ay;
      const polar=j===0||j===4;
      const limit=polar ? .52 : .32;
      // Fade the distant faces where the sphere curves out of view.
      const edge=clamp((.702-Math.abs(yAxis))*12,0,1);
      if (z<=limit || !edge) {
        el.hidden=true;
        el.tabIndex=-1;
        el.classList.remove("front","raised");
        continue;
      }
      el.hidden=false;
      if (z>closest) { best=el; closest=z; }
      const focus=clamp((z-.91)/.09,0,1);
      const hot=hover===el && !drag;
      const x=radius*(c*ax-s*ay)*(1.18+.048*z);
      const y=radius*yAxis*(1.295+.068*z);
      const w=radius*(polar ? .68 : .74+z*.2)*(.76+.24*edge);
      const scale=(w/cardWidth*(1-focus)+focus)*(hot?1.045-.045*focus:1);
      const atRest=z>.99999;
      el.style.zIndex=String(Math.round(1000*z)+(hot?180:0));
      el.style.opacity=hot?1:clamp((z-limit)*5.4,0,1)*edge;
      const rx=-ay*50, ry=ax*60, rz=(1-focus)*(-8+ax*ay*9);
      el.style.transform=atRest ? "translate(-50%,-50%)" :
        "translate(-50%,-50%) translate("+x+"px,"+y+"px) perspective(960px) rotateZ("+rz+"deg) rotateX("+rx+"deg) rotateY("+ry+"deg) scale("+scale+")";
      el.tabIndex=-1;
      const raised=reading===el && !drag && !animation && focus<.67;
      el.classList.toggle("front",focus>.67 || raised);
      el.classList.toggle("raised",raised);
      if (raised) {
        // Allow for translated captions and taller screenshots on hover.
        const room=(sky.clientWidth-el.offsetWidth)/2;
        const half=el.offsetHeight/2, middle=el.offsetTop;
        const tx=clamp(x,40-room,room-12);
        const ty=clamp(y,half+14-middle,toolbar.offsetTop-14-half-middle);
        el.style.transform="translate(-50%,-50%) translate("+Math.round(tx)+"px,"+Math.round(ty)+"px)";
        el.style.zIndex="2000";
      }
    }
    if (best) {
      best.tabIndex=0;
      center=best;
    }
  }
  function peek(tile) {
    clearTimeout(hoverTimer);
    hover=tile;
    reading=null;
    paint();
    schedule();
    if (tile && !tile.classList.contains("front")) {
      hoverTimer=setTimeout(()=>{
        if (drag || animation || hover!==tile) return;
        reading=tile;
        paint();
        if (!reduce.matches) tile.animate([{scale:".93",opacity:.8},{scale:"1",opacity:1}],{duration:165,easing:"ease-out"});
      },160);
    }
  }
  const shortest=n=>n-tau*Math.round(n/tau);
  // Traverse nearby faces and visit every example once before looping.
  const route=[
    openingCase,"N066","N047","N052","N036","N062","N017","E070","N060",
    "N064","E012","N014","N068","E009","E005","N063","N073","E014",
    "N045","N046","E019","E059","E002","E055","E074","N034"
  ].map(id=>cards.find(card=>card.id===id));
  function advance(dir,ms) {
    const from=route.findIndex(card=>card.el===(destination||center));
    const next=route[(from+dir+route.length)%route.length];
    destination=next.el;
    glide(-next.lon,next.lat,ms);
  }
  const resting=()=>visible&&!document.hidden&&!hover&&!drag&&!orbit.contains(document.activeElement);
  function schedule() {
    clearTimeout(timer);
    if (!running || !resting() || animation) return;
    timer=setTimeout(()=>{
      if (!resting()) return;
      advance(1,900);
    },5300);
  }
  function glide(end,x,ms) {
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    const start=turn, y=tilt, offset=shortest(end-start), t0=performance.now();
    animation=()=>{
      const p=reduce.matches||!ms?1:clamp((performance.now()-t0)/ms,0,1);
      const f=p*p*(3-2*p);
      turn=start+offset*f;
      tilt=y+(x-y)*f;
      paint();
      if(p<1) raf=requestAnimationFrame(animation);
      else { turn=shortest(turn); animation=null; destination=null; schedule(); }
    };
    animation();
  }
  function snap(momentum=0) {
    const facing=({lat,lon})=>Math.cos(tilt)*Math.cos(lon+turn+momentum)*Math.cos(lat)+Math.sin(tilt)*Math.sin(lat);
    const near=cards.reduce((a,b)=>facing(a)>facing(b)?a:b);
    destination=near.el;
    glide(-near.lon,near.lat,320);
  }
  document.querySelector("#prev-card").onclick=()=>advance(-1,540);
  document.querySelector("#next-card").onclick=()=>advance(1,540);
  control.onclick=()=>{ running=!running; selectLanguage(); schedule(); };
  reduce.addEventListener("change",()=>{ running=!reduce.matches; selectLanguage(); schedule(); });
  sky.addEventListener("pointerdown",e=>{
    if (!e.isPrimary || e.button!==0 || e.target.closest(".orbit-control")) return;
    cancelAnimationFrame(raf);
    animation=null;
    destination=null;
    clearTimeout(timer);
    drag={x:e.clientX,y:e.clientY,start:turn,tilt,time:e.timeStamp,ptr:e.pointerId,v:0};
    moved=false;
  });
  sky.addEventListener("pointermove",e=>{
    if (!drag) {
      const tile=e.target.closest(".tile");
      if (tile!==hover && e.pointerType==="mouse") peek(tile);
      return;
    }
    if(e.pointerId!==drag.ptr)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if (!moved && Math.hypot(dx,dy)<5) return;
    if(!moved) {
      sky.setPointerCapture(e.pointerId);
      sky.classList.add("dragging");
      if (orbit.contains(document.activeElement)) document.activeElement.blur();
      moved=true;
      hover=null;
      reading=null;
    }
    const next=drag.start+dx/radius;
    drag.v=clamp((next-turn)/Math.max(8,e.timeStamp-drag.time),-.006,.006);
    drag.time=e.timeStamp;
    turn=next;
    tilt=clamp(drag.tilt-dy/radius,-1.23,1.23);
    paint();
  });
  function release(e) {
    if (!drag || drag.ptr!==e.pointerId) return;
    const speed=reduce.matches||e.timeStamp-drag.time>100?0:drag.v;
    drag=null;
    sky.classList.remove("dragging");
    if (moved || !e.target.closest(".tile")) snap(speed*108);
    else schedule();
  }
  window.addEventListener("pointerup",release);
  window.addEventListener("pointercancel",release);
  sky.addEventListener("click",e=>{ if(moved && e.detail && e.target.closest(".tile"))e.preventDefault(); },true);
  sky.addEventListener("pointerleave",()=>peek(null));
  orbit.addEventListener("focusin",schedule);
  orbit.addEventListener("focusout",schedule);
  orbit.addEventListener("keydown",e=>{
    if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;
    e.preventDefault();
    peek(null);
    advance(["ArrowRight","ArrowDown"].includes(e.key)?1:-1,0);
    center.focus({preventScroll:true});
  });
  new IntersectionObserver(([e])=>{visible=e.isIntersecting; schedule();}).observe(sky);
  document.addEventListener("visibilitychange",schedule);
  // Watch the column itself, including late CSS, fonts and window resizing.
  new ResizeObserver(fit).observe(sky);
  addEventListener("pageshow",fit);
  addEventListener("bpa-language",selectLanguage);
  selectLanguage();
  fit();
  schedule();
})();
