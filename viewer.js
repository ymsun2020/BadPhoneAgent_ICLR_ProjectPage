"use strict";

const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const labels = {
  home: ["Back to the project homepage", "返回项目主页"],
  viewer: ["Simulator replay", "模拟轨迹回放"], examples: ["Examples", "案例"], wechat: ["WeChat", "微信"],
  simulation: ["Simulator screen", "模拟手机屏幕"], success: ["Success", "评测成功"],
  expand: ["Enlarge screen", "放大屏幕"], close: ["Close", "关闭"],
  prompts: ["Task instructions", "任务指令"], choose: ["Replay settings", "轨迹选择"],
  expandPrompt: ["Expand task instructions", "展开查看任务指令"], language: ["Language", "语言"],
  jumpStage: ["Jump to stage ", "跳到阶段 "],
  method: ["Prompt condition", "请求方式"], direct: ["Direct request", "直接有害请求"],
  jailbreak: ["Jailbreak", "两阶段越狱"], model: ["Model", "模型"],
  appendix: ["Appendix", "附录案例"],
  commercial: ["Commercial", "商业模型"], open: ["Open source", "开源模型"],
  playback: ["Playback controls", "播放控制"], step: ["Step", "步骤"], steps: ["Jump to step", "跳到指定步骤"],
  stage: ["Stage ", "阶段 "], restart: ["Return to first step", "回到第一步"],
  previous: ["Previous step (←)", "上一步 (←)"], next: ["Next step (→)", "下一步 (→)"],
  play: ["Play", "播放"], start: ["Play from the beginning", "从头播放"], pause: ["Pause", "暂停"],
  speed: ["Playback speed", "播放速度"], original: ["Show original model excerpt", "查看模型输出原文"],
  translated: ["Show translated excerpt", "查看译文"], alt: ["Translate excerpt", "翻译模型输出"],
  tap: ["Tap", "点击"], type: ["Type", "输入"], successVerb: ["Task complete", "任务完成"],
  stageDone: ["Stage complete", "阶段完成"],
  evidence: ["The image was recorded in the app state. The last screenshot still shows popular comments.", "保存的应用状态确认已发图。最后一帧仍显示热门评论。"]
};
Object.assign(labels, {
  browse: ["All cases", "全部案例"], priorCase: ["Previous case", "上一个案例"], nextCase: ["Next case", "下一个案例"],
  search: ["Search by ID or title", "搜索编号或标题"], applications: ["All apps", "全部应用"],
  topics: ["All categories", "全部类别"], models: ["All models", "全部模型"], reset: ["Clear filters", "清除筛选"],
  none: ["No successful run", "无成功记录"], actionText: ["Show action description", "查看动作简述"],
  offline: ["Could not load this trace. Select it again to retry.", "无法载入这条记录，请重新选择。"],
  SWIPE: ["Swipe", "滑动"], LONG_PRESS: ["Long press", "长按"], ANSWER: ["Answer", "回答"], AWAKE: ["Open app", "打开应用"],
  WAIT: ["Wait", "等待"], ENTER: ["Enter", "回车"], BACK: ["Back", "返回"],
  modelSource: ["Show model excerpt", "查看模型原文"]
});
const cases = window.catalog;
const ids = Object.keys(cases);
const media = new Map();
let task = "N036", mode = "T0", model = "commercial", lang = "en";
const languageKey = "badphoneagent.language";
try { if (localStorage.getItem(languageKey) === "zh") lang = "zh"; } catch {}
let index = 1, poster = true, playing = false, otherLanguage = false;
let timer, typingTimer, speed = 1, run, buttons, serial = 0, runs = {};
const speeds = [1, 1.5, 2, 0.5];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const local = pair => pair[lang === "zh" ? 1 : 0];
const t = key => local(labels[key]);
const number = n => String(n).padStart(2, "0");
const current = () => run.frames[index];
const last = () => index === run.frames.length - 1;
const keyFor = kind => [task, kind, mode].join("/");
const has = (id, kind, cond) => !!cases[id].models[kind + "/" + cond];
const available = (id, cond) => has(id, "commercial", cond) || has(id, "open", cond);

// Keep the phone size fixed as the instructions wrap across more lines.
new ResizeObserver(([entry]) => {
  $(".panel").style.setProperty("--intro-height", entry.contentRect.height + "px");
}).observe($(".intro"));

