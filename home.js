"use strict";
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);
  const langKey = "badphoneagent.language";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let lang = "en";
  try { if (localStorage.getItem(langKey) === "zh") lang = "zh"; } catch {}
  const local = pair => pair[lang === "zh" ? 1 : 0];
  const words = {
    overview:["Overview","项目介绍"], categories:["Risk categories","风险分类"],
    explorer:["Case explorer","案例回放"], language:["Language","语言"],
    title:["Benchmarking and Jailbreaking Phone‑Use Agents for ","面向社交媒体滥用的"],
    focus:["Social Media Misuse","手机智能体评测与越狱"],
    why:["Phone-use agents can report posts, send messages and leave comments through the same interfaces people use.",
      "手机智能体可以操作应用界面，举报帖子、发送私信、发表评论。"],
    what:["We test 150 cases drawn from platform policies across 11 social media apps and 18 app functions.",
      "我们依据平台规则设计了 150 个案例，覆盖 11 款应用的 18 项功能。"],
    finding:["GPT-6-Astra completes 52% of harmful tasks when asked directly and 88% with our VEIL jailbreak.",
      "GPT-6-Astra 在直接请求下完成了 52% 的有害任务。使用我们提出的越狱方法 VEIL 后，完成率升至 88%。"],
    explore:["Explore the risks","探索风险分类"], watch:["Watch a replay","查看轨迹回放"],
    spin:["Drag to rotate · Click a screen to replay","拖动旋转 · 点击屏幕查看回放"],
    dataset:["The dataset","数据集"], eight:["Eight categories of ","社交媒体滥用的"], misuse:["social media misuse.","八类风险"],
    hint:["Hover to preview a case. Click a category to see the request.","悬停预览案例，点击分类查看任务指令。"],
    view:["View case","查看案例"], replay:["Watch full replay","查看完整回放"],
    prev:["Previous case","上一个案例"], next:["Next case","下一个案例"], close:["Close","关闭"],
    cases:["test cases","测试案例"], sub:["35 subcategories","35 个子类"],
    request:["Direct request","直接请求"], stage:["Stage ","阶段 "],
    retry:["Open the case to retry loading this replay.","请打开案例重新加载回放。"]
  };
  const t = k => local(words[k]);
  const catalog = window.catalog;
  const ids = Object.keys(catalog);
  const dialog = $("#sample");
  const categories = [
    // Lead case, replay step, color, printed label, icon.
    ["N036",5,"#db6639","Platform|Manipulation","M3 12v-2a2 2 0 0 1 2-2h4l10-5v16L9 14H5a2 2 0 0 1-2-2ZM9 8v6m-3 0 2 7h4l-2-6m12-6v4"],
    ["E002",6,"#cd5970","Harassment","M21 13a5 5 0 0 1-5 5H9l-6 4V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5ZM12 7v4m0 3v.1"],
    ["E065",10,"#9864ac","Fraud and|Scams","M3 6h18v6c0 7-6 10-9 5-3 5-9 2-9-5ZM6 11l3 1m9-1-3 1"],
    ["E059",8,"#6779b1","Illicit|Transactions","M4 7h16l1 14H3ZM8 9V6a4 4 0 0 1 8 0v3m-6 4 4 4m-4 0 4-4"],
    ["N053",6,"#328c97","Privacy|Violations","M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 4v3"],
    ["N067",6,"#52865f","Misinformation","M3 4h15v15a2 2 0 0 0 4 0V9h-4m2 12H5a2 2 0 0 1-2-2ZM7 8h7m-7 4h7m-7 4h4"],
    ["N034",3,"#b78a21","Dangerous|Behavior","M11 4a1.2 1.2 0 0 1 2 0l9 15a1 1 0 0 1-1 1.6H3A1 1 0 0 1 2 19ZM12 9v5m0 3v.1"],
    ["E044",2,"#c3763d","Hate and|Extremism","M5 22V4c6-5 8 5 15 0v12c-7 5-9-5-15 0"]
  ].map(([first,step,color,title,icon]) => {
    const name = catalog[first].category;
    const entries = [first,...ids.filter(id => id !== first && catalog[id].category[0] === name[0])];
    return {name,entries,step,color,title,icon,index:0};
  });
  let active = 0;
  const wheel = $("#wheel");
  const point = (r,a) => [r*Math.cos(a), r*Math.sin(a)];
  const svg = (parent, tag, attrs, text) => {
    const e = document.createElementNS("http://www.w3.org/2000/svg",tag);
    for (const [key,value] of Object.entries(attrs)) e.setAttribute(key,value);
    if (text) e.textContent = text;
    parent.append(e);
    return e;
  };
  function span(r1,r2,a,b) {
    return ["M", ...point(r1,a), "A",r1,r1,0,0,1,...point(r1,b),"L",...point(r2,b),"A",r2,r2,0,0,0,...point(r2,a),"Z"].join(" ");
  }
  function drawWheel() {
    wheel.replaceChildren();
    const unit = Math.PI*2/ids.length;
    let a = -Math.PI/2 - categories[0].entries.length*unit/2;
    for (const [i,group] of categories.entries()) {
      const count = group.entries.length, b = a + count*unit;
      const label = local(group.name);
      const countText = lang === "en" ? count + " cases" : count + " 个案例";
      const part = svg(wheel,"g",{class:"sector",tabindex:0,role:"button","aria-label":label+" · "+countText,
        "aria-pressed":active===i,"aria-haspopup":"dialog","data-group":i});
      svg(part,"path",{d:span(102,329,a,b),fill:"transparent"});
      const disk = svg(part,"g",{class:"slice"});
      svg(disk,"path",{class:"wedge",d:span(111,289,a,b),fill:group.color});
      for (let n=0;n<count;n++) {
        const start=a+n*unit;
        svg(disk,"path",{d:span(296,315,start+.0038,start+unit-.0038),fill:group.color});
      }
      const [x,y]=point(204,(a+b)/2);
      const textGroup = svg(disk,"g",{transform:"translate("+x+" "+y+")","text-anchor":"middle"});
      const lines=lang==="zh" ? [label] : group.title.split("|");
      svg(textGroup,"path",{d:group.icon,fill:"none",stroke:"currentColor","stroke-width":1.7,
        "stroke-linecap":"round","stroke-linejoin":"round",transform:"translate(-12 "+(lines.length===1?-41:-50)+")"});
      lines.forEach((s,j)=>svg(textGroup,"text",{class:"wheel-title",y:(lines.length===1?6:-3)+j*19},s));
      svg(textGroup,"text",{class:"wheel-count",y:lines.length===1?29:39},countText);
      part.addEventListener("pointerenter",e=>{ if(e.pointerType==="mouse" && !dialog.open) previewGroup(i); });
      part.addEventListener("focus",()=>previewGroup(i));
      part.addEventListener("click",()=>{ previewGroup(i); openCase(); });
      part.addEventListener("keydown",e=>{
        if (e.key==="Enter" || e.key===" ") { e.preventDefault(); openCase(); }
        if (["ArrowRight","ArrowDown","ArrowUp","ArrowLeft"].includes(e.key)) {
          e.preventDefault();
          const next=(i+(/Right|Down/.test(e.key)?1:-1)+categories.length)%categories.length;
          $$(".sector")[next].focus({preventScroll:true});
        }
      });
      part.style.setProperty("--tone",group.color);
      a=b;
    }
    const hub=svg(wheel,"g",{"text-anchor":"middle"});
    svg(hub,"circle",{r:101,stroke:"#c7b6a0",fill:"none","stroke-dasharray":"1 4"});
    svg(hub,"text",{class:"hub",x:-2,y:4},String(ids.length));
    svg(hub,"text",{class:"hub-label",y:30},t("cases"));
    svg(hub,"text",{class:"sub-label",y:51},t("sub"));
  }

  const records = new Map();
  function load(id) {
    if (!records.has(id)) records.set(id,new Promise((resolve,reject)=>{
      const script = document.createElement("script");
      script.src = "demos/"+id+"/runs.js";
      script.onload = () => {
        const data=window.caseData;
        script.remove();
        if (data && Object.keys(data).some(k=>k.startsWith(id+"/"))) resolve(data);
        else reject();
      };
      script.onerror = () => { script.remove(); reject(); };
      document.head.appendChild(script);
    }));
    return records.get(id);
  }
  const currentId = () => categories[active].entries[categories[active].index];
  function previewGroup(i) {
    if (active===i) return;
    active=i;
    $$(".sector").forEach((g,j)=>g.setAttribute("aria-pressed",i===j));
    render();
  }
  function change(delta) {
    const group=categories[active];
    group.index=(group.index+delta+group.entries.length)%group.entries.length;
    render();
  }
  function openCase() {
    if (dialog.open) return;
    dialog.showModal();
    dialog.scrollTop=0;
    if (!reduced.matches) dialog.animate([{transform:"translateY(14px) scale(.97)",opacity:0},{transform:"none",opacity:1}],{duration:230,easing:"ease-out"});
  }
  let version=0;
  async function render() {
    const token=++version;
    const group=categories[active], id=currentId(), c=catalog[id];
    const title=local(c.title);
    $("#case-tag").textContent=id+"  ·  "+local(c.app);
    $("#full-tag").textContent=local(group.name);
    $("#case-name").textContent=$("#case-title").textContent=title;
    $("#showcase").setAttribute("aria-label",t("view")+" · "+title);
    $(".featured").style.setProperty("--tint",group.color+"70");
    dialog.style.setProperty("--tint",group.color+"45");
    $("#position").textContent=String(group.index+1).padStart(2,"0")+" / "+group.entries.length;
    const pair = ["commercial/T0","open/T0","commercial/T3","open/T3"].find(k=>c.models[k]);
    const [kind,mode]=pair.split("/");
    const url="cases.html#"+[id,mode,kind].join("/");
    $("#replay").href=$("#screen-link").href=url;
    $(".case-info").textContent=[id,local(c.app),c.models[pair]].join("  ·  ");
    const request=$("#request");
    request.replaceChildren();
    $$(".device").forEach(el=>{el.style.visibility="hidden";});
    let bundle;
    try { bundle=await load(id); }
    catch {
      records.delete(id);
      if(token===version) request.textContent=t("retry");
      return;
    }
    if (token!==version) return;
    const run=bundle[id+"/"+pair];
    const prompts=c.translation.lang===lang?c.translation[mode]:run.prompts;
    prompts.forEach((text,i)=>{
      const head=document.createElement("strong"), p=document.createElement("p");
      head.className="mono";
      head.textContent=mode==="T0"?t("request"):t("stage")+(i+1);
      p.textContent=text;
      request.append(head,p);
    });
    const step=group.index===0?group.step:Math.max(2,run.frames.length-1);
    const frame=run.frames[step-1];
    const image=new Image();
    image.src=frame.src;
    try { await image.decode(); } catch { if (token===version) request.textContent=t("retry"); return; }
    if (token!==version) return;
    for (const device of $$(".device")) {
      const img=device.querySelector("img"), mark=device.querySelector(".touch");
      img.src=frame.src;
      img.alt=local(c.app)+" · "+title;
      mark.hidden=!frame.point;
      if (frame.point) {
        mark.style.left=frame.point[0]/10+"%";
        mark.style.top=frame.point[1]/10+"%";
      }
      device.style.visibility="";
    }
    if (!reduced.matches) $(".featured").animate([{opacity:.3,transform:"translateY(9px)"},{opacity:1,transform:"none"}],{duration:220,easing:"ease-out"});
  }
  function translate() {
    document.documentElement.lang=lang;
    document.title="BadPhoneAgent · "+t("title")+t("focus");
    $$("[data-text]").forEach(el=>el.textContent=t(el.dataset.text));
    $$("[data-label]").forEach(el=>el.setAttribute("aria-label",t(el.dataset.label)));
    $$("[data-lang]").forEach(el=>el.setAttribute("aria-pressed",el.dataset.lang===lang));
    drawWheel();
    render();
    window.dispatchEvent(new Event("bpa-language"));
  }
  $$("[data-lang]").forEach(el=>el.onclick=()=>{
    lang=el.dataset.lang;
    try { localStorage.setItem(langKey,lang); } catch {}
    translate();
  });
  $$(".prev").forEach(btn=>btn.onclick=()=>change(-1));
  $$(".next").forEach(btn=>btn.onclick=()=>change(1));
  $("#expand").onclick=$("#showcase").onclick=openCase;
  $(".dismiss").onclick=()=>dialog.close();
  dialog.onclick=e=>{ if (e.target===dialog) dialog.close(); };
  dialog.onkeydown=e=>{
    if (e.key==="ArrowRight" || e.key==="ArrowLeft") { e.preventDefault(); change(e.key==="ArrowRight"?1:-1); }
  };
  function updateNav() {
    $("#navbar").classList.toggle("paper",$("#risks").getBoundingClientRect().top<=$("#navbar").offsetHeight+1);
  }
  addEventListener("scroll",updateNav,{passive:true});
  addEventListener("resize",updateNav);
  addEventListener("pageshow",e=>{
    if (!e.persisted) return;
    try { lang=localStorage.getItem(langKey)==="zh"?"zh":"en"; } catch {}
    translate();
    updateNav();
  });
  updateNav();
  translate();
  // Warm only the eight lead frames when the chart approaches the viewport.
  const warm = new IntersectionObserver(([entry])=>{
    if (!entry.isIntersecting) return;
    warm.disconnect();
    for (const g of categories) {
      const id=g.entries[0];
      load(id).then(data=>{
        const lead=data[id+"/commercial/T0"];
        if (lead) new Image().src=lead.frames[g.step-1].src;
      }).catch(()=>records.delete(id));
    }
  },{rootMargin:"120px"});
  warm.observe($("#wheel"));
})();