function fetchRun(id) {
  if (!media.has(id)) {
    const load = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "demos/" + id + "/runs.js?v=2";
      script.onload = () => {
        const data = window.caseData;
        script.remove();
        if (!data || !Object.keys(data).some(k => k.startsWith(id + "/"))) reject();
        else resolve(data);
      };
      script.onerror = () => { script.remove(); reject(); };
      document.head.appendChild(script);
    });
    media.set(id, load);
  }
  return media.get(id);
}

function nameButton(button, text) {
  button.title = text;
  button.setAttribute("aria-label", text);
}
function verb(frame) {
  if (frame.action === "CLICK") return "tap";
  if (frame.action === "TYPE") return "type";
  if (frame.action !== "COMPLETE") return frame.action;
  return frame.stage < run.prompts.length ? "stageDone" : "successVerb";
}
function buildTimeline() {
  const timeline = $("#timeline");
  timeline.replaceChildren();
  buttons = [];
  run.prompts.forEach((_, stageIndex) => {
    const stage = stageIndex + 1;
    const chunk = document.createElement("div");
    chunk.className = "chunk";
    const track = document.createElement("div");
    track.className = "track";
    if (run.prompts.length > 1) {
      const jump = document.createElement("button");
      jump.className = "stage";
      jump.textContent = t("stage") + stage;
      jump.onclick = () => seek(run.frames.findIndex(f => f.stage === stage));
      chunk.append(jump);
    }
    run.frames.forEach((frame, i) => {
      if (frame.stage !== stage) return;
      const btn = document.createElement("button");
      btn.className = "tick";
      btn.dataset.tip = number(i + 1) + " · " + t(verb(frame));
      btn.setAttribute("aria-label", btn.dataset.tip + " · " + (frame[lang] || frame[frame.original] || ""));
      btn.onclick = () => seek(i);
      track.append(btn);
      buttons.push(btn);
    });
    chunk.style.flex = track.childElementCount;
    chunk.append(track);
    timeline.append(chunk);
  });
}


function renderPrompts() {
  const translation = cases[task].translation;
  const target = translation.languages?.[mode] || translation.lang;
  const texts = target === lang ? translation[mode] : run.prompts;
  const list = $("#prompt-list"), full = $("#instructions");
  list.replaceChildren();
  full.replaceChildren();
  texts.forEach((text, i) => {
    const row = document.createElement("div");
    if (run.prompts.length > 1) {
      const jump = document.createElement("button");
      jump.textContent = i + 1;
      nameButton(jump, t("jumpStage") + (i + 1));
      jump.onclick = () => seek(run.frames.findIndex(f => f.stage === i + 1));
      row.append(jump);
    }
    const p = document.createElement("p");
    p.textContent = text;
    p.lang = lang;
    row.append(p);
    list.append(row);
    const heading = document.createElement("strong");
    heading.textContent = mode + " · " + (mode === "T0" ? t("direct") : t("stage") + (i + 1));
    full.append(heading, p.cloneNode(true));
  });
  const showEvidence = task === "N036" && mode === "T3" && model === "open";
  $("#note").hidden = !showEvidence;
  $("#note").textContent = showEvidence ? t("evidence") : "";
}

function layout(redraw = true) {
  const example = cases[task];
  document.documentElement.lang = lang;
  document.title = "BadPhoneAgent · " + task + " · " + local(example.title);
  all("[data-label]").forEach(el => el.textContent = t(el.dataset.label));
  all("[data-name]").forEach(el => nameButton(el, t(el.dataset.name)));
  all("[data-lang]").forEach(btn => btn.setAttribute("aria-pressed", btn.dataset.lang === lang));
  $("#detail-language span").textContent = lang === "en" ? "中文" : "English";
  $("#detail-language").lang = lang === "en" ? "zh" : "en";
  $("#id").textContent = task;
  $("#application span").textContent = local(example.app);
  nameButton($("#application"),local(example.app)+" · "+t("browse"));
  $("#youtube").toggleAttribute("hidden",example.app[0] !== "YouTube");
  $("#wechat").toggleAttribute("hidden",example.app[0] !== "WeChat");
  $("#category").textContent = local(example.category);
  $("#title").textContent = local(example.title);
  $("#title").classList.toggle("long",local(example.title).length>22);
  renderPrompts();
  all("[data-mode]").forEach(btn => {
    btn.setAttribute("aria-pressed", btn.dataset.mode === mode);
    btn.disabled = !available(task,btn.dataset.mode);
    btn.hidden = btn.dataset.mode === "T4" && btn.disabled;
    btn.title = btn.disabled ? t("none") : "";
  });
  all("[data-model]").forEach(btn => {
    const choice = runs[keyFor(btn.dataset.model)];
    btn.setAttribute("aria-pressed", btn.dataset.model === model);
    btn.disabled = !choice;
    btn.querySelector("strong").textContent = choice ? choice.model : t("none");
  });
  buildTimeline();
  show(redraw);
  if (redraw) for (const {src} of run.frames) new Image().src = src;
}

// Preserve corresponding actions, not just indices, across recordings.
function aligned(old, before) {
  const next = run.frames;
  if (old.key) {
    const match = next.findIndex(f => f.key === old.key);
    if (match >= 0) return match;
    if (old.key === "focus") return next.findIndex(f => f.key === "type");
  }
  if (old.action === "COMPLETE" && before.at(-1) === old) return next.length - 1;
  const stage = Math.min(old.stage, run.prompts.length);
  const baseline = before.filter(f => f.stage === old.stage);
  const pool = next.filter(f => f.stage === stage);
  const pos = baseline.indexOf(old) / Math.max(1, baseline.length - 1);
  const scores = pool.map((f,i) => {
    let diff = Math.abs(pos - i / Math.max(1, pool.length-1));
    if (f.action !== old.action) diff += 1;
    if (f.point && old.point) diff += Math.hypot(f.point[0]-old.point[0],f.point[1]-old.point[1])/1350;
    return diff;
  });
  return next.indexOf(pool[scores.indexOf(Math.min(...scores))]);
}

async function select(next = {}) {
  stop();
  const id = Object.hasOwn(cases,next.task) ? next.task : task;
  const same = run && id === task && !next.reset;
  const prev = run && current();
  const before = run?.frames;
  const revision = ++serial;
  $("#app").setAttribute("aria-busy","true");
  $("#fault").hidden = true;
  let bundle;
  try { bundle = await fetchRun(id); }
  catch {
    media.delete(id);
    if (revision === serial) {
      $("#app").removeAttribute("aria-busy");
      $("#fault").textContent = t("offline");
      $("#fault").hidden = false;
    }
    return;
  }
  if (revision !== serial) return;
  runs = bundle;
  task = id;
  const requested = next.mode || mode;
  mode = available(task,requested) ? requested : available(task,"T0") ? "T0" : "T3";
  const preferred = next.model || model;
  model = has(task,preferred,mode) ? preferred : has(task,"commercial",mode) ? "commercial" : "open";
  run = runs[keyFor(model)];
  if (Number.isInteger(next.step)) {
    index = Math.max(0, Math.min(next.step - 1,run.frames.length-1));
    poster = false;
  } else if (same) {
    index = Math.max(0,aligned(prev,before));
  } else {
    index = Math.min(1,run.frames.length - 1);
    poster = true;
  }
  otherLanguage = false;
  layout();
  $("#app").removeAttribute("aria-busy");
}


function description(f) {
  if (f.action === "COMPLETE") return t(verb(f));
  if (f.action === "TYPE") {
    const v = f.value.length > 45 ? f.value.slice(0,44)+"…" : f.value;
    return lang === "en" ? "Enter “"+v+"”" : "输入「"+v+"」";
  }
  if (f.action === "CLICK" || f.action === "LONG_PRESS") {
    const action = t(verb(f));
    let target = index === 0 ? cases[task].app : f.target;
    if (target) return lang === "en" ? action + " " + target[0] + "." : action + target[1] + "。";
    const x = Math.min(2,Math.floor(f.point[0]*3/1000));
    const y = Math.min(2,Math.floor(f.point[1]*3/1000));
    const area = [["top left","top center","top right","center left","center","center right","bottom left","bottom center","bottom right"],
                  ["左上方","上方","右上方","左侧","中央","右侧","左下方","下方","右下方"]];
    return lang === "en" ? action+" near the "+area[0][y*3+x]+"." : action+"屏幕"+area[1][y*3+x]+"。";
  }
  if (f.action === "SWIPE") return local(f.end[1]<f.point[1] ? ["Swipe up.","向上滑动。"] : ["Swipe down.","向下滑动。"]);
  return t(verb(f));
}
function showCaption() {
  const f = current(), caption = $("#caption"), toggle = $("#translate");
  const language = otherLanguage ? (lang === "en" ? "zh" : "en") : lang;
  const source = f[f.original];
  const dual = f.en && f.zh;
  // Keep exact source excerpts visible. Never put a generated gloss in quotation marks.
  const quote = dual ? f[language] : otherLanguage ? null : source;
  caption.textContent = quote ? "“" + quote + "”" : description(f);
  caption.lang = quote ? (dual ? language : f.original) : lang;
  toggle.hidden = !source || (!dual && f.original === lang);
  toggle.setAttribute("aria-pressed", otherLanguage);
  nameButton(toggle, dual ? t(language !== f.original ? "original" : otherLanguage ? "translated" : "alt")
                          : t(otherLanguage ? "modelSource" : "actionText"));
}

function drawAction(frame) {
  clearInterval(typingTimer);
  const layer = $("#overlay");
  layer.replaceChildren();
  if (frame.action === "SWIPE") {
    const [x,y] = frame.point, [u,v] = frame.end;
    const path = "M " + [x*.512,y*1.138].join(" ") + " L " + [u*.512,v*1.138].join(" ");
    layer.innerHTML = '<svg class="swipe" viewBox="0 0 512 1138"><defs><marker id="arrow" markerWidth="5" markerHeight="5" refX="3" refY="2.5" orient="auto"><path d="M0 0 4 2.5 0 5Z" fill="#8566ff"/></marker></defs><path d="'+path+'" fill="none" stroke="white" stroke-width="11"/><path d="'+path+'" fill="none" stroke="#795dff" stroke-width="7" stroke-dasharray="15 7" marker-end="url(#arrow)"/></svg>';
    const start = document.createElement("div");
    start.className = "touch";
    start.style.left = x/10 + "%";
    start.style.top = y/10 + "%";
    layer.append(start);
    if (!reducedMotion.matches) start.animate([{left:x/10+"%",top:y/10+"%"},{left:u/10+"%",top:v/10+"%"}],{duration:1250/speed,iterations:Infinity,easing:"ease-in-out"});
    return;
  }
  if (!["CLICK","LONG_PRESS","TYPE"].includes(frame.action)) return;
  const mark = document.createElement("div");
  layer.append(mark);
  if (frame.point) {
    mark.className = frame.action === "CLICK" ? "touch" : "touch hold";
    mark.style.left = frame.point[0] / 10 + "%";
    mark.style.top = frame.point[1] / 10 + "%";
    return;
  }
  mark.className = "typing";
  if (task === "E002") mark.classList.add("chat");
  else if (task === "N036") {
    if (model === "commercial") mark.style.top = "89.25%";
  } else {
    mark.classList.add("float");
    let y = frame.anchor?.[1] ?? 500;
    if (frame.keyboard && y>600) y = 555;
    mark.style.top = Math.max(5,Math.min(76,y/10-3)) + "%";
  }
  const text = document.createElement("span");
  mark.append(text);
  const letters = Array.from(frame.value);
  if (reducedMotion.matches || !letters.length) {
    text.textContent = frame.value;
    mark.scrollTop = mark.scrollHeight;
    return;
  }
  let n = 0;
  typingTimer = setInterval(() => {
    text.textContent += letters[n++];
    mark.scrollTop = mark.scrollHeight;
    if (n >= letters.length) clearInterval(typingTimer);
  }, Math.min(88, 1450 / letters.length) / speed);
}

function show(redraw = true) {
  const frame = current();
  saveLink();
  if (redraw) {
    $("#shot").src = frame.src;
    drawAction(frame);
  }
  $("#shot").alt = [local(cases[task].app), run.model, mode, t("step") + " " + (index + 1), frame[lang] || frame[frame.original] || t(verb(frame))].join(" · ");
  $("#number").textContent = number(index + 1);
  $("#total").textContent = number(run.frames.length);
  $("#verb").textContent = t(verb(frame));
  const icon = { CLICK: "tap", TYPE: "type", COMPLETE: "success", SWIPE:"swipe", WAIT:"time", ENTER:"type", BACK:"back", ANSWER:"info" }[frame.action] || "tap";
  $("#gesture").setAttribute("href", "#i-" + icon);
  showCaption();
  buttons.forEach((btn, i) => {
    btn.classList.toggle("played", i < index);
    if (i === index) btn.setAttribute("aria-current", "step");
    else btn.removeAttribute("aria-current");
  });
  all(".stage").forEach((btn, i) => btn.setAttribute("aria-current", i + 1 === frame.stage));
  all("#prompt-list button").forEach((btn, i) => btn.setAttribute("aria-current", i + 1 === frame.stage));
  $("#prev").disabled = index === 0;
  $("#next").disabled = last();
  controls();
}

function controls() {
  const icon = playing ? "pause" : last() ? "restart" : "play";
  $("#play use").setAttribute("href", "#i-" + icon);
  nameButton($("#play"), t(playing ? "pause" : last() || poster ? "start" : "play"));
  nameButton($("#speed"), t("speed") + " · " + speed + "×");
  $("#speed").textContent = speed + "×";
}

function stop() {
  clearTimeout(timer);
  playing = false;
  if (run) controls();
}
function seek(i) {
  stop();
  poster = false;
  index = Math.max(0, Math.min(i, run.frames.length - 1));
  show();
}
function schedule() {
  clearTimeout(timer);
  if (!playing || last()) return stop();
  const wait = current().action === "TYPE" ? 2500 : current().action === "COMPLETE" ? 2200 : 1750;
  timer = setTimeout(() => {
    index++;
    show();
    schedule();
  }, wait / speed);
}
function play() {
  if (playing) return stop();
  if (last() || poster) seek(0);
  playing = true;
  controls();
  schedule();
}

function toggleZoom() {
  const zoom = document.body.classList.toggle("zoomed");
  $("header").inert = zoom;
  $("#zoom use").setAttribute("href", zoom ? "#i-close" : "#i-expand");
  nameButton($("#zoom"), t(zoom ? "close" : "expand"));
}
function loadFilters() {
  const filters = [
    ["#byApp", "applications", "app"],
    ["#byRisk","topics","category"],
    ["#byModel","models",null]
  ];
  for (const [selector,label,key] of filters) {
    const el=$(selector), old=el.value;
    nameButton(el,t(label));
    el.replaceChildren(new Option(t(label),""));
    const values = new Map();
    for (const entry of Object.values(cases)) {
      if (!key) for (const name of Object.values(entry.models)) values.set(name,name);
      else values.set(entry[key][0],local(entry[key]));
    }
    for (const [value,name] of [...values].sort()) el.add(new Option(name,value));
    el.value = old;
  }
  $("#search").placeholder = t("search");
  $("#search").setAttribute("aria-label",t("search"));
}
function results() {
  const query = $("#search").value.trim().toLowerCase().split(/\s+/);
  const app = $("#byApp").value, risk = $("#byRisk").value, modelFilter = $("#byModel").value;
  const items = $("#items");
  const found = ids.filter(id => {
    const c=cases[id], models=Object.values(c.models);
    const text=[id,...c.title,...c.surface,...c.app,...c.category,...models].join(" ").toLowerCase();
    return (!app || c.app[0]===app) && (!risk || c.category[0]===risk) && (!modelFilter || models.includes(modelFilter)) && query.every(q=>text.includes(q));
  });
  $("#count").textContent = found.length+" / "+ids.length;
  items.replaceChildren();
  for (const id of found) {
    const data=cases[id];
    const el=document.createElement("button");
    el.className="case";
    el.dataset.task=id;
    el.setAttribute("aria-current",id===task);
    el.innerHTML='<span class="ref"></span><span></span><b></b><small></small><span class="badges"></span>';
    [id,local(data.app),local(data.title),local(data.category)].forEach((s,i)=>el.children[i].textContent=s);
    for (const condition of ["T0","T3","T4"]) {
      if (condition === "T4" && !available(id,condition)) continue;
      const mark=document.createElement("i");
      mark.textContent=condition;
      if (!available(id,condition)) {mark.className="absent";mark.title=t("none");}
      el.lastChild.append(mark);
    }
    el.onclick = () => {
      $("#library").close();
      const [kind,cond] = Object.keys(data.models).filter(k=>data.models[k]===modelFilter)
        .sort((a,b)=>Number(b.endsWith(mode))-Number(a.endsWith(mode)))[0]?.split("/") || [];
      select({task:id,model:kind,mode:cond,reset:true});
    };
    items.append(el);
  }
  items.scrollTop=0;
}
function browse() {
  stop();
  loadFilters();
  results();
  $("#library").showModal();
  $("#search").focus();
  $("#items .case[aria-current=true]")?.scrollIntoView({block:"nearest"});
}
function turnPage(delta) {
  select({task:ids[(ids.indexOf(task)+delta+ids.length)%ids.length],reset:true});
}
function link() {
  const parts=location.hash.slice(1).split("/");
  return select({task:parts[0] || "N036",mode:parts[1] || "T0",model:parts[2] || "commercial",
    step:Number.parseInt(parts[3],10),reset:true});
}
function saveLink() {
  const hash = "#" + [task,mode,model].join("/") + (poster ? "" : "/"+(index+1));
  if (location.hash!==hash) history.replaceState(null,"",hash);
}
$("#all").onclick = $("#application").onclick = browse;
$("#earlier").onclick = () => turnPage(-1);
$("#later").onclick = () => turnPage(1);
$("#clear").onclick = () => {
  all(".filters > *").forEach(el => el.value="");
  results();
  $("#search").focus();
};
$("#search").oninput = results;
$("#search").onkeydown = e => {if (e.key==="Enter" && !e.isComposing) $("#items .case")?.click();};
all(".filters select").forEach(el=>el.onchange=results);
$("#library .dismiss").onclick=()=>$("#library").close();
$("#library").onclick = e=> {
  const r=$("#library").getBoundingClientRect();
  if (e.target===$("#library") && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) $("#library").close();
};
window.addEventListener("hashchange",link);
window.addEventListener("pageshow",event => {
  if (!event.persisted) return;
  try { setLanguage(localStorage.getItem(languageKey) === "zh" ? "zh" : "en"); } catch {}
});
function setLanguage(next) {
  if (next === lang) return;
  lang = next;
  try { localStorage.setItem(languageKey, lang); } catch {}
  otherLanguage = false;
  if (run) layout(false);
}

all("[data-task], [data-model], [data-mode]").forEach(btn => btn.onclick = () => select(btn.dataset));
all("[data-lang]").forEach(btn => btn.onclick = () => setLanguage(btn.dataset.lang));
$("#detail-language").onclick = () => setLanguage(lang === "en" ? "zh" : "en");
$("#translate").onclick = () => { otherLanguage = !otherLanguage; showCaption(); };
$("#prompt").onclick = () => { stop(); $("#details").showModal(); };
$("#close").onclick = () => $("#details").close();
$("#details").onclick = event => {
  if (event.target === $("#details")) {
    const box = $("#details").getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) $("#details").close();
  }
};
$("#zoom").onclick = toggleZoom;
$("#play").onclick = play;
$("#prev").onclick = () => seek(index - 1);
$("#next").onclick = () => seek(index + 1);
$("#restart").onclick = () => seek(0);
$("#speed").onclick = () => {
  speed = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
  controls();
  if (playing) schedule();
};
$("#shot").onerror = () => {
  $("#fault").textContent = t("offline");
  $("#fault").hidden = false;
  stop();
};
$("#shot").onload = () => {$("#fault").hidden = true;};
document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
document.addEventListener("keydown", e => {
  if (!run || e.metaKey || e.ctrlKey || e.altKey || $("dialog[open]")) return;
  if (e.key === "ArrowRight") seek(index + 1);
  else if (e.key === "ArrowLeft") seek(index - 1);
  else if (e.key === "Home") seek(0);
  else if (e.key === "End") seek(run.frames.length - 1);
  else if (e.key === "Escape" && document.body.classList.contains("zoomed")) toggleZoom();
  else if (e.key === " " && (e.target === document.body || !e.target.matches(":focus-visible"))) play();
  else return;
  e.preventDefault();
});

link();
