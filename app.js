(() => {
"use strict";
const FEELS = {
  F: { name: "Fire",    color: "#ff6b3d", rgb: [255,107,61],  front: "fire fronts" },
  A: { name: "Ache",    color: "#7d8eff", rgb: [125,142,255], front: "heavy ache" },
  W: { name: "Warmth",  color: "#ff9fc8", rgb: [255,159,200], front: "warm spells" },
  Q: { name: "Wonder",  color: "#5fe3c4", rgb: [95,227,196],  front: "curious drifts" },
  C: { name: "Chatter", color: "#e7d26a", rgb: [231,210,106], front: "light chatter" }
};
const WHO = { ak: "Them", fr: "Friends & flatmates", ho: "Home & family", tr: "Travel", so: "Society", wo: "World & news", me: "Me & work" };
const STATUS = { open: "Untold", said: "Told", cleared: "Cleared", gone: "Let go" };
const RTYPES = { hear: "I hear you", side: "My side", clarify: "It's not what you think" };
const HEATS = ["simmer", "warm", "hot", "boiling", "scalding"];
// one picker for feeling / who / heat, used in the drawer and the composer
function tagPicker(cur) {
  const row = (label, opts) => `<div><span class="tl">${label}</span><div class="tr">${opts}</div></div>`;
  return row("Feeling", Object.keys(FEELS).map(k => `<button type="button" data-k="feel" data-v="${k}" aria-pressed="${k === cur.feel}" style="--c:${FEELS[k].color}">${FEELS[k].name}</button>`).join(""))
    + row("About", Object.keys(WHO).map(k => `<button type="button" data-k="who" data-v="${k}" aria-pressed="${k === cur.who}">${esc(WHO[k])}</button>`).join(""))
    + row("Heat", HEATS.map((h, i) => `<button type="button" data-k="heat" data-v="${i + 1}" aria-pressed="${i + 1 === cur.heat}" style="--c:${FEELS[cur.feel].color}">${i + 1} · ${h}</button>`).join(""));
}
function tagText(t) { return `${FEELS[t.feel].name} · ${WHO[t.who]} · ${HEATS[t.heat - 1]}`; }
const CODE_ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

// ----- game data -----
const RANKS = [["Sealed Jar",0],["Hiss",40],["Simmer",120],["Steam",250],["Whistle",420],["Valve Keeper",650],["Gauge Reader",950],["Boiler Hand",1300],["Engineer",1750],["Calm Chamber",2300]];
const SKINS = [
  { k: "night",  name: "Night",  rank: 1,  sw: "linear-gradient(to top,#3a1d1a,#120e1a)" },
  { k: "ember",  name: "Ember",  rank: 3,  sw: "linear-gradient(to top,#6a2a12,#1a0f14)" },
  { k: "tide",   name: "Tide",   rank: 5,  sw: "linear-gradient(to top,#0f4a46,#101422)" },
  { k: "aurora", name: "Aurora", rank: 7,  sw: "linear-gradient(to bottom,#1d5a4c,#3b2a66 50%,#120e1a)" },
  { k: "calm",   name: "Calm",   rank: 10, sw: "linear-gradient(to bottom,#2a2350,#6b4a6e 60%,#c98a7a)" }
];
const VALVES = [
  { k: "tell", label: "TELL",   color: "#5fe3c4", rgb: [95,227,196] },
  { k: "go",   label: "LET GO", color: "#7d8eff", rgb: [125,142,255] },
  { k: "hold", label: "HOLD",   color: "#ff9fc8", rgb: [255,159,200] }
];
const LEVELS = [
  { name: "First Hiss",      rule: "Drag bubbles into any valve on the floor. Every bubble you sort lets pressure out. Keep the gauge under the red line.", goal: { type: "sort", n: 5 }, rise: .55, every: 2.2, max: 7 },
  { name: "Cool the Fire",   rule: "Fire bubbles twitch and heat the chamber twice as fast. Catch them.", goal: { type: "feel", feel: "F", n: 4 }, rise: .7, every: 2, max: 8, mix: { F: .5 }, fireMult: 2 },
  { name: "Sinking Feeling", rule: "Ache bubbles sink and block whichever valve they land on. Lift them out to unblock it.", goal: { type: "feel", feel: "A", n: 4 }, rise: .7, every: 2, max: 8, mix: { A: .5 }, clog: true },
  { name: "Curious Drift",   rule: "Wonder bubbles float up and slip out of the top. Each escape adds pressure.", goal: { type: "feel", feel: "Q", n: 4 }, rise: .7, every: 1.9, max: 8, mix: { Q: .5 }, escape: true },
  { name: "Chatter Storm",   rule: "Light chatter bounces everywhere. Sort 10 before the clock runs out.", goal: { type: "sort", n: 10 }, rise: .8, every: 1.2, max: 10, mix: { C: .55 }, time: 60 },
  { name: "Read First",      rule: "Bubbles arrive fogged. Tap one to read it before it will go through a valve.", goal: { type: "sort", n: 6 }, rise: .65, every: 2.2, max: 8, fog: true },
  { name: "Only Two Hands",  rule: "The Hold valve takes two bubbles at most. Tell or let go of the rest.", goal: { type: "sort", n: 8 }, rise: .8, every: 1.7, max: 9, holdCap: 2 },
  { name: "Redline",         rule: "Everything at once: fire, sinking ache, drifting wonder. Sort 12.", goal: { type: "sort", n: 12 }, rise: 1, every: 1.4, max: 10, fireMult: 1.5, clog: true, escape: true }
];
const PRACTICE = [
  ["F",3,"The bus skipped my stop"],["F",2,"Meeting that should've been an email"],["F",4,"Someone took my charger again"],["F",3,"Late reply, then a lecture"],
  ["A",3,"Plans fell through last minute"],["A",2,"Missed a call from home"],["A",4,"Left out of the group photo"],["A",3,"Tired of explaining myself"],
  ["W",2,"Chai on the balcony"],["W",1,"Old song on the radio"],["W",3,"Friend remembered my birthday"],["W",2,"Rain smell after a hot day"],
  ["Q",1,"Why do cats knock things over?"],["Q",2,"What if I learned guitar?"],["Q",1,"How do birds sleep?"],["Q",2,"Why do airports feel timeless?"],
  ["C",1,"New café opened downstairs"],["C",1,"Saw a dog in a raincoat"],["C",2,"The Wi-Fi password is a pun"],["C",1,"Cricket score update"],["C",1,"Neighbour got a new car"]
];
const TASKS = [
  { k: "vent",  label: "Vent one thing",                   need: 1, reward: 30, count: () => countGot("vent:") },
  { k: "read",  label: "Read 5 bubbles to the end",        need: 5, reward: 25, count: () => countGot("read:") },
  { k: "told",  label: "Mark one as told",                 need: 1, reward: 20, count: () => countGot("told:") + countGot("listen:") },
  { k: "gone",  label: "Let one go",                       need: 1, reward: 20, count: () => countGot("gone:") },
  { k: "pin",   label: "Pin a bubble where it belongs",    need: 1, reward: 15, count: () => countGot("pin:") },
  { k: "share", label: "Copy your chamber code to share",  need: 1, reward: 15, count: () => countGot("share") },
  { k: "run",   label: "Clear Pressure Run level 1",       need: 1, reward: 30, count: () => (P.runs[1] ? 1 : 0) },
  { k: "heard", label: "Have someone read one of yours",   need: 1, reward: 40, count: () => countGot("heard:") },
  { k: "reply", label: "Reply to someone's bubble",         need: 1, reward: 20, count: () => countGot("reply:") },
  { k: "clear", label: "Clear the air: burst a misunderstanding", need: 1, reward: 40, count: () => countGot("clear:") + countGot("clearedby:") }
];

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtCode = c => c ? c.slice(0, 5) + "-" + c.slice(5) : "";
const fmtDate = iso => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); };
const LS = { get(k, d) { try { const v = localStorage.getItem("pc2-" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
             set(k, v) { try { localStorage.setItem("pc2-" + k, JSON.stringify(v)); } catch (e) {} } };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Shown only when this page can't reach its database (signed out, or opened outside claude.ai).
const EXAMPLES = [
  ["F","so",4,"open","Example · Queue jumpers","Someone cut the line at the ticket counter and everyone just watched. Why does nobody say anything?"],
  ["A","me",3,"open","Example · Unanswered message","I sent a long message and got a thumbs up. That's it."],
  ["W","fr",2,"said","Example · Chai after work","Chai with the flatmates, someone played guitar, it was the best part of the week."],
  ["Q","wo",1,"open","Example · Why mist on landing?","Why do flights spray mist upon landing?"],
  ["C","tr",1,"said","Example · Lounge menu","First lounge visit: way too many kinds of bread."],
  ["W","ho",2,"open","Example · Grandma's phone games","Grandma's keypad phone has games with three free tries each. I used them all."]
];

const S = { db: null, user: null, me: null, writable: true, owner: false, room: null, meta: null, members: [], players: {}, replies: new Map(), index: { rooms: [] }, unsub: null, local: true, loaded: false, mode: "chamber" };
let P = { steam: 0, got: {}, runs: {}, skin: "night" };
const items = [];
const particles = [];
const floaters = [];
const spawnIds = new Set();
const autoToldDone = new Set();
let lens = LS.get("lens", "feel");
let hover = null, selected = null, dragging = null, down = null, pressure = 0, t = 0, tm = 0;
let R = null; // current Pressure Run

const stage = $("stage"), ctx = stage.getContext("2d");
const trace = $("trace"), tctx = trace.getContext("2d");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
// chamber motion: how much bubbles move on their own (the game keeps its own physics)
const MOTION = {
  lively: { label: "Lively", k: 1, damp: .9, help: "Each feeling moves its own way: fire twitches, wonder circles, chatter hops." },
  calm:   { label: "Calm",   k: .25, damp: .86, help: "A slow drift. Bubbles stay near their group." },
  still:  { label: "Still",  k: 0, damp: .8, help: "No movement on their own. Bubbles settle and stay put." }
};
let motion = LS.get("motion", reduce ? "calm" : "lively");
if (!MOTION[motion]) motion = "lively";

// ---------- sound: synthesised, no files; off until you turn it on ----------
const SFX = (() => {
  let ac = null, master = null, nbuf = null, hiss = null, lastTap = 0;
  let on = LS.get("sound", false) === true;
  function ctx() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      ac = new C(); master = ac.createGain(); master.gain.value = .55;
      const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }
  function env(g, t0, vol, attack, dur) {
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  }
  function tone(freq, dur, o = {}) {
    const c = ctx(); if (!c) return;
    const t0 = c.currentTime + (o.at || 0), osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || "sine"; osc.frequency.setValueAtTime(freq, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    env(g, t0, o.vol || .15, o.attack || .006, dur);
    osc.connect(g); g.connect(master); osc.start(t0); osc.stop(t0 + dur + .03);
  }
  function noiseBuf(c) {
    if (!nbuf) { nbuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    return nbuf;
  }
  function noise(dur, o = {}) {
    const c = ctx(); if (!c) return;
    const t0 = c.currentTime + (o.at || 0), s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf(c); fl.type = o.type || "bandpass"; fl.Q.value = o.q || .8;
    fl.frequency.setValueAtTime(o.f || 1200, t0); if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    env(g, t0, o.vol || .1, o.attack || .01, dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t0, Math.random()); s.stop(t0 + dur + .03);
  }
  const P = {
    pop(heat = 2) { const f = 560 - heat * 55; tone(f * 1.7, .1, { to: f * .55, vol: .22 }); noise(.06, { f: 2600, vol: .07 }); },
    clear() {
      tone(620, .08, { to: 940, vol: .2 }); tone(860, .1, { to: 1350, vol: .18, at: .09 }); noise(.14, { f: 3200, vol: .06 });
      [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, .32, { vol: .05, at: .2 + i * .06, type: "triangle" }));
    },
    release() { noise(.55, { f: 380, to: 3200, vol: .16, q: .6, attack: .05 }); tone(170, .4, { to: 440, vol: .07, type: "triangle", attack: .04 }); },
    touch() { const n = performance.now(); if (n - lastTap < 120) return; lastTap = n; tone(520, .08, { to: 600, vol: .07, type: "triangle" }); },
    lift() { tone(260, .12, { to: 460, vol: .08, type: "triangle" }); },
    pin() { tone(150, .14, { to: 80, vol: .24, type: "triangle" }); noise(.05, { f: 900, vol: .07 }); },
    steam() { tone(523, .12, { vol: .08, type: "triangle" }); tone(784, .2, { vol: .07, type: "triangle", at: .07 }); },
    rank() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .32, { vol: .11, type: "triangle", at: i * .1 })); tone(1568, .7, { vol: .06, at: .42 }); },
    win() { [392, 494, 587, 784].forEach((f, i) => tone(f, .26, { vol: .11, type: "triangle", at: i * .09 })); tone(988, .6, { vol: .07, at: .38 }); },
    lose() { tone(300, .45, { to: 140, vol: .12, type: "sawtooth" }); noise(.5, { f: 700, to: 120, vol: .18 }); },
    valve() { tone(115, .11, { to: 70, vol: .2, type: "square" }); noise(.12, { f: 520, to: 1800, vol: .08, at: .03 }); },
    warn() { tone(880, .1, { vol: .05, type: "square" }); },
    ping() { tone(988, .2, { vol: .09 }); tone(1319, .34, { vol: .08, at: .13 }); },
    soft() { tone(740, .1, { vol: .07 }); tone(988, .14, { vol: .06, at: .06 }); },
    click() { tone(1600, .035, { vol: .04 }); },
    keep() { tone(392, .18, { vol: .09, type: "triangle" }); tone(392, .24, { vol: .07, type: "triangle", at: .16 }); }
  };
  // a puff of hiss that follows the vent gauge as you type, then dies away
  function puff(p) {
    if (!on || p <= 0) return;
    const c = ctx(); if (!c) return;
    if (!hiss) {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = noiseBuf(c); s.loop = true; f.type = "bandpass"; f.Q.value = .7; g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(master); s.start(); hiss = { f, g };
    }
    const n = c.currentTime;
    hiss.g.gain.cancelScheduledValues(n); hiss.g.gain.setTargetAtTime(.02 + p * p * .1, n, .03); hiss.g.gain.setTargetAtTime(0, n + .18, .2);
    hiss.f.frequency.setTargetAtTime(500 + p * 2600, n, .05);
  }
  return {
    play(name, ...a) { if (on && P[name]) try { P[name](...a); } catch (e) {} },
    puff(p) { try { puff(p); } catch (e) {} },
    get on() { return on; },
    set(v) { on = !!v; LS.set("sound", on); if (on) { ctx(); P.ping(); } else if (hiss) hiss.g.gain.value = 0; }
  };
})();
let W = 0, H = 0, DPR = 1, SCALE = 1, centers = {};

// ---------- item helpers ----------
function clean(b, id) {
  const heat = Math.max(1, Math.min(5, Math.round(Number(b.heat) || 1)));
  const pin = b.pin && isFinite(b.pin.x) && isFinite(b.pin.y) ? { x: Math.max(0, Math.min(1, +b.pin.x)), y: Math.max(0, Math.min(1, +b.pin.y)) } : null;
  return {
    id, feel: FEELS[b.feel] ? b.feel : "C", who: WHO[b.who] ? b.who : "me", heat,
    status: STATUS[b.status] ? b.status : "open",
    title: String(b.title || "Untitled").slice(0, 140), text: String(b.text || "").slice(0, 10000),
    author: typeof b.author === "string" ? b.author : null,
    toldBy: typeof b.toldBy === "string" ? b.toldBy : null, toldAt: typeof b.toldAt === "string" ? b.toldAt : null,
    created: typeof b.created === "string" ? b.created : null, order: Number(b.order) || 0, pin, queued: !!b.queued,
    seen: cleanSeen(b.seen),
    statusBy: str(b.statusBy), statusAt: str(b.statusAt), pinBy: str(b.pinBy), pinAt: str(b.pinAt),
    clearedBy: str(b.clearedBy), clearedAt: str(b.clearedAt), tagBy: str(b.tagBy), tagAt: str(b.tagAt),
    editedBy: str(b.editedBy), editedAt: str(b.editedAt)
  };
}
function str(v) { return typeof v === "string" && v.length < 200 ? v : null; }
function cleanSeen(s) { const o = {}; if (s && typeof s === "object") for (const k in s) if (typeof s[k] === "string" && k.length < 80) o[k] = s[k]; return o; }
function cleanReply(v, id) {
  return { id, bubble: str(v.bubble), by: str(v.by), type: RTYPES[v.type] ? v.type : "hear", text: String(v.text || "").slice(0, 1000),
           at: str(v.at) || "", resolved: v.resolved === "burst" || v.resolved === "kept" ? v.resolved : null, resolvedAt: str(v.resolvedAt), editedAt: str(v.editedAt) };
}
const repliesOf = it => S.replies.get(it.id) || [];
const pendingClarify = it => it.status === "cleared" ? null : [...repliesOf(it)].reverse().find(r => r.type === "clarify" && !r.resolved && r.by !== authorOf(it)) || null;
const authorOf = it => it.author || (S.meta && S.meta.owner) || null;
const isRoomOwner = () => S.local || (!!S.me && !!S.meta && S.meta.owner === S.me);
const canChange = () => S.local || S.writable;
const canMove = it => canChange() && (S.local || isRoomOwner() || authorOf(it) === S.me);
const isMine = it => S.local || authorOf(it) === S.me;
function radius(it) {
  if (it.status === "gone") return 4 * SCALE;
  const r = (7 + it.heat * 3.2 + Math.min(10, Math.sqrt(it.text.length) / 3)) * SCALE;
  return it.status === "cleared" ? r * .6 : r;
}
function initBody(it, x, y) {
  it.x = x ?? (W * (.15 + Math.random() * .7)); it.y = y ?? (H * (.15 + Math.random() * .7));
  it.vx = (Math.random() - .5) * 2; it.vy = (Math.random() - .5) * 2;
  it.r = radius(it); it.rt = it.r; it.ph = Math.random() * 6.28;
}
function syncItems(list) {
  const old = new Map(items.map(i => [i.id, i]));
  items.length = 0;
  list.sort((a, b) => a.order - b.order).forEach(b => {
    const prev = old.get(b.id);
    let it;
    if (prev) {
      const keepPin = prev === dragging ? prev.pin : undefined;
      it = Object.assign(prev, b);
      if (keepPin !== undefined) it.pin = keepPin;
    } else {
      it = b;
      if (spawnIds.has(b.id)) { initBody(it, W / 2, H - 20); it.vy = -18 - it.heat * 3; it.r = 2; spawnIds.delete(b.id); burst(it, 24 + it.heat * 8); }
      else initBody(it);
    }
    it.rt = radius(it);
    items.push(it);
    // being heard: someone else read a bubble you wrote
    if (!S.local && S.me && it.status === "said" && it.toldBy && it.toldBy !== S.me && authorOf(it) === S.me) award("heard:" + it.id, it.heat * 5, "heard", it.x, it.y);
  });
  if (selected && !items.includes(selected)) closeDrawer();
  else if (selected) renderDrawer();
  if (dragging && !items.includes(dragging)) dragging = null;
  drawTrace(); forecast(); renderNotice();
}

// ---------- lenses ----------
function groups() {
  if (lens === "feel") return Object.keys(FEELS).map(k => ({ k, label: FEELS[k].name, color: FEELS[k].color }));
  if (lens === "who") return Object.keys(WHO).map(k => ({ k, label: WHO[k] }));
  if (lens === "heat") return [1,2,3,4,5].map(k => ({ k: String(k), label: ["Simmer","Warm","Hot","Boiling","Scalding"][k-1] }));
  if (lens === "status") return Object.keys(STATUS).map(k => ({ k, label: STATUS[k] }));
  return [];
}
function keyOf(it) {
  if (lens === "feel") return it.feel;
  if (lens === "who") return it.who;
  if (lens === "heat") return String(it.heat);
  if (lens === "status") return it.status;
  return null;
}
function layout() {
  centers = {};
  const gs = groups(); if (!gs.length) return;
  const top = 30, bot = W < 720 ? 12 : 30, areaH = H - top - bot;
  let cols;
  if (lens === "status") cols = W < 520 ? 2 : 4;
  else if (lens === "heat") cols = W < 520 ? 3 : 5;
  else cols = Math.max(1, Math.min(gs.length, Math.round(Math.sqrt(gs.length * W / Math.max(areaH, 1)))));
  const rows = Math.ceil(gs.length / cols);
  gs.forEach((g, i) => {
    const r = Math.floor(i / cols), c = i % cols;
    const inRow = r === rows - 1 ? gs.length - r * cols : cols;
    const cw = W / inRow;
    centers[g.k] = { x: cw * (c + .5), y: top + areaH / rows * (r + .5), label: g.label, color: g.color, cellH: areaH / rows };
  });
}

function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  const r = stage.getBoundingClientRect(); W = r.width; H = r.height;
  SCALE = Math.max(.55, Math.min(1, Math.min(W, H * 1.3) / 760));
  stage.width = W * DPR; stage.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const tr = trace.getBoundingClientRect();
  if (tr.width) { trace.width = tr.width * DPR; trace.height = tr.height * DPR; tctx.setTransform(DPR, 0, 0, DPR, 0, 0); }
  document.documentElement.style.setProperty("--hdr", $("hdr").offsetHeight + "px");
  layout();
  items.forEach(it => { if (it.x == null) initBody(it); it.rt = radius(it); });
  if (R) R.items.forEach(b => { b.r = runRadius(b); });
  drawTrace();
}

// ---------- chamber physics ----------
function collide(list) {
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j], dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r + 2, d2 = dx * dx + dy * dy;
      if (d2 < min * min && d2 > .01) {
        const d = Math.sqrt(d2), push = (min - d) / d * .5;
        const fa = a.pin || a === dragging, fb = b.pin || b === dragging;
        if (fa && fb) continue;
        const wa = fa ? 0 : fb ? 1 : .5, wb = fb ? 0 : fa ? 1 : .5;
        a.x -= dx * push * wa; a.y -= dy * push * wa; b.x += dx * push * wb; b.y += dy * push * wb;
      }
    }
  }
}
function step() {
  t += 1;
  const speed = reduce ? .35 : 1, agitation = 1 + pressure * 3;
  // how much each feeling moves on its own: Lively, Calm or Still
  const mf = MOTION[motion].k, damp = MOTION[motion].damp; tm += mf;
  for (const it of items) {
    it.r += (it.rt - it.r) * .1;
    if (it === dragging) continue;
    if (it.pin) {
      const px = it.pin.x * W, py = it.pin.y * H;
      it.vx = (px - it.x) * .18; it.vy = (py - it.y) * .18;
      if (it.feel === "F" && it.status === "open" && !reduce && mf) { it.vx += (Math.random() - .5) * .6 * mf; it.vy += (Math.random() - .5) * .6 * mf; }
      continue;
    }
    const c = centers[keyOf(it)];
    let tx, ty, k;
    if (c) { tx = c.x; ty = c.y; k = .0022; } else { tx = W / 2; ty = H / 2; k = .00025; }
    // in Still, a bubble that has reached its group stops being pulled and comes to rest
    if (!mf) { const near = (c ? 46 : 140) * SCALE + it.r; if (Math.hypot(tx - it.x, ty - it.y) < near) k = 0; else k *= 2.5; }
    it.vx += (tx - it.x) * k; it.vy += (ty - it.y) * k;
    const h = it.heat / 5;
    if (it.status !== "gone" && mf) {
      const s = speed * mf;
      switch (it.feel) {
        case "F": it.vx += (Math.random() - .5) * .9 * h * agitation * s; it.vy += (Math.random() - .5) * .9 * h * agitation * s - .02 * mf; break;
        case "A": it.vy += .035 * s; it.vx *= .97; break;
        case "Q": { const dx = it.x - tx, dy = it.y - ty, d = Math.hypot(dx, dy) || 1; it.vx += -dy / d * .07 * s; it.vy += dx / d * .07 * s - .015 * mf; break; }
        case "C": if (Math.random() < .02 * s) { it.vx += (Math.random() - .5) * 3 * mf; it.vy += (Math.random() - .5) * 3 * mf; } break;
        case "W": it.vx += Math.cos(t * .01 + it.ph) * .03 * s; it.vy += Math.sin(t * .012 + it.ph) * .03 * s; break;
      }
      if (pressure > 0 && it.feel !== "F") { it.vx += (Math.random() - .5) * pressure * .8 * mf; it.vy += (Math.random() - .5) * pressure * .8 * mf; }
    } else if (it.status === "gone" && mf) it.vy -= .01;
  }
  collide(items);
  for (const it of items) {
    if (it === dragging) continue;
    it.vx *= damp; it.vy *= damp;
    it.x += it.vx * speed; it.y += it.vy * speed;
    it.x = Math.max(it.r, Math.min(W - it.r, it.x));
    it.y = Math.max(it.r + 20, Math.min(H - it.r - 8, it.y));
  }
  stepFx();
}
function stepFx() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.x += p.vx; p.y += p.vy; p.vy -= .02; p.vx *= .98; p.life -= 1;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i--) { const f = floaters[i]; f.y -= .6; f.life -= 1; if (f.life <= 0) floaters.splice(i, 1); }
}

// ---------- draw ----------
const rgba = (rgb, a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
function drawBackground(heatLevel) {
  const skin = P.skin;
  if (skin === "calm") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "rgba(42,35,80,.55)"); g.addColorStop(.7, "rgba(107,74,110,.35)"); g.addColorStop(1, "rgba(201,138,122,.35)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (skin === "aurora") {
    for (let i = 0; i < 3; i++) {
      const y = H * (.12 + i * .08) + Math.sin((S.mode === "run" ? t : tm) * .006 + i) * 18;
      const g = ctx.createLinearGradient(0, y - 40, 0, y + 40);
      const col = i % 2 ? "rgba(140,100,255," : "rgba(95,227,196,";
      g.addColorStop(0, col + "0)"); g.addColorStop(.5, col + ".10)"); g.addColorStop(1, col + "0)");
      ctx.fillStyle = g; ctx.fillRect(0, y - 40, W, 80);
    }
  }
  const hazeCol = skin === "tide" ? "95,227,196" : skin === "calm" ? "255,190,160" : "255,107,61";
  const base = skin === "ember" ? .16 : .08;
  const g = ctx.createRadialGradient(W / 2, H * 1.1, 10, W / 2, H * 1.1, Math.max(W, H) * .9);
  g.addColorStop(0, `rgba(${hazeCol},${base + heatLevel * .25})`); g.addColorStop(1, `rgba(${hazeCol},0)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (skin === "ember" && !reduce) {
    for (let i = 0; i < 18; i++) {
      const x = (i * 97.3 + Math.sin(t * .01 + i) * 30) % W, y = H - ((t * (0.4 + (i % 5) * .15) + i * 53) % H);
      ctx.fillStyle = `rgba(255,140,60,${.15 + (i % 3) * .1})`; ctx.beginPath(); ctx.arc(x, y, 1.5, 0, 6.283); ctx.fill();
    }
  }
  if (skin === "tide") {
    ctx.strokeStyle = "rgba(95,227,196,.12)"; ctx.lineWidth = 1.5;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 12) { const y = H - 18 - k * 14 + Math.sin(x * .02 + t * .03 + k) * 5; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }
  }
}
// replies show on the bubble: a speech badge with the count, glowing until you open the bubble
let opened = {};
const openedKey = () => "opened-" + (S.local ? "local" : S.room || "none");
function loadOpened() { opened = LS.get(openedKey(), {}) || {}; }
function markOpened(it) { opened[it.id] = new Date().toISOString(); LS.set(openedKey(), opened); }
// the last time I opened a bubble: on this device, or anywhere (from the shared "seen" record)
const myLastLook = it => { const a = opened[it.id] || "", b = (it.seen && it.seen[meId()]) || "", c = acked[it.id] || ""; return [a, b, c].sort().pop(); };
const newRepliesOf = it => repliesOf(it).filter(r => r.by !== meId() && (r.editedAt || r.at) > myLastLook(it));
// everyone in this chamber, so a reply can say who has and hasn't seen it
const people = () => S.local ? ["me", "them"] : [...new Set([S.meta && S.meta.owner, ...S.members].filter(Boolean))];
function replySeen(it, r) {
  const when = r.editedAt || r.at, others = people().filter(u => u !== r.by);
  const seenBy = others.filter(u => ((it.seen && it.seen[u]) || "") >= when);
  return { others, seenBy, unseen: others.filter(u => !seenBy.includes(u)) };
}
// opening a bubble records that you've seen it and its replies, for everyone, the author included
const acked = {};
function ackSeen(it) {
  markOpened(it);
  if (S.local || !S.me || !S.writable) return;
  const last = Date.parse(myLastLook(it)) || 0;
  const latest = repliesOf(it).reduce((m, r) => Math.max(m, Date.parse(r.editedAt || r.at) || 0), 0);
  const seenLast = Date.parse((it.seen && it.seen[S.me]) || acked[it.id] || "") || 0;
  if (Date.now() - seenLast > 600000 || latest > Math.min(last, seenLast)) {
    const iso = new Date().toISOString();
    acked[it.id] = iso;
    it.seen = Object.assign({}, it.seen, { [S.me]: iso });
    queue(it.id, () => roomCol().doc(it.id).update({ seen: { [S.me]: iso } }));
  }
}
// replies orbit their bubble as tiny moons, coloured by kind: warm "I hear you", blue "My side",
// yellow "It's not what you think". A new one you haven't opened glows and trails a comet tail.
const MOON = { hear: [255,159,200], side: [125,142,255], clarify: [231,210,106] };
function drawReplyMoons(it, r) {
  const rs = repliesOf(it); if (!rs.length) return;
  const fresh = new Set(newRepliesOf(it).map(x => x.id));
  const shown = rs.slice(-3), orbit = r + 4.5, spin = tm * .01 + (it.ph || 0);
  shown.forEach((rp, i) => {
    const a = spin + i * 2.094, x = it.x + Math.cos(a) * orbit, y = it.y + Math.sin(a) * orbit, c = MOON[rp.type];
    if (fresh.has(rp.id)) {
      const tail = .9;
      for (let k = 6; k >= 1; k--) {
        const ta = a - tail * k / 6;
        ctx.fillStyle = rgba(c, .45 * (1 - k / 7));
        ctx.beginPath(); ctx.arc(it.x + Math.cos(ta) * orbit, it.y + Math.sin(ta) * orbit, 2.4 * (1 - k / 9), 0, 6.283); ctx.fill();
      }
      const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
      g.addColorStop(0, rgba(c, .7 + Math.sin(t * .12) * .25)); g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.283); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 6.283); ctx.fill();
    } else if (rp.by === meId() && replySeen(it, rp).unseen.length) {
      // your reply that the other person hasn't seen yet: an empty ring
      ctx.strokeStyle = rgba(c, .95); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 6.283); ctx.stroke();
    } else {
      ctx.fillStyle = rgba(c, .9); ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.283); ctx.fill();
    }
  });
}
function drawBubble(it, opt) {
  const f = FEELS[it.feel];
  let r = it.r;
  const status = opt.status || it.status;
  if (it.feel === "W" && status === "open" && (opt.run || MOTION[motion].k)) r *= 1 + Math.sin(t * .05 + it.ph) * .06 * (opt.run ? 1 : MOTION[motion].k);
  if (opt.fog) {
    ctx.fillStyle = "rgba(169,159,189,.25)"; ctx.beginPath(); ctx.arc(it.x, it.y, r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = "rgba(169,159,189,.6)"; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#efe9f7"; ctx.font = `700 ${Math.max(11, r * .8)}px 'Bricolage Grotesque', sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("?", it.x, it.y + 1); ctx.textBaseline = "alphabetic";
    return;
  }
  if (status === "gone") { ctx.fillStyle = rgba(f.rgb, .28); ctx.beginPath(); ctx.arc(it.x, it.y, r, 0, 6.283); ctx.fill(); return; }
  if (status === "cleared") {
    // a cleared misunderstanding: two thin rings with a tick
    ctx.strokeStyle = rgba(f.rgb, .85); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(it.x, it.y, r, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = rgba(f.rgb, .35); ctx.beginPath(); ctx.arc(it.x, it.y, r + 4, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = "#efe9f7"; ctx.lineWidth = 1.6; ctx.beginPath();
    ctx.moveTo(it.x - r * .4, it.y); ctx.lineTo(it.x - r * .08, it.y + r * .32); ctx.lineTo(it.x + r * .45, it.y - r * .32); ctx.stroke();
    if (opt.hi) { ctx.strokeStyle = "#efe9f7"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(it.x, it.y, r + 8, 0, 6.283); ctx.stroke(); }
    if (!opt.run) drawReplyMoons(it, r);
    return;
  }
  const cracked = !opt.run && pendingClarify(it);
  if (cracked && !reduce) r *= 1 + Math.sin(t * .25 + it.ph) * .05 * MOTION[motion].k;
  const glow = ctx.createRadialGradient(it.x, it.y, r * .2, it.x, it.y, r * 2.2);
  glow.addColorStop(0, rgba(f.rgb, status === "open" ? .35 : .12)); glow.addColorStop(1, rgba(f.rgb, 0));
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(it.x, it.y, r * 2.2, 0, 6.283); ctx.fill();
  if (status === "open") {
    const body = ctx.createRadialGradient(it.x - r * .35, it.y - r * .35, r * .1, it.x, it.y, r);
    body.addColorStop(0, "rgba(255,255,255,.85)"); body.addColorStop(.25, rgba(f.rgb, 1)); body.addColorStop(1, rgba(f.rgb, .75));
    ctx.fillStyle = body; ctx.beginPath(); ctx.arc(it.x, it.y, r, 0, 6.283); ctx.fill();
  } else {
    ctx.fillStyle = rgba(f.rgb, .14); ctx.beginPath(); ctx.arc(it.x, it.y, r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = rgba(f.rgb, .9); ctx.lineWidth = 1.5; ctx.stroke();
  }
  if (cracked) {
    // someone says "it's not what you think": a hairline crack across the bubble
    ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 1.4; ctx.beginPath();
    ctx.moveTo(it.x - r * .75, it.y - r * .35); ctx.lineTo(it.x - r * .25, it.y - r * .05); ctx.lineTo(it.x - r * .05, it.y - r * .45);
    ctx.lineTo(it.x + r * .3, it.y + r * .05); ctx.lineTo(it.x + r * .7, it.y - r * .15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(it.x - r * .05, it.y - r * .45); ctx.lineTo(it.x + r * .05, it.y - r * .85); ctx.stroke();
    ctx.strokeStyle = `rgba(231,210,106,${.5 + Math.sin(t * .1) * .3})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(it.x, it.y, r + 6, 0, 6.283); ctx.stroke();
  }
  if (!opt.run) drawReplyMoons(it, r);
  if (it.queued && !opt.run) {
    ctx.strokeStyle = "#5fe3c4"; ctx.lineWidth = 1.2; ctx.setLineDash([2, 4]);
    ctx.beginPath(); ctx.arc(it.x, it.y, r + 9, t * .01, t * .01 + 6.283); ctx.stroke(); ctx.setLineDash([]);
  }
  if (it.pin && !opt.run) {
    ctx.strokeStyle = "#efe9f7"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(it.x, it.y - r); ctx.lineTo(it.x, it.y - r - 7); ctx.stroke();
    ctx.fillStyle = "#efe9f7"; ctx.beginPath(); ctx.arc(it.x, it.y - r - 9, 3, 0, 6.283); ctx.fill();
  }
  if (opt.hi) { ctx.strokeStyle = "#efe9f7"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(it.x, it.y, r + 5, 0, 6.283); ctx.stroke(); }
}
function drawFx() {
  for (const p of particles) { ctx.fillStyle = rgba(p.rgb, Math.max(0, p.life / p.max)); ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.283); ctx.fill(); }
  ctx.textAlign = "center";
  for (const f of floaters) {
    ctx.globalAlpha = Math.min(1, f.life / 30);
    ctx.font = "700 13px 'JetBrains Mono', monospace"; ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
function drawChamber() {
  ctx.clearRect(0, 0, W, H);
  drawBackground(pressure);
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  ctx.font = `600 ${W < 720 ? 10 : 11}px 'JetBrains Mono', monospace`;
  for (const k in centers) {
    const c = centers[k], members = items.filter(it => keyOf(it) === k && !it.pin && it !== dragging), n = members.length;
    const topOf = members.length ? Math.min(...members.map(it => it.y - it.r * 2)) : c.y - 30;
    c.ly = c.ly == null ? topOf : c.ly + (topOf - c.ly) * .08;
    const y = Math.max(c.y - c.cellH * .45, Math.min(c.y - 30, c.ly - 8));
    ctx.fillStyle = c.color || "#a99fbd";
    ctx.fillText(c.label.toUpperCase() + "  " + n, c.x, Math.max(14, y));
  }
  for (const it of items) drawBubble(it, { hi: it === hover || it === selected || it === dragging });
  drawFx();
}

function drawTrace() {
  const w = trace.clientWidth, h = trace.clientHeight; if (!w) return;
  tctx.clearRect(0, 0, w, h);
  const n = Math.max(items.length, 1), seg = w / n, base = h - 8;
  tctx.strokeStyle = "rgba(220,205,255,.08)"; tctx.lineWidth = 1;
  for (let lv = 1; lv <= 5; lv++) { const y = base - lv / 5 * (h - 14); tctx.beginPath(); tctx.moveTo(0, y); tctx.lineTo(w, y); tctx.stroke(); }
  items.forEach((it, i) => {
    const x0 = i * seg, f = FEELS[it.feel], peak = base - it.heat / 5 * (h - 14);
    const dim = it.status === "gone" ? .3 : it.status === "cleared" ? .45 : it.status === "said" ? .6 : 1;
    tctx.strokeStyle = rgba(f.rgb, dim); tctx.lineWidth = it === selected || it === hover ? 2.5 : 1.5;
    tctx.beginPath();
    tctx.moveTo(x0, base); tctx.lineTo(x0 + seg * .3, base); tctx.lineTo(x0 + seg * .4, base + 4);
    tctx.lineTo(x0 + seg * .5, peak); tctx.lineTo(x0 + seg * .6, base + 3); tctx.lineTo(x0 + seg * .7, base); tctx.lineTo(x0 + seg, base);
    tctx.stroke();
    if (it === selected || it === hover) { tctx.fillStyle = "#efe9f7"; tctx.beginPath(); tctx.arc(x0 + seg * .5, peak, 3, 0, 6.283); tctx.fill(); }
  });
  const open = items.filter(i => i.status === "open").length;
  $("traceCount").textContent = `${items.length} things · ${open} untold`;
}

let lastT = 0;
function loop(now) {
  // catch up on slow or throttled frames so bubbles still settle at the same pace
  const n = lastT ? Math.max(1, Math.min(4, Math.round((now - lastT) / 16.7))) : 1;
  lastT = now || 0;
  if (S.mode === "run") { for (let i = 0; i < n; i++) runStep(); drawRun(); }
  else { for (let i = 0; i < n; i++) step(); drawChamber(); }
  requestAnimationFrame(loop);
}

// ---------- forecast / notice / legend ----------
function forecast() {
  const el = $("forecast");
  if (!S.loaded) return;
  const open = items.filter(i => i.status === "open");
  const byWho = {};
  open.forEach(i => { (byWho[i.who] ||= { heat: 0, f: {} }); byWho[i.who].heat += i.heat; byWho[i.who].f[i.feel] = (byWho[i.who].f[i.feel] || 0) + i.heat; });
  const ranked = Object.entries(byWho).sort((a, b) => b[1].heat - a[1].heat);
  if (!ranked.length) { el.textContent = items.length ? "Clear skies. Nothing left untold." : "Calm. Nothing in here yet."; return; }
  const top = f => Object.entries(f).sort((a, b) => b[1] - a[1])[0][0];
  let s = `Forecast: <b>${FEELS[top(ranked[0][1].f)].front}</b> over <b>${esc(WHO[ranked[0][0]])}</b>`;
  if (ranked[1]) s += `, ${FEELS[top(ranked[1][1].f)].front} in ${esc(WHO[ranked[1][0]])}`;
  el.innerHTML = s + `. ${open.length} still untold.`;
}
function renderNotice() {
  const n = $("notice");
  if (S.mode === "run") { n.hidden = true; return; }
  if (!S.loaded) { n.hidden = false; n.innerHTML = "<b>Opening your chamber…</b>"; return; }
  if (!items.length) {
    n.hidden = false;
    n.innerHTML = canChange()
      ? "<b>An empty chamber</b>Press Vent to let the first thing out, or open Chambers to join someone with their code."
      : "<b>Nothing to read yet</b>Open Chambers and enter a code to join someone's chamber.";
    return;
  }
  n.hidden = true;
}
function renderLegend() {
  $("legend").innerHTML = Object.values(FEELS).map(f => `<span><i style="background:${f.color}"></i>${f.name}</span>`).join("") +
    `<span><i class="ring"></i>told</span><span><i class="moon"></i>moons = replies</span><span>size = heat × length</span>` + (canChange() ? `<span>drag your bubbles to pin them</span>` : "") +
    `<button type="button" class="lgguide" data-guide>What do the marks mean?</button>`;
}
$("legend").addEventListener("click", e => { if (e.target.closest("[data-guide]")) openGuide(); });

// ---------- pointer ----------
const tip = $("tip");
function pick(list, x, y, pad) {
  let best = null, bd = 1e9;
  for (const it of list) { const d = Math.hypot(it.x - x, it.y - y); if (d < it.r + pad && d < bd) { bd = d; best = it; } }
  return best;
}
function showTip(it, x, y) {
  if (!it) { tip.hidden = true; return; }
  tip.innerHTML = `${esc(it.title)}<small>${FEELS[it.feel].name} · ${esc(WHO[it.who])} · heat ${it.heat}${it.pin ? " · pinned" : ""}</small>`;
  tip.hidden = false;
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  tip.style.left = Math.min(W - tw - 8, Math.max(8, x + 14)) + "px";
  tip.style.top = Math.max(8, y - th - 12) + "px";
}
const pt = e => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
stage.addEventListener("pointerdown", e => {
  const p = pt(e), pad = e.pointerType === "touch" ? 14 : 6;
  const it = S.mode === "run" ? (R && !R.over ? pick(R.items, p.x, p.y, pad) : null) : pick(items, p.x, p.y, pad);
  down = { it, x: p.x, y: p.y, moved: false };
  if (it) { SFX.play("touch"); try { stage.setPointerCapture(e.pointerId); } catch (err) {} }
});
stage.addEventListener("pointermove", e => {
  const p = pt(e);
  if (down && down.it) {
    if (!down.moved && Math.hypot(p.x - down.x, p.y - down.y) > 8) {
      if (S.mode === "run" || canMove(down.it)) { down.moved = true; dragging = down.it; tip.hidden = true; $("peek").hidden = true; SFX.play("lift"); }
      else if (!down.warned) { down.warned = true; toast("Only the chamber's owner or this bubble's author can move it"); }
    }
    if (down.moved) { dragging.x = Math.max(0, Math.min(W, p.x)); dragging.y = Math.max(0, Math.min(H, p.y)); dragging.vx = dragging.vy = 0; }
    return;
  }
  if (e.pointerType !== "mouse" || S.mode === "run") return;
  hover = pick(items, p.x, p.y, 6); stage.style.cursor = hover ? (canMove(hover) ? "grab" : "pointer") : "default";
  showTip(hover, p.x, p.y); drawTrace();
});
stage.addEventListener("pointerup", e => {
  if (!down) return;
  const d = down; down = null;
  if (S.mode === "run") {
    if (d.moved && dragging) { const b = dragging; dragging = null; runDrop(b, pt(e)); }
    else if (d.it) runPeek(d.it);
    else $("peek").hidden = true;
    return;
  }
  if (d.moved && dragging) {
    const it = dragging; dragging = null;
    setFields(it, { pin: { x: +(it.x / W).toFixed(4), y: +(it.y / H).toFixed(4) }, pinBy: S.me || null, pinAt: new Date().toISOString() });
    SFX.play("pin");
    award("pin:" + it.id, 3, "pin", it.x, it.y);
    toast("Pinned here");
  } else if (d.it) openDrawer(d.it);
  else closeDrawer();
});
stage.addEventListener("pointercancel", () => { down = null; dragging = null; });
stage.addEventListener("pointerleave", e => { if (e.pointerType === "mouse" && !down) { hover = null; tip.hidden = true; drawTrace(); } });

function traceItem(e) { const r = trace.getBoundingClientRect(); return items[Math.max(0, Math.min(items.length - 1, Math.floor((e.clientX - r.left) / r.width * items.length)))]; }
trace.addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse" || !items.length) return;
  hover = traceItem(e); drawTrace();
  const sr = stage.getBoundingClientRect(), tr = trace.getBoundingClientRect();
  showTip(hover, e.clientX - sr.left, tr.top - sr.top - 4);
});
trace.addEventListener("pointerleave", () => { hover = null; tip.hidden = true; drawTrace(); });
trace.addEventListener("click", e => { if (items.length) openDrawer(traceItem(e)); });

// ---------- writes ----------
const queues = {};
function roomCol() { return S.db.collection(STORE.room(S.room)); }
function queue(docId, fn) {
  const p = (queues[docId] || Promise.resolve()).then(fn).catch(writeErr);
  queues[docId] = p; return p;
}
function writeErr(e) {
  const code = e && e.code;
  if (code === "invalid_argument") { S.writable = false; renderLegend(); renderNotice(); toast("You can read this chamber, but changes aren't saved for you"); }
  else if (code === "quota_exceeded") toast("The chamber is full. Delete a few bubbles first.");
  else if (code === "revoked" || code === "not_granted") toast("Access to this chamber changed");
  else toast("Couldn't save that. Check your connection.");
}
function setFields(it, patch) {
  Object.assign(it, patch); it.rt = radius(it);
  drawTrace(); forecast();
  if (S.local || !S.room) return;
  queue(it.id, () => roomCol().doc(it.id).update(patch));
}

// ---------- steam, ranks, tasks ----------
const LABELS = { vent: "vented", read: "read", told: "told", listen: "listened", gone: "let go", pin: "pinned", heard: "heard", join: "joined", share: "shared", run: "Pressure Run", task: "task done", reply: "replied", clear: "cleared the air" };
function countGot(prefix) { let n = 0; for (const k in P.got) if (k.startsWith(prefix)) n++; return n; }
function rankOf(steam) { let i = 0; while (i + 1 < RANKS.length && steam >= RANKS[i + 1][1]) i++; return i; }
function award(key, amount, kind, x, y) {
  if (P.got[key]) return false;
  P.got[key] = 1;
  if (amount > 0) gainSteam(amount, kind, x, y);
  else saveProgress();
  return true;
}
function gainSteam(amount, kind, x, y) {
  const before = rankOf(P.steam);
  P.steam += amount;
  floaters.push({ x: x ?? W / 2, y: y ?? H / 2, text: `+${amount} steam`, color: "#5fe3c4", life: 70 });
  const after = rankOf(P.steam);
  if (after > before) { rankUp(after); SFX.play("rank"); }
  checkTasks();
  renderRank(); saveProgress();
}
function checkTasks() {
  TASKS.forEach(tk => {
    if (!P.got["task:" + tk.k] && tk.count() >= tk.need) {
      P.got["task:" + tk.k] = 1;
      setTimeout(() => { toast(`Valve task done: ${tk.label}`); gainSteam(tk.reward, "task"); }, 600);
    }
  });
}
function rankUp(i) {
  const el = $("rankUp");
  el.hidden = false; el.innerHTML = `<small>Rank ${i + 1}</small><b>${esc(RANKS[i][0])}</b>`;
  el.style.animation = "none"; void el.offsetWidth; el.style.animation = "";
  for (let k = 0; k < 60; k++) {
    const a = Math.random() * 6.283, s = 2 + Math.random() * 6, f = Object.values(FEELS)[k % 5];
    particles.push({ x: W / 2, y: H * .4, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 70 + Math.random() * 40, max: 110, s: 2 + Math.random() * 3, rgb: f.rgb });
  }
  const unlocked = SKINS.find(s => s.rank === i + 1);
  if (unlocked) setTimeout(() => toast(`New chamber skin: ${unlocked.name}`), 3000);
  setTimeout(() => { el.hidden = true; }, 3100);
  pushPlayer();
}
function renderRank() {
  const i = rankOf(P.steam), lo = RANKS[i][1], hi = RANKS[i + 1] ? RANKS[i + 1][1] : lo;
  const frac = hi > lo ? (P.steam - lo) / (hi - lo) : 1;
  $("rankArc").setAttribute("stroke-dashoffset", String(62.8 * (1 - frac)));
  $("rankNum").textContent = String(i + 1);
  $("rankName").textContent = RANKS[i][0];
  if ($("rankSheet").hidden) return;
  $("rkArc").setAttribute("stroke-dashoffset", String(169.6 * (1 - frac)));
  $("rkNum").textContent = String(i + 1);
  $("rkName").textContent = RANKS[i][0];
  $("rkSteam").textContent = RANKS[i + 1] ? `${P.steam} steam · ${hi - P.steam} to ${RANKS[i + 1][0]}` : `${P.steam} steam · top rank`;
  $("ladder").innerHTML = RANKS.map((r, k) => `<span class="${k <= i ? "on" : ""}" title="${esc(r[0])}"></span>`).join("");
  $("tasks").innerHTML = TASKS.map(tk => {
    const done = !!P.got["task:" + tk.k], c = Math.min(tk.need, tk.count());
    return `<div class="task ${done ? "done" : ""}"><i>${done ? "✓" : ""}</i><span>${esc(tk.label)}</span><small>${done ? "+" + tk.reward : c + "/" + tk.need}</small></div>`;
  }).join("");
  const lv = $("levels"); lv.innerHTML = "";
  LEVELS.forEach((L, k) => {
    const n = k + 1, rec = P.runs[n], open = n === 1 || !!P.runs[n - 1];
    const b = document.createElement("button"); b.className = "lvl" + (open && !rec ? " next" : ""); b.disabled = !open;
    const stars = rec ? rec.stars : 0;
    b.innerHTML = `<b>${n}</b><span>${esc(L.name)}</span><small>${[1,2,3].map(s => s <= stars ? "★" : `<span class="off">★</span>`).join("")}</small>`;
    b.setAttribute("aria-label", `Level ${n}, ${L.name}${open ? "" : ", locked"}`);
    b.onclick = () => { closeSheets(); runIntro(n); };
    lv.appendChild(b);
  });
  const sk = $("skins"); sk.innerHTML = "";
  SKINS.forEach(s => {
    const b = document.createElement("button"); b.className = "skin" + (P.skin === s.k ? " on" : ""); b.disabled = i + 1 < s.rank;
    b.innerHTML = `<i style="background:${s.sw}"></i><span>${esc(s.name)}${i + 1 < s.rank ? " · R" + s.rank : ""}</span>`;
    b.onclick = () => { P.skin = s.k; saveProgress(); renderRank(); };
    sk.appendChild(b);
  });
}
let progT = null;
function saveProgress() {
  LS.set("progress", P);
  if (S.local || !S.db || !S.me) return;
  clearTimeout(progT);
  // your own progress: saved quietly; if it can't be saved it stays on this device
  progT = setTimeout(() => { const snap = JSON.parse(JSON.stringify(P)); S.db.doc(STORE.userProgress(S.me)).set(snap).catch(() => {}); }, 1200);
}
function cleanProgress(d) {
  const p = { steam: Math.max(0, Math.round(Number(d && d.steam) || 0)), got: {}, runs: {}, skin: "night" };
  if (d && d.got && typeof d.got === "object") for (const k in d.got) if (k.length < 120) p.got[k] = 1;
  if (d && d.runs && typeof d.runs === "object") for (const k in d.runs) { const s = Number(d.runs[k] && d.runs[k].stars); if (k >= 1 && k <= LEVELS.length && s >= 1 && s <= 3) p.runs[k] = { stars: s }; }
  if (d && SKINS.some(s => s.k === d.skin)) p.skin = d.skin;
  return p;
}
function pushPlayer() {
  if (S.local || !S.room || !S.me || !S.writable) return;
  const rank = rankOf(P.steam) + 1, cur = S.players[S.me];
  if (cur && cur.rank === rank) return;
  S.players[S.me] = { rank };
  queue("player", () => S.db.doc(STORE.playerDoc(S.room, S.me)).set({ uid: S.me, rank }));
}

// ---------- drawer ----------
const drawer = $("drawer");
// people words: relations and pronouns, plus any capitalised word that isn't the first in its sentence (likely a name)
const NAMES = /\b(mom|mum|mother|maa|dad|father|papa|sister|brother|grand\w*|aunty|uncle|friend|friends|flatmate\w*|roommate\w*|partner|boyfriend|girlfriend|colleague\w*|boss|(?<=\S\s+)[A-Z][a-z]{2,})\b/g;
const HOT = /\b(fraud|suffer|sucks|worst|lying|smug(?:ness)?|letdown|heartbroken|disgusting|angry|anger|cry|scared|scary|fear|shit|insult\w*|offend|booty call|stupidly|tragedy|hardened|lewd|unsolicited|indifferent|detachment|fickle|dissatisfied|pity|hate|unfair)\b/gi;
const SOFT = /\b(love|loved|happy|comfortable|comfort zone|nervous|crush|romantic|best|wow|welcoming|understanding|caring|chemistry|simple)\b/gi;
function highlight(text) {
  const sentences = text.match(/[^.?!]+[.?!]*\s*/g) || [text];
  return sentences.map(s => {
    const h = esc(s).replace(NAMES, '<span class="nm">$1</span>').replace(HOT, '<span class="hot">$1</span>').replace(SOFT, '<span class="soft">$1</span>');
    return /\?\s*$/.test(s) ? `<span class="q">${h}</span>` : h;
  }).join("");
}
function anatomy(it) {
  return [[(it.text.match(/\S+/g) || []).length, "words"], [(it.text.match(/\?/g) || []).length, "questions"],
          [(it.text.match(/\byou(r|rs|rself)?\b/gi) || []).length, "“you”"], [(it.text.match(HOT) || []).length, "heated"]];
}
async function nameOf(ids) {
  const out = {};
  ids = ids.filter(Boolean);
  if (S.user && ids.length) { try { const ps = await S.user.profiles(ids); ids.forEach(id => out[id] = ps[id]); } catch (e) {} }
  return out;
}
function openDrawer(it) {
  selected = it;
  if (!S.local && S.me && S.writable && it.status === "open" && authorOf(it) && authorOf(it) !== S.me && !autoToldDone.has(it.id)) {
    autoToldDone.add(it.id);
    setFields(it, { status: "said", toldBy: S.me, toldAt: new Date().toISOString(), queued: false });
    award("listen:" + it.id, it.heat * 6, "listen", it.x, it.y);
  }
  // replies that are new since you last opened this bubble get marked in the list,
  // then your look is recorded so the others can see you've read it
  freshOnOpen = new Set(newRepliesOf(it).map(r => r.id));
  ackSeen(it);
  // reading to the end counts once the text has been scrolled through (or fits)
  readArm = it.id; setTimeout(checkRead, 1500);
  renderDrawer();
  drawer.classList.add("open");
  drawTrace();
}
let readArm = null;
function checkRead() {
  const it = selected; if (!it || readArm !== it.id || !drawer.classList.contains("open")) return;
  const body = drawer.querySelector(".d-body");
  if (body.scrollHeight - body.clientHeight - body.scrollTop < 40) { readArm = null; award("read:" + it.id, 5, "read", it.x, it.y); }
}
drawer.querySelector(".d-body").addEventListener("scroll", () => { if (readArm) checkRead(); }, { passive: true });
async function renderDrawer() {
  const it = selected; if (!it) return;
  const f = FEELS[it.feel];
  $("dNum").textContent = "#" + (items.indexOf(it) + 1);
  const df = $("dFeel"); df.textContent = f.name; df.style.color = f.color;
  const dw = $("dWho"); dw.textContent = WHO[it.who]; dw.style.color = "#a99fbd";
  $("dTitle").textContent = it.title;
  $("dHeat").innerHTML = [1,2,3,4,5].map(i => `<span style="${i <= it.heat ? "background:" + f.color : ""}"></span>`).join("");
  $("dHeatLbl").textContent = HEATS[it.heat - 1];
  // the author can correct the guessed tags
  const ownTags = canChange() && isMine(it), tp = $("dTags");
  df.disabled = dw.disabled = !ownTags;
  df.title = dw.title = ownTags ? "Change tags" : "";
  $("dTagBtn").hidden = !ownTags;
  if (tagsFor !== it.id || !ownTags) { tagsFor = it.id; tp.hidden = true; }
  if (!tp.hidden) tp.innerHTML = tagPicker(it) + `<p class="note">The page guessed these from your words. Only you, as the author, can change them. The bubble moves to its new group.</p>`;
  $("dTagBtn").setAttribute("aria-expanded", String(!tp.hidden));
  $("dTagBtn").textContent = tp.hidden ? "Edit tags" : "Done";
  $("dText").innerHTML = highlight(it.text);
  // the author can rewrite the title and text; other people only read it
  const ownText = canChange() && isMine(it);
  if (editingText && (editingText !== it.id || !ownText)) editingText = null;
  const editing = editingText === it.id;
  $("dEdit").hidden = !ownText || editing;
  $("dEditBox").hidden = !editing;
  ["dTitle", "dText", "dAnat"].forEach(id => $(id).hidden = editing);
  drawer.querySelector(".d-body .key").hidden = editing;
  $("dAnat").innerHTML = anatomy(it).map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join("");
  $("dUnsaid").classList.toggle("on", it.status === "open");
  $("dSaid").classList.toggle("on", it.status === "said");
  $("dLet").classList.toggle("on", it.status === "gone");
  // only the person who wrote a bubble decides what state it is in
  const own = canChange() && isMine(it);
  ["dUnsaid", "dSaid", "dLet"].forEach(id => { $(id).hidden = !own; $(id).disabled = false; });
  renderReplies(it);
  const q = $("dQueue"); q.classList.toggle("on", it.queued); q.textContent = it.queued ? "On tell list" : "Tell list";
  q.hidden = !(canChange() && isMine(it) && it.status === "open");
  $("dUnpin").hidden = !(it.pin && canMove(it));
  const del = $("dDel"); del.hidden = !(canChange() && (S.local || isRoomOwner() || authorOf(it) === S.me));
  if (del.dataset.for !== it.id) { del.classList.remove("arm"); del.textContent = "Delete"; del.dataset.for = it.id; }
  const meta = $("dMeta");
  const by = authorOf(it);
  const seenIds = Object.keys(it.seen).filter(u => u !== by);
  const names = S.local ? {} : await nameOf([by, it.toldBy, it.statusBy, ...seenIds]);
  if (selected !== it) return;
  const who = id => !id ? "" : S.local ? localName(id).toLowerCase() : id === S.me ? "you" : ((names[id] && names[id].name) || "someone");
  const lines = [];
  if (by || it.created) lines.push(`<span>Added${by ? " by " + esc(who(by)) : ""}${it.created ? " · " + esc(fmtDate(it.created)) : ""}</span>`);
  if (it.status === "said" && it.toldBy) lines.push(`<span class="told">Told · read by ${esc(who(it.toldBy))}${it.toldAt ? " on " + esc(fmtDate(it.toldAt)) : ""}</span>`);
  if (it.status === "cleared") lines.push(`<span class="told">Cleared${it.clearedAt ? " on " + esc(fmtDate(it.clearedAt)) : ""} · the misunderstanding burst</span>`);
  if (it.status === "gone" && it.statusAt) lines.push(`<span>Let go${it.statusBy ? " by " + esc(who(it.statusBy)) : ""} on ${esc(fmtDate(it.statusAt))}</span>`);
  seenIds.sort((a, b) => it.seen[b].localeCompare(it.seen[a])).forEach(u => lines.push(`<span>Seen by ${esc(who(u))} · ${esc(ago(it.seen[u]))}</span>`));
  if (it.queued) lines.push(`<span class="told">On your tell list</span>`);
  if (it.pin) lines.push(`<span>Pinned in place</span>`);
  if (it.editedAt) lines.push(`<span>Edited${it.editedBy && it.editedBy !== by ? " by " + esc(who(it.editedBy)) : ""} · ${esc(ago(it.editedAt))}</span>`);
  meta.innerHTML = lines.join("");
  meta.hidden = !lines.length;
}
function closeDrawer() { drawer.classList.remove("open"); selected = null; readArm = null; editingText = null; drawTrace(); }
let editingText = null;
$("dEdit").onclick = () => {
  const it = selected; if (!it || !(canChange() && isMine(it))) return;
  editingText = it.id;
  $("dEditTitle").value = it.title; $("dEditText").value = it.text;
  renderDrawer();
  drawer.querySelector(".d-body").scrollTop = 0;
  setTimeout(() => { const t = $("dEditText"); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }, 50);
};
$("dEditCancel").onclick = () => { editingText = null; renderDrawer(); };
$("dEditSave").onclick = () => {
  const it = selected; if (!it || !(canChange() && isMine(it))) return;
  const text = $("dEditText").value.trim().slice(0, 10000);
  let title = $("dEditTitle").value.trim().slice(0, 140);
  if (!text) { toast("A bubble needs some words. To remove it, use Delete."); return; }
  if (!title) { const first = text.split(/(?<=[.?!])\s|\n/)[0]; title = first.length > 48 ? first.slice(0, 46).trim() + "…" : first; }
  editingText = null;
  if (title === it.title && text === it.text) { renderDrawer(); return; }
  const iso = new Date().toISOString();
  setFields(it, { title, text, editedBy: S.me || null, editedAt: iso });
  renderDrawer(); renderActivity(); SFX.play("soft");
  toast("Bubble updated");
};
function setStatus(st) {
  const it = selected; if (!it || it.status === st) return;
  if (!isMine(it)) return;
  if (st === "gone") { burst(it, 40); SFX.play("pop", it.heat); }
  else SFX.play("click");
  const patch = { status: st, statusBy: S.me || null, statusAt: new Date().toISOString() };
  if (st === "said" && !it.toldBy) { patch.toldBy = S.me || null; patch.toldAt = patch.statusAt; }
  if (st !== "open") patch.queued = false;
  setFields(it, patch); renderDrawer();
  if (isMine(it)) {
    if (st === "said") award("told:" + it.id, it.heat * 8, "told", it.x, it.y);
    if (st === "gone") award("gone:" + it.id, it.heat * 12, "gone", it.x, it.y);
  }
  toast(st === "gone" ? "Released. It's floating off." : st === "said" ? "Marked told" : "Back to untold");
}
function burst(it, n, rgb) {
  const col = rgb || FEELS[it.feel].rgb;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, s = 1 + Math.random() * 4;
    particles.push({ x: it.x, y: it.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 50 + Math.random() * 40, max: 90, s: 1 + Math.random() * 2.5, rgb: col });
  }
}
$("dClose").onclick = closeDrawer;
$("dUnsaid").onclick = () => setStatus("open");
$("dSaid").onclick = () => setStatus("said");
$("dLet").onclick = () => setStatus("gone");
$("dQueue").onclick = () => { if (selected) { setFields(selected, { queued: !selected.queued }); renderDrawer(); toast(selected.queued ? "Added to your tell list" : "Removed from your tell list"); } };
// ---------- retagging ----------
let tagsFor = null;
function toggleTags() {
  const it = selected; if (!it || !(canChange() && isMine(it))) return;
  $("dTags").hidden = !$("dTags").hidden; renderDrawer();
}
$("dFeel").onclick = toggleTags; $("dWho").onclick = toggleTags; $("dTagBtn").onclick = toggleTags;
$("dTags").addEventListener("click", e => {
  const b = e.target.closest("button[data-k]"), it = selected;
  if (!b || !it || !(canChange() && isMine(it))) return;
  const k = b.dataset.k, v = k === "heat" ? Number(b.dataset.v) : b.dataset.v;
  if (it[k] === v) return;
  setFields(it, { [k]: v, tagBy: S.me || null, tagAt: new Date().toISOString() });
  renderDrawer(); renderLegend(); SFX.play("click");
  toast("Retagged: " + tagText(it));
});

// ---------- replies: two-way ----------
const ago = iso => { const t = Date.parse(iso); if (!t) return ""; const s = (Date.now() - t) / 1000;
  if (s < 60) return "just now"; if (s < 3600) return Math.floor(s / 60) + " min ago"; if (s < 86400) return Math.floor(s / 3600) + " h ago";
  if (s < 604800) return Math.floor(s / 86400) + " d ago"; return fmtDate(iso); };
const meId = () => S.local ? "me" : S.me;
const localName = id => id === "me" ? "You" : "Your friend";
let rtype = "hear";
function setRtype(t) {
  rtype = t;
  document.querySelectorAll("#rtypes button").forEach(b => b.setAttribute("aria-pressed", b.dataset.t === t ? "true" : "false"));
  $("replyIn").placeholder = t === "clarify" ? "What was really going on, from your side?" : t === "side" ? "How it looked from where you stand" : "Let them know it landed";
}
document.querySelectorAll("#rtypes button").forEach(b => b.onclick = () => setRtype(b.dataset.t));
$("replyIn").addEventListener("input", () => { $("replySend").disabled = !$("replyIn").value.trim(); });
let replyFor = null, editingReply = null, editType = "hear", freshOnOpen = new Set();
// edit a reply you sent, its words and its kind (until the author has decided on it)
$("dReplies").addEventListener("click", e => {
  const b = e.target.closest("button[data-act]"), it = selected; if (!b || !it) return;
  const r = repliesOf(it).find(x => x.id === b.dataset.id); if (!r || r.by !== meId() || r.resolved || !canChange()) return;
  if (b.dataset.act === "edit") { editingReply = r.id; editType = r.type; renderReplies(it); return; }
  if (b.dataset.act === "cancel") { editingReply = null; renderReplies(it); return; }
  if (b.dataset.act === "type") { editType = b.dataset.t; renderReplies(it); return; }
  const text = (b.closest(".reply").querySelector(".redit-in").value || "").trim().slice(0, 1000);
  const type = RTYPES[editType] && !(editType === "clarify" && isMine(it)) ? editType : r.type;
  editingReply = null;
  if (!text) { toast("A reply can't be empty"); renderReplies(it); return; }
  if (text !== r.text || type !== r.type) {
    const iso = new Date().toISOString();
    r.text = text; r.type = type; r.editedAt = iso;
    if (!S.local) queue(r.id, () => roomCol().doc(r.id).update({ text, type, editedAt: iso }));
    SFX.play("soft"); toast(type === "clarify" ? "Reply updated. They'll decide whether it bursts." : "Reply updated");
    renderActivity();
  }
  renderReplies(it);
});
async function renderReplies(it) {
  const rs = repliesOf(it), mine = isMine(it), me = meId();
  const names = S.local ? {} : await nameOf([...new Set([...rs.map(r => r.by), authorOf(it), ...people()])]);
  if (selected !== it) return;
  const who = id => S.local ? localName(id) : id === S.me ? "You" : ((names[id] && names[id].name) || "Someone");
  // read receipt under your own replies: who has seen it, and who hasn't yet
  const receipt = r => {
    if (r.by !== me) return "";
    const s = replySeen(it, r); if (!s.others.length) return "";
    const nm = u => esc(S.local ? localName(u).toLowerCase() : who(u));
    if (!s.unseen.length) return `<span class="rseen yes">✓✓ Seen by ${s.seenBy.map(nm).join(", ")} · ${esc(ago(it.seen[s.seenBy[0]]))}</span>`;
    return `<span class="rseen no">○ Not seen yet by ${s.unseen.map(nm).join(", ")}</span>`;
  };
  $("dRepliesHead").textContent = rs.length ? `Replies · ${rs.length}` : "Replies";
  if (replyFor !== it.id) editingReply = null;
  const prevEd = $("dReplies").querySelector(".redit-in"), keepText = prevEd && editingReply ? prevEd.value : null;
  $("dReplies").innerHTML = rs.map(r => {
    const canEdit = r.by === me && canChange() && !r.resolved;
    const body = editingReply === r.id && canEdit
      ? `<div class="rtypes" role="group" aria-label="Kind of reply">${Object.keys(RTYPES).filter(k => !(k === "clarify" && mine)).map(k =>
          `<button type="button" data-act="type" data-t="${k}" data-id="${esc(r.id)}" aria-pressed="${k === editType}">${esc(RTYPES[k])}</button>`).join("")}</div><textarea class="redit-in" maxlength="1000" aria-label="Edit your reply">${esc(r.text)}</textarea><div class="btnrow"><button type="button" class="pill" data-act="cancel" data-id="${esc(r.id)}">Cancel</button><button type="button" class="primary" data-act="save" data-id="${esc(r.id)}">Save</button></div>`
      : `<p>${esc(r.text)}</p>`;
    const fresh = freshOnOpen.has(r.id);
    return `<div class="reply${r.by === me ? " mine" : ""}${fresh ? " fresh" : ""}"><div class="rh"><b>${esc(who(r.by))}</b><span class="rtag ${r.type}">${esc(RTYPES[r.type])}</span><span>${esc(ago(r.at))}${r.editedAt ? " · edited" : ""}</span>${fresh ? '<span class="newtag">New</span>' : ""}${
      canEdit && editingReply !== r.id ? `<button type="button" class="redit" data-act="edit" data-id="${esc(r.id)}">Edit</button>` : ""}</div>${body}${receipt(r)}${
      r.resolved ? `<span class="res">${r.resolved === "burst" ? "Burst · this cleared it up" : "Still felt · it didn't change how it feels"}</span>` : ""}</div>`;
  }).join("");
  const ed = $("dReplies").querySelector(".redit-in");
  if (ed && keepText != null) ed.value = keepText;
  if (ed && document.activeElement !== ed) { ed.focus(); ed.setSelectionRange(ed.value.length, ed.value.length); }
  // the author decides whether a "not what you think" lands
  const pc = pendingClarify(it), ban = $("dBanner");
  if (pc && mine && canChange()) {
    ban.innerHTML = `<p><b>${esc(who(pc.by))}</b> says it's not what you think. Read their side. Does it change how this feels?</p><div class="btnrow"><button class="primary" type="button" id="bBurst">Burst it</button><button class="pill" type="button" id="bKeep">Still feel it</button></div>`;
    ban.hidden = false;
    $("bBurst").onclick = () => resolveClarify("burst");
    $("bKeep").onclick = () => resolveClarify("kept");
  } else if (pc && !mine) {
    ban.innerHTML = `<p>Waiting for ${esc(who(authorOf(it)) === "Someone" ? "them" : who(authorOf(it)))} to decide whether your side bursts this one.</p>`;
    ban.hidden = false;
  } else ban.hidden = true;
  // reply form: anyone who can write; the author can't send "not what you think" to themself
  const form = $("replyForm");
  form.hidden = !canChange() || it.status === "cleared";
  const cb = document.querySelector('#rtypes button[data-t="clarify"]');
  cb.hidden = mine;
  if (replyFor !== it.id) { replyFor = it.id; $("replyIn").value = ""; $("replySend").disabled = true; setRtype(mine ? "side" : "hear"); }
  else if (mine && rtype === "clarify") setRtype("side");
}
function addReply(r) {
  const arr = S.replies.get(r.bubble) || [];
  if (!arr.some(x => x.id === r.id)) arr.push(r);
  arr.sort((a, b) => a.at.localeCompare(b.at));
  S.replies.set(r.bubble, arr);
}
$("replyForm").addEventListener("submit", e => {
  e.preventDefault();
  const it = selected, text = $("replyIn").value.trim();
  if (!it || !text || !canChange()) return;
  const type = isMine(it) && rtype === "clarify" ? "side" : rtype;
  const id = STORE.replyPrefix + it.id + "-" + newCode().slice(0, 6).toLowerCase();
  const body = { bubble: it.id, by: meId(), type, text: text.slice(0, 1000), at: new Date().toISOString() };
  addReply(cleanReply(body, id));
  if (!S.local) queue(id, () => roomCol().doc(id).set(body));
  $("replyIn").value = ""; $("replySend").disabled = true;
  SFX.play("soft");
  award("reply:" + id, 8, "reply", it.x, it.y);
  renderReplies(it); renderActivity();
  toast(type === "clarify" ? "Sent. They'll decide whether it bursts." : "Reply sent");
});
function resolveClarify(how) {
  const it = selected; if (!it || !isMine(it)) return;
  const r = pendingClarify(it); if (!r) return;
  const iso = new Date().toISOString();
  r.resolved = how; r.resolvedAt = iso;
  if (!S.local) queue(r.id, () => roomCol().doc(r.id).update({ resolved: how, resolvedAt: iso }));
  if (how === "burst") {
    burst(it, 90, [255, 244, 190]); burst(it, 50); SFX.play("clear");
    setFields(it, { status: "cleared", clearedBy: r.id, clearedAt: iso, statusBy: S.me || null, statusAt: iso, queued: false });
    award("clear:" + it.id, it.heat * 10, "clear", it.x, it.y);
    toast("Burst. That one's cleared.");
  } else { SFX.play("keep"); toast("Kept. It still counts, and they'll see that."); }
  renderDrawer(); renderActivity();
}

// ---------- activity: who read or did something ----------
function buildActivity() {
  const me = meId(), ev = [];
  for (const it of items) {
    const a = authorOf(it) || (S.local ? "me" : null);
    if (it.author && it.created) ev.push({ k: "v" + it.id, by: it.author, at: it.created, verb: "vented", it });
    for (const u in it.seen) if (u !== a) ev.push({ k: "s" + it.id + u + it.seen[u], by: u, at: it.seen[u], verb: "read", it });
    if (it.toldBy && it.toldAt && it.toldBy !== a && !it.seen[it.toldBy]) ev.push({ k: "t" + it.id, by: it.toldBy, at: it.toldAt, verb: "read", it });
    if (it.statusBy && it.statusAt) {
      const verb = { said: "marked as told", gone: "let go of", cleared: "burst", open: "moved back to untold" }[it.status];
      if (verb) ev.push({ k: "st" + it.id + it.statusAt, by: it.statusBy, at: it.statusAt, verb, it });
    }
    if (it.editedBy && it.editedAt) ev.push({ k: "e" + it.id + it.editedAt, by: it.editedBy, at: it.editedAt, verb: "edited", it });
    if (it.tagBy && it.tagAt) ev.push({ k: "g" + it.id + it.tagAt, by: it.tagBy, at: it.tagAt, verb: "retagged", extra: "as " + tagText(it), it });
    if (it.pinBy && it.pinAt && it.pin) ev.push({ k: "p" + it.id + it.pinAt, by: it.pinBy, at: it.pinAt, verb: "pinned", it });
    for (const r of repliesOf(it)) {
      ev.push({ k: "r" + r.id, by: r.by, at: r.at, it, verb: r.type === "clarify" ? "said it's not what you think on" : r.type === "side" ? "gave their side on" : "said “I hear you” to" });
      if (r.resolved === "kept" && r.resolvedAt) ev.push({ k: "k" + r.id, by: a, at: r.resolvedAt, verb: "still feels", it });
    }
  }
  return ev.filter(e => e.by && e.by !== me && e.at).sort((x, y) => y.at.localeCompare(x.at)).slice(0, 150);
}
// each activity is checked off on its own; the list remembers which ones you've seen
let actKnown = null, checked = new Set(), actFilter = "new", checkSaveT = null;
const feedKey = () => "checked-" + (S.local ? "local" : S.room || "none");
const hashKey = k => { let h = 5381; for (let i = 0; i < k.length; i++) h = (h * 33 ^ k.charCodeAt(i)) >>> 0; return h.toString(36); };
function loadFeed() {
  actKnown = null; actFilter = "new"; loadOpened();
  checked = new Set(LS.get(feedKey(), []).filter(x => typeof x === "string"));
  if (S.local || !S.room || !S.db) return;
  const room = S.room;
  S.db.doc(STORE.userFeed(S.me, room)).get().then(d => {
    if (S.room !== room || !d.exists) return;
    const k = d.data().k; if (Array.isArray(k)) k.forEach(x => typeof x === "string" && checked.add(x));
    renderActivity();
  }).catch(() => {});
}
function saveChecked() {
  const arr = [...checked].slice(-600);
  LS.set(feedKey(), arr);
  if (S.local || !S.room || !S.db) return;
  const room = S.room;
  clearTimeout(checkSaveT);
  checkSaveT = setTimeout(() => S.db.doc(STORE.userFeed(S.me, room)).set({ k: arr }).catch(() => {}), 1200);
}
const isChecked = e => checked.has(hashKey(e.k));
function setChecked(list, on) { list.forEach(e => on ? checked.add(hashKey(e.k)) : checked.delete(hashKey(e.k))); saveChecked(); renderActivity(); }
async function renderActivity() {
  const ev = buildActivity();
  if (actKnown === null) actKnown = new Set(ev.map(e => e.k));
  else {
    const fresh = ev.filter(e => !actKnown.has(e.k));
    fresh.forEach(e => actKnown.add(e.k));
    if (fresh.length && S.mode !== "run") {
      SFX.play("ping");
      const e = fresh[0], ps = S.local ? {} : await nameOf([e.by]);
      const n = S.local ? localName(e.by) : (ps[e.by] && ps[e.by].name) || "Someone";
      toast(`${n} ${e.verb} “${e.it.title.slice(0, 40)}”${fresh.length > 1 ? ` (+${fresh.length - 1} more)` : ""}`);
    }
  }
  const todo = ev.filter(e => !isChecked(e)), done = ev.length - todo.length;
  const sheet = $("actSheet");
  if (!sheet.hidden) {
    $("actSum").innerHTML = ev.length ? `<b>${todo.length}</b> to check · ${done} checked` : "";
    $("actNew").textContent = `To check (${todo.length})`; $("actAll").textContent = `All (${ev.length})`;
    $("actNew").setAttribute("aria-pressed", String(actFilter === "new")); $("actAll").setAttribute("aria-pressed", String(actFilter === "all"));
    $("actMarkAll").hidden = !todo.length;
    $("actTools").hidden = !ev.length;
    const shown = actFilter === "new" ? todo : ev;
    const names = S.local ? {} : await nameOf([...new Set(shown.map(e => e.by))]);
    const list = $("actList"); list.innerHTML = "";
    if (!ev.length) list.innerHTML = `<p class="help">Nothing yet. When someone reads, replies to or changes a bubble, it shows up here.</p>`;
    else if (!shown.length) list.innerHTML = `<p class="help">All caught up. Everything here is checked. Switch to All to see it again.</p>`;
    shown.forEach(e => {
      const p = names[e.by] || {}, ok = isChecked(e);
      const row = document.createElement("div"); row.className = "actrow" + (ok ? " done" : "");
      const b = document.createElement("button"); b.className = "act" + (ok ? "" : " new");
      const av = p.avatarUrl ? `<img src="${esc(p.avatarUrl)}" alt="">` : `<em class="av">${esc((S.local ? localName(e.by) : p.name || "?").slice(0, 1))}</em>`;
      const nm = S.local ? localName(e.by) : p.name || "Someone";
      const yours = authorOf(e.it) === meId() || (S.local && !e.it.author);
      b.innerHTML = `${av}<div><span><b>${esc(nm)}</b> ${esc(e.verb)} <span class="q">“${esc(e.it.title)}”</span>${e.extra ? " " + esc(e.extra) : ""}</span><small>${esc(ago(e.at))}${yours ? ' · <span class="yours">your bubble</span>' : ""}</small></div>`;
      // opening one checks only that one
      b.onclick = () => { const it = items.find(x => x.id === e.it.id); setChecked([e], true); closeSheets(); if (it) openDrawer(it); };
      const tk = document.createElement("button"); tk.className = "tick"; tk.setAttribute("aria-pressed", String(ok));
      tk.setAttribute("aria-label", ok ? "Mark as not checked" : "Mark as checked"); tk.title = ok ? "Checked · tap to undo" : "Mark checked";
      tk.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      tk.onclick = () => { setChecked([e], !ok); SFX.play("click"); };
      row.append(b, tk); list.appendChild(row);
    });
  }
  const badge = $("actBadge");
  badge.hidden = !todo.length; badge.textContent = todo.length > 9 ? "9+" : String(todo.length);
}
$("actNew").onclick = () => { actFilter = "new"; renderActivity(); };
$("actAll").onclick = () => { actFilter = "all"; renderActivity(); };
$("actMarkAll").onclick = () => { setChecked(buildActivity().filter(e => !isChecked(e)), true); toast("All marked as checked"); };
$("dUnpin").onclick = () => { if (selected) { setFields(selected, { pin: null }); renderDrawer(); toast("Unpinned"); } };
$("dDel").onclick = e => {
  const b = e.currentTarget, it = selected; if (!it) return;
  if (!b.classList.contains("arm")) { b.classList.add("arm"); b.textContent = "Tap again to delete"; return; }
  burst(it, 30); SFX.play("pop", it.heat); closeDrawer();
  if (S.local) { items.splice(items.indexOf(it), 1); drawTrace(); forecast(); renderNotice(); }
  else queue(it.id, () => roomCol().doc(it.id).delete());
  toast("Deleted");
};

// ---------- lens buttons ----------
function setLens(l) {
  lens = l; LS.set("lens", l);
  document.querySelectorAll(".lens button[data-lens]").forEach(x => x.setAttribute("aria-pressed", x.dataset.lens === l ? "true" : "false"));
  layout();
}
document.querySelectorAll(".lens button[data-lens]").forEach(b => b.addEventListener("click", () => {
  setLens(b.dataset.lens);
  if (lens === "free" && MOTION[motion].k) items.forEach(it => { it.vx += (Math.random() - .5) * 10; it.vy += (Math.random() - .5) * 10; });
}));
function setMotion(m) {
  motion = m; LS.set("motion", m);
  const b = $("motionBtn"); b.dataset.m = m; $("motionLbl").textContent = MOTION[m].label;
  b.title = `Motion: ${MOTION[m].label}. ${MOTION[m].help} Tap to change.`;
}
$("motionBtn").onclick = () => {
  const order = ["lively", "calm", "still"];
  setMotion(order[(order.indexOf(motion) + 1) % order.length]);
  SFX.play("click");
  toast(`Motion: ${MOTION[motion].label}. ${MOTION[motion].help}`);
};
setMotion(motion);

// ---------- composer ----------
const composer = $("composer"), vent = $("vent");
const LEX = {
  F: /\b(angry|anger|hate|sucks|stupid|fraud|lying|liar|annoy\w*|furious|worst|unfair|smug|rude|seriously|ugh|wtf|shit|damn|fed up|bullshit|irritat\w*)\b/gi,
  A: /\b(hurt|sad|cry|cried|crying|alone|lonely|heartbroken|miss|missing|ignored|never ask|tired|scared|afraid|broken|empty|numb|disappointed)\b/gi,
  W: /\b(love|loved|happy|cute|grateful|sweet|fun|laughed|lol|best|adore|warm|wow|beautiful|enjoy\w*|glad)\b/gi,
  Q: /\b(why|how come|wonder|curious|what if|theory|maybe|think|idea|interesting|bizarre)\b|\?/gi
};
function analyse(text) {
  const words = (text.match(/\S+/g) || []).length;
  const letters = (text.match(/[A-Za-z]/g) || []).length;
  const caps = letters ? (text.match(/[A-Z]/g) || []).length / letters : 0;
  const bangs = (text.match(/!/g) || []).length;
  const scores = {};
  for (const k in LEX) scores[k] = (text.match(LEX[k]) || []).length;
  let feel = "C", best = 0;
  for (const k in scores) if (scores[k] > best) { best = scores[k]; feel = k; }
  let p = Math.min(1, words / 140) * .35 + Math.max(0, caps - .08) * 1.2 + Math.min(.3, bangs * .06) + Math.min(.35, (scores.F + scores.A) * .07);
  p = Math.max(0, Math.min(1, p));
  let who = "me";
  if (/\b(he|him|his|she|her|they|them|partner|boyfriend|girlfriend|you|your)\b/i.test(text)) who = "ak";
  else if (/\b(mom|mother|maa|father|dad|papa|grand\w*|home|aunty|parents|family)\b/i.test(text)) who = "ho";
  else if (/\b(flight|airport|trip|lounge|train|travel\w*|hotel|luggage)\b/i.test(text)) who = "tr";
  else if (/\b(friend|friends|flatmate\w*|roommate\w*|colleague\w*)\b/i.test(text)) who = "fr";
  else if (/\b(society|women|men|girls|boys|people|everyone)\b/i.test(text)) who = "so";
  else if (/\b(news|match|club|government|election|cwg|world)\b/i.test(text)) who = "wo";
  return { p, feel, who, heat: Math.max(1, Math.min(5, Math.ceil(p * 5) || 1)), words };
}
// tags you correct before release win over the guess
let tagOv = {};
const ventTags = a => ({ feel: tagOv.feel || a.feel, who: tagOv.who || a.who, heat: tagOv.heat || a.heat });
function updateGauge() {
  const a = analyse(vent.value);
  if (!vent.value.trim()) { tagOv = {}; $("cTags").hidden = true; }
  const t = ventTags(a);
  pressure = vent.value.trim() ? a.p : 0;
  $("gNeedle").setAttribute("transform", `rotate(${-90 + pressure * 180} 75 80)`);
  $("gArc").setAttribute("stroke-dashoffset", String(188.5 * (1 - pressure)));
  $("gArc").setAttribute("stroke", FEELS[t.feel].color);
  $("gVal").textContent = Math.round(pressure * 100) + " kPa";
  const fixed = Object.keys(tagOv).length;
  $("detect").innerHTML = vent.value.trim()
    ? `<button type="button" class="chip" data-open style="color:${FEELS[t.feel].color}">${FEELS[t.feel].name}</button><button type="button" class="chip" data-open style="color:#a99fbd">${esc(WHO[t.who])}</button><button type="button" class="chip" data-open style="color:#a99fbd">${HEATS[t.heat - 1]}</button><small>${fixed ? "set by you" : "guessed · tap to correct"}</small>` : "";
  if (!$("cTags").hidden) $("cTags").innerHTML = tagPicker(t) + (fixed ? `<button type="button" data-reset style="align-self:flex-start">Go back to the guess</button>` : "");
  $("release").disabled = !vent.value.trim() || !canChange();
  if (!reduce) {
    const s = pressure * pressure * 3;
    $("stageWrap").style.transform = s > .2 ? `translate(${(Math.random() - .5) * s}px, ${(Math.random() - .5) * s}px)` : "";
  }
  LS.set("draft", vent.value);
  return a;
}
vent.value = LS.get("draft", "");
vent.addEventListener("input", updateGauge);
function renderSnd() { const b = $("sndBtn"); b.setAttribute("aria-pressed", String(SFX.on)); b.title = SFX.on ? "Sound on" : "Sound off"; }
$("sndBtn").onclick = () => { SFX.set(!SFX.on); renderSnd(); toast(SFX.on ? "Sound on" : "Sound off"); };
renderSnd();
$("detect").addEventListener("click", e => { if (e.target.closest("[data-open]")) { $("cTags").hidden = !$("cTags").hidden; updateGauge(); } });
$("cTags").addEventListener("click", e => {
  if (e.target.closest("[data-reset]")) { tagOv = {}; updateGauge(); return; }
  const b = e.target.closest("button[data-k]"); if (!b) return;
  tagOv[b.dataset.k] = b.dataset.k === "heat" ? Number(b.dataset.v) : b.dataset.v;
  updateGauge();
});
function openComposer() {
  if (!canChange()) { toast("This chamber is read-only for you"); return; }
  closeDrawer(); closeSheets(); composer.classList.add("open"); updateGauge(); setTimeout(() => vent.focus(), 150);
}
function closeComposer() { composer.classList.remove("open"); pressure = 0; $("stageWrap").style.transform = ""; }
$("ventBtn").onclick = openComposer;
$("cClose").onclick = closeComposer;
composer.addEventListener("submit", e => {
  e.preventDefault();
  const text = vent.value.trim(); if (!text || !canChange()) return;
  const a = Object.assign(analyse(text), ventTags(analyse(text)));
  tagOv = {}; $("cTags").hidden = true;
  SFX.play("release");
  const first = text.split(/(?<=[.?!])\s|\n/)[0];
  const title = first.length > 48 ? first.slice(0, 46).trim() + "…" : first;
  const id = STORE.bubblePrefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const body = { feel: a.feel, who: a.who, heat: a.heat, status: "open", title, text, author: S.me, order: Date.now(), created: new Date().toISOString(), pin: null, toldBy: null, toldAt: null, queued: false };
  vent.value = ""; LS.set("draft", "");
  closeComposer(); updateGauge(); pressure = 0;
  toast(`Released at ${Math.round(a.p * 100)} kPa · ${FEELS[a.feel].name}`);
  award("vent:" + id, a.heat * 10, "vent", W / 2, H - 40);
  if (S.local) {
    const it = clean(body, id); initBody(it, W / 2, H - 20); it.vy = -18 - it.heat * 3; it.r = 2; burst(it, 24 + it.heat * 8);
    items.push(it); drawTrace(); forecast(); renderNotice();
  } else {
    spawnIds.add(id);
    queue(id, () => roomCol().doc(id).set(body));
  }
});

// ---------- Pressure Run ----------
const runCard = $("runCard"), peek = $("peek");
function runRadius(b) { return (9 + b.heat * 3) * SCALE * (W < 720 ? 1.15 : 1); }
function valveZones() {
  const h = Math.max(58, 70 * SCALE), w = W / 3;
  return VALVES.map((v, i) => Object.assign({}, v, { x: i * w, y: H - h, w, h }));
}
function buildPool(L) {
  const mine = items.filter(it => it.status === "open" && isMine(it)).map(it => ({ src: it, feel: it.feel, heat: it.heat, title: it.title, text: it.text, who: it.who }));
  const practice = PRACTICE.map(p => ({ src: null, feel: p[0], heat: p[1], title: p[2], text: p[2], who: "me", practice: true }));
  const need = L.goal.n + 8;
  const pool = [];
  const want = L.mix ? Object.keys(L.mix)[0] : null;
  const pickFrom = (arr, f) => shuffle(arr.filter(x => !f || x.feel === f));
  if (want) {
    const nWant = Math.ceil(need * L.mix[want]);
    pool.push(...pickFrom(mine, want).slice(0, nWant));
    while (pool.filter(x => x.feel === want).length < nWant) pool.push(...pickFrom(practice, want).slice(0, nWant - pool.filter(x => x.feel === want).length));
  }
  const rest = shuffle(mine.filter(x => !pool.includes(x)));
  while (pool.length < need && rest.length) pool.push(rest.pop());
  while (pool.length < need) pool.push(...shuffle(practice.slice()).slice(0, need - pool.length));
  return shuffle(pool);
}
function runIntro(n) {
  closeDrawer(); closeSheets(); closeComposer();
  enterRunMode();
  const L = LEVELS[n - 1];
  R = { n, L, items: [], queue: [], p: 0, peak: 0, sorted: [], escaped: 0, time: 0, spawnT: 0, over: true, holds: 0, uid: 0 };
  const mineCount = items.filter(it => it.status === "open" && isMine(it)).length;
  runCard.hidden = false;
  runCard.innerHTML = `<span class="eyebrow">Pressure Run · Level ${n} of ${LEVELS.length}</span><h2>${esc(L.name)}</h2>
    <div class="goalbox"><span>Goal</span><b>${esc(goalText(L))}${L.time ? ` in ${L.time} seconds` : ""}</b><small>before the gauge on the right reaches 100 kPa</small></div>
    ${n > 1 ? `<div class="rulebox"><span>New this level</span><p>${esc(L.rule)}</p></div>` : ""}
    <details class="howto"${n === 1 || !P.got["howto:seen"] ? " open" : ""}><summary>How to play</summary>${HOWTO}</details>
    <p class="help">${mineCount ? `Your own untold bubbles drift in, mixed with practice ones. Nothing in your chamber changes unless you choose "Apply" at the end.` : `You'll play with practice bubbles. Vent a few things to play with your own.`}</p>
    <div class="btnrow"><button class="pill" id="rcBack">Back to chamber</button><button class="primary hot" id="rcStart">Start</button></div>`;
  P.got["howto:seen"] = 1;
  $("rcBack").onclick = exitRun;
  $("rcStart").onclick = () => startRun(n);
  hudUpdate(true);
}
const HOWTO = `<ol class="steps">
  <li><b>Bubbles drop in from the top.</b> While they float, the pressure gauge on the right keeps rising. Hotter bubbles push it up faster.</li>
  <li><b>Tap a bubble</b> (don't drag) to read what it says.</li>
  <li><b>Drag it down onto a valve</b> on the floor:
    <span class="valves"><span style="--c:#5fe3c4">TELL</span> you want to say it · <span style="--c:#7d8eff">LET GO</span> you're done with it · <span style="--c:#ff9fc8">HOLD</span> not yet</span></li>
  <li><b>Every sort lets pressure out.</b> Any valve counts. Hotter bubbles release more.</li>
  <li><b>Reach the goal before 100 kPa.</b> If the gauge hits 100, the chamber bursts and you can try again.</li>
  <li><b>Stars:</b> keep the highest pressure under 60 kPa for ★★★, under 85 for ★★, otherwise ★.</li>
  <li><b>At the end</b> you can apply your sort to your real bubbles: Tell adds them to your tell list, Let go releases them. Or leave them as they were.</li>
</ol>`;
function goalText(L) {
  if (L.goal.type === "feel") return `Sort ${L.goal.n} ${FEELS[L.goal.feel].name} bubbles`;
  return `Sort ${L.goal.n} bubbles`;
}
function enterRunMode() {
  S.mode = "run"; document.body.classList.add("run");
  $("hud").hidden = false; $("pgauge").hidden = false; $("pval").hidden = false;
  tip.hidden = true; $("notice").hidden = true;
  requestAnimationFrame(resize);
}
function startRun(n) {
  const L = LEVELS[n - 1];
  R = { n, L, items: [], queue: buildPool(L), p: 0, peak: 0, sorted: [], escaped: 0, time: 0, spawnT: 99, over: false, holds: 0, uid: 0 };
  runCard.hidden = true; peek.hidden = true;
  hudUpdate(true);
}
function spawnRun() {
  if (!R.queue.length) R.queue = buildPool(R.L);
  const src = R.queue.shift();
  const b = Object.assign({ id: "r" + (R.uid++), fog: !!R.L.fog, ph: Math.random() * 6.28 }, src);
  b.r = runRadius(b);
  b.x = W / 2 + (Math.random() - .5) * 60; b.y = -b.r; b.vx = (Math.random() - .5) * 2; b.vy = 2.5;
  R.items.push(b);
}
function goalCount() {
  const g = R.L.goal;
  return g.type === "feel" ? R.sorted.filter(s => s.b.feel === g.feel).length : R.sorted.length;
}
function clogged(zones) {
  if (!R.L.clog) return [false, false, false];
  return zones.map(z => R.items.some(b => b.feel === "A" && b !== dragging && b.y + b.r >= z.y - 3 && b.x >= z.x && b.x <= z.x + z.w));
}
function runStep() {
  t += 1;
  stepFx();
  if (R && R.paused) return;
  if (!R || R.over) { if (R) for (const b of R.items) { b.vx *= .9; b.vy *= .9; } return; }
  const dt = 1 / 60, L = R.L, zones = valveZones(), floor = zones[0].y, speed = reduce ? .5 : 1;
  R.time += dt; R.spawnT += dt;
  if (R.spawnT >= L.every && R.items.length < L.max) { R.spawnT = 0; spawnRun(); }
  // pressure: a base rise plus the heat of everything still floating
  let heatSum = 0; for (const b of R.items) heatSum += b.heat * (b.feel === "F" ? (L.fireMult || 1) : 1);
  R.p += (L.rise + heatSum * .05) * dt;
  R.peak = Math.max(R.peak, R.p);
  for (const b of R.items) {
    if (b === dragging) continue;
    const h = b.heat / 5;
    switch (b.feel) {
      case "F": { const m = 1.4 * (L.fireMult || 1); b.vx += (Math.random() - .5) * m * (.5 + h) * speed; b.vy += (Math.random() - .5) * m * (.5 + h) * speed; break; }
      case "A": b.vy += .09 * speed; b.vx *= .96; break;
      case "Q": b.vy -= (L.escape ? .05 : .03) * speed; b.vx += Math.sin(t * .03 + b.ph) * .04; break;
      case "C": if (Math.random() < .04 * speed) { b.vx += (Math.random() - .5) * 5; b.vy += (Math.random() - .5) * 5; } break;
      case "W": b.vx += (W / 2 - b.x) * .0008 + Math.cos(t * .02 + b.ph) * .04; b.vy += (H * .45 - b.y) * .0008; break;
    }
    if (b.feel !== "A" && b.feel !== "Q") b.vy += .012;
  }
  collide(R.items);
  for (let i = R.items.length - 1; i >= 0; i--) {
    const b = R.items[i];
    if (b === dragging) continue;
    b.vx *= .94; b.vy *= .94;
    b.x += b.vx * speed; b.y += b.vy * speed;
    if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * .7; }
    if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * .7; }
    if (b.y > floor - b.r) { b.y = floor - b.r; b.vy = -Math.abs(b.vy) * .4; }
    if (b.y < b.r && b.vy < 0 && b.age > 60) {
      if (L.escape && b.feel === "Q") {
        R.items.splice(i, 1); R.escaped++; R.p += 6; SFX.play("pop", 1);
        burst(b, 14); floaters.push({ x: b.x, y: 30, text: "escaped +6 kPa", color: "#ff4d5e", life: 60 });
        continue;
      }
      b.y = b.r; b.vy = Math.abs(b.vy) * .5;
    }
    b.age = (b.age || 0) + 1;
  }
  if (L.time && R.time >= L.time && goalCount() < L.goal.n) return endRun(false, "time");
  if (R.p >= 100) return endRun(false, "burst");
  hudUpdate();
}
function runDrop(b, p) {
  const zones = valveZones(), cl = clogged(zones);
  const z = zones.find(z => p.y >= z.y - 6 && p.x >= z.x && p.x < z.x + z.w);
  if (!z || R.over) return;
  const zi = zones.indexOf(z);
  if (b.fog) { toast("Read it first: tap the bubble"); b.vy = -6; return; }
  if (cl[zi]) { toast(`${z.label} is blocked by a sinking bubble`); b.vy = -8; return; }
  if (z.k === "hold" && R.L.holdCap && R.holds >= R.L.holdCap) { toast("Hold is full. Tell it or let it go."); b.vy = -8; return; }
  if (z.k === "hold") R.holds++;
  R.items.splice(R.items.indexOf(b), 1);
  const relief = b.heat * 4 + 3;
  R.p = Math.max(0, R.p - relief);
  R.sorted.push({ b, valve: z.k }); SFX.play("valve");
  burst({ x: b.x, y: z.y, feel: b.feel }, 22, z.rgb);
  floaters.push({ x: b.x, y: z.y - 14, text: `−${relief} kPa`, color: z.color, life: 60 });
  peek.hidden = true;
  if (goalCount() >= R.L.goal.n) endRun(true);
}
function runPeek(b) {
  if (b.fog) { b.fog = false; burst(b, 10); }
  peek.hidden = false;
  const f = FEELS[b.feel];
  const body = b.text.length > 180 ? b.text.slice(0, 178).trim() + "…" : b.text;
  peek.innerHTML = `<b>${esc(b.title)}</b>${b.text !== b.title ? `<p>${esc(body)}</p>` : ""}<small style="color:${f.color}">${f.name} · heat ${b.heat}${b.practice ? " · practice" : ""}</small>`;
  const pw = peek.offsetWidth, ph = peek.offsetHeight;
  peek.style.left = Math.min(W - pw - 8, Math.max(8, b.x - pw / 2)) + "px";
  peek.style.top = Math.max(56, b.y - b.r - ph - 10) + "px";
  clearTimeout(runPeek.t); runPeek.t = setTimeout(() => { peek.hidden = true; }, 4000);
}
let hudLast = "";
function hudUpdate(force) {
  if (!R) return;
  const L = R.L, c = goalCount();
  const key = [R.n, c, L.time ? Math.ceil(L.time - R.time) : "", Math.round(R.p)].join("|");
  $("pfill").style.height = Math.min(100, R.p) * .9 + "%";
  if (key === hudLast && !force) return;
  hudLast = key;
  $("hudLevel").textContent = `Level ${R.n} · ${L.name}`;
  $("hudGoal").textContent = `${goalText(L)}: ${Math.min(c, L.goal.n)}/${L.goal.n}`;
  $("hudTime").textContent = L.time ? Math.max(0, Math.ceil(L.time - R.time)) + "s" : "";
  $("pval").textContent = Math.round(Math.min(100, R.p)) + " kPa";
}
function endRun(win, why) {
  R.over = true; dragging = null; peek.hidden = true;
  SFX.play(win ? "win" : "lose");
  const stars = win ? (R.peak < 60 ? 3 : R.peak < 85 ? 2 : 1) : 0;
  let steam = 0;
  if (win) {
    const prev = P.runs[R.n] ? P.runs[R.n].stars : 0;
    if (!P.got[`run:${R.n}:clear`]) { P.got[`run:${R.n}:clear`] = 1; steam += 30 + R.n * 5; }
    for (let s = 1; s <= stars; s++) if (!P.got[`run:${R.n}:${s}`]) { P.got[`run:${R.n}:${s}`] = 1; steam += 10 + R.n * 2; }
    if (stars > prev) P.runs[R.n] = { stars };
    if (steam) gainSteam(steam, "run", W / 2, H / 2); else { checkTasks(); saveProgress(); }
  } else {
    for (const b of R.items) burst(b, 16);
    R.items.length = 0;
  }
  const counts = { tell: 0, go: 0, hold: 0 };
  R.sorted.forEach(s => counts[s.valve]++);
  const real = new Map();
  R.sorted.forEach(s => { if (s.b.src && s.valve !== "hold" && items.includes(s.b.src) && canMove(s.b.src)) real.set(s.b.src.id, s); });
  const applyList = [...real.values()];
  const next = R.n < LEVELS.length && win;
  runCard.hidden = false;
  runCard.innerHTML = `<span class="eyebrow">Level ${R.n} · ${esc(R.L.name)}</span>
    <h2>${win ? "Pressure released" : why === "time" ? "Out of time" : "The chamber burst"}</h2>
    ${win ? `<div class="stars">${[1,2,3].map(s => s <= stars ? "★" : `<span class="off">★</span>`).join("")}</div>` : ""}
    <p>${win ? `Peak pressure ${Math.round(R.peak)} kPa.${steam ? ` +${steam} steam.` : ""} ${stars < 3 ? "Keep the peak under 60 kPa for three stars." : ""}` : why === "time" ? "The clock ran out before the goal. Nothing in your chamber was touched." : "Pressure hit the red line. Nothing in your chamber was touched. Sort the hottest bubbles first."}</p>
    <div class="sortsum"><div><b>${counts.tell}</b><span style="color:var(--wonder)">Tell</span></div><div><b>${counts.go}</b><span style="color:var(--ache)">Let go</span></div><div><b>${counts.hold}</b><span style="color:var(--warmth)">Hold</span></div></div>
    ${applyList.length ? `<div class="applybox"><p>${applyList.length} of these were your real bubbles. Apply your sort to the chamber? Tell adds them to your tell list, Let go releases them. Hold leaves them as they are.</p>
      <div class="btnrow"><button class="pill" id="rcApply">Apply to my chamber</button></div></div>` : ""}
    <div class="btnrow"><button class="pill" id="rcBack">Back to chamber</button><button class="pill" id="rcRetry">${win ? "Replay" : "Try again"}</button>${next ? `<button class="primary" id="rcNext">Level ${R.n + 1}</button>` : ""}</div>`;
  $("rcBack").onclick = exitRun;
  $("rcRetry").onclick = () => runIntro(R.n);
  if (next) $("rcNext").onclick = () => runIntro(R.n + 1);
  if (applyList.length) $("rcApply").onclick = e => {
    applyList.forEach(s => {
      const it = s.b.src;
      if (s.valve === "go" && it.status !== "gone") { setFields(it, { status: "gone", queued: false }); award("gone:" + it.id, it.heat * 12, "gone"); }
      if (s.valve === "tell" && it.status === "open" && !it.queued) setFields(it, { queued: true });
    });
    e.currentTarget.disabled = true; e.currentTarget.textContent = "Applied";
    toast("Your sort is now in the chamber");
  };
  hudUpdate(true);
}
function exitRun() {
  S.mode = "chamber"; R = null; dragging = null;
  document.body.classList.remove("run");
  $("hud").hidden = true; $("pgauge").hidden = true; $("pval").hidden = true; runCard.hidden = true; peek.hidden = true;
  requestAnimationFrame(() => { resize(); renderNotice(); });
}
$("quitRun").onclick = () => { if (R && !R.over) { R.over = true; } exitRun(); };
function drawRun() {
  ctx.clearRect(0, 0, W, H);
  drawBackground(R ? Math.min(1, R.p / 100) * .6 : 0);
  const zones = valveZones(), cl = R ? clogged(zones) : [false, false, false];
  // inlet pipe at the top
  ctx.fillStyle = "#241d33"; ctx.fillRect(W / 2 - 34, 0, 68, 10);
  ctx.fillStyle = "rgba(220,205,255,.2)"; ctx.fillRect(W / 2 - 34, 10, 68, 2);
  // red line glow when close
  if (R && R.p > 70) { ctx.fillStyle = `rgba(255,77,94,${(R.p - 70) / 30 * .18 * (0.6 + Math.sin(t * .2) * .4)})`; ctx.fillRect(0, 0, W, H); }
  const over = dragging ? zones.find(z => dragging.y >= z.y - 30 && dragging.x >= z.x && dragging.x < z.x + z.w) : null;
  zones.forEach((z, i) => {
    const full = z.k === "hold" && R && R.L.holdCap && R.holds >= R.L.holdCap;
    const blocked = cl[i] || full;
    ctx.fillStyle = blocked ? "rgba(36,29,51,.9)" : z === over ? rgba(z.rgb, .25) : "rgba(27,22,38,.92)";
    ctx.fillRect(z.x + 4, z.y, z.w - 8, z.h);
    ctx.fillStyle = blocked ? "rgba(122,113,144,.6)" : z.color;
    ctx.fillRect(z.x + 4, z.y, z.w - 8, 4);
    // pipe mouth
    ctx.strokeStyle = blocked ? "rgba(122,113,144,.4)" : rgba(z.rgb, .5); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(z.x + z.w / 2 - 18, z.y + z.h); ctx.lineTo(z.x + z.w / 2 - 18, z.y + z.h * .55); ctx.lineTo(z.x + z.w / 2 + 18, z.y + z.h * .55); ctx.lineTo(z.x + z.w / 2 + 18, z.y + z.h); ctx.stroke();
    ctx.textAlign = "center"; ctx.fillStyle = blocked ? "#7a7190" : z.color;
    ctx.font = `700 ${W < 520 ? 11 : 13}px 'JetBrains Mono', monospace`;
    let label = z.label;
    if (z.k === "hold" && R && R.L.holdCap) label += ` ${R.holds}/${R.L.holdCap}`;
    if (cl[i]) label = "BLOCKED";
    ctx.fillText(label, z.x + z.w / 2, z.y + 24);
  });
  if (R) for (const b of R.items) drawBubble(b, { run: true, status: "open", fog: b.fog, hi: b === dragging });
  // until the first sort, point at the valves
  if (R && !R.over && !R.paused && !R.sorted.length && R.items.length && !dragging) {
    const a = .55 + Math.sin(t * .12) * .35, y = zones[0].y - 18 + Math.sin(t * .12) * 4;
    ctx.globalAlpha = a; ctx.fillStyle = "#efe9f7"; ctx.textAlign = "center";
    ctx.font = `700 ${W < 520 ? 12 : 14}px 'Bricolage Grotesque', sans-serif`;
    ctx.fillText(R.L.fog ? "Tap a ? bubble to read it, then drag it down onto a valve ↓" : "Drag a bubble down onto a valve ↓", W / 2, y);
    ctx.globalAlpha = 1;
  }
  drawFx();
}
function pauseHelp() {
  if (!R || R.over || R.paused) return;
  R.paused = true; dragging = null; peek.hidden = true;
  runCard.hidden = false;
  runCard.innerHTML = `<span class="eyebrow">Paused · Level ${R.n} · ${esc(R.L.name)}</span>
    <div class="goalbox"><span>Goal</span><b>${esc(goalText(R.L))}: ${Math.min(goalCount(), R.L.goal.n)} of ${R.L.goal.n} done</b><small>Pressure now ${Math.round(R.p)} kPa. It bursts at 100.</small></div>
    ${R.n > 1 ? `<div class="rulebox"><span>This level</span><p>${esc(R.L.rule)}</p></div>` : ""}
    <details class="howto" open><summary>How to play</summary>${HOWTO}</details>
    <div class="btnrow"><button class="pill" id="rcQuit">Quit level</button><button class="primary hot" id="rcResume">Resume</button></div>`;
  $("rcResume").onclick = () => { R.paused = false; runCard.hidden = true; };
  $("rcQuit").onclick = () => { R.over = true; exitRun(); };
}
$("helpRun").onclick = pauseHelp;
$("rankHow").insertAdjacentHTML("beforeend", HOWTO);

// ---------- rooms ----------
function newCode() { const a = new Uint32Array(10); crypto.getRandomValues(a); return Array.from(a, n => CODE_ALPHA[n % CODE_ALPHA.length]).join(""); }
function normCode(s) { return String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); }
let indexWrite = Promise.resolve();
function saveIndex() {
  LS.set("rooms", S.index.rooms);
  if (!S.db || !S.me) return;
  const snapshot = JSON.parse(JSON.stringify(S.index));
  indexWrite = indexWrite.then(() => S.db.doc(STORE.userIndex(S.me)).set(snapshot)).catch(() => {});
}
async function createRoom() {
  const code = newCode();
  await S.db.doc(STORE.metaDoc(code)).set({ owner: S.me, name: null, created: new Date().toISOString() });
  S.index.rooms.push({ code, mine: true }); saveIndex();
  return code;
}
let loadTimer = null;
function openRoom(code) {
  if (S.unsub) { S.unsub(); S.unsub = null; }
  S.room = code; S.meta = null; S.members = []; S.players = {}; S.replies = new Map(); S.loaded = false;
  loadFeed(); $("actBadge").hidden = true;
  items.length = 0; closeDrawer(); renderNotice(); renderRoomBtn();
  S.index.last = code; saveIndex();
  clearTimeout(loadTimer);
  loadTimer = setTimeout(() => { $("forecast").textContent = "This chamber can't be reached yet. It will appear when the connection returns."; }, 10000);
  let joined = false, pushed = false;
  // people who joined with the code may write here even without edit access to the page,
  // when the chamber allows it: check by saving their membership
  S.writable = S.canGlobal;
  if (!S.canGlobal && S.me) {
    S.db.doc(STORE.memberDoc(code, S.me)).set({ uid: S.me, joined: new Date().toISOString() }).then(() => {
      if (S.room !== code) return;
      S.writable = true; joined = true;
      renderLegend(); renderNotice();
      if (selected && drawer.classList.contains("open")) renderDrawer();
      if (!$("roomSheet").hidden) renderSheet();
      pushPlayer();
    }).catch(() => {});
  }
  S.unsub = S.db.collection(STORE.room(code)).onSnapshot(snap => {
    if (!snap.metadata.fromCache) clearTimeout(loadTimer);
    let meta = null; const members = [], list = [], players = {}, reps = [];
    snap.docs.forEach(d => {
      const v = d.data() || {};
      if (d.id === STORE.meta) meta = v;
      else if (d.id.startsWith(STORE.replyPrefix)) { const r = cleanReply(v, d.id); if (r.bubble && r.by) reps.push(r); }
      else if (d.id.startsWith(STORE.member(""))) { if (typeof v.uid === "string") members.push(v.uid); }
      else if (d.id.startsWith(STORE.player(""))) { if (typeof v.uid === "string") players[v.uid] = { rank: Math.max(1, Math.min(RANKS.length, Number(v.rank) || 1)) }; }
      else if (d.id.startsWith(STORE.bubblePrefix)) list.push(clean(v, d.id));
    });
    S.meta = meta; S.members = members; S.players = players; S.loaded = true;
    if (meta && meta.owner == null && S.owner && S.writable && S.index.rooms.some(r => r.code === code && r.mine)) {
      S.meta = Object.assign({}, meta, { owner: S.me });
      queue("meta", () => S.db.doc(STORE.metaDoc(code)).update({ owner: S.me }));
    }
    if (!joined && S.meta && S.meta.owner && S.meta.owner !== S.me && S.writable && !members.includes(S.me)) {
      joined = true;
      queue("member", () => S.db.doc(STORE.memberDoc(code, S.me)).set({ uid: S.me, joined: new Date().toISOString() }));
      award("join:" + code, 20, "join");
    }
    if (!pushed && !snap.metadata.fromCache) { pushed = true; pushPlayer(); }
    S.replies = new Map(); reps.forEach(addReply);
    syncItems(list); renderRoomBtn(); renderLegend();
    // steam when something I said burst someone's misunderstanding
    reps.forEach(r => {
      if (r.by === S.me && r.type === "clarify" && r.resolved === "burst") {
        const it = items.find(x => x.id === r.bubble);
        award("clearedby:" + r.id, (it ? it.heat : 2) * 8, "clear", it && it.x, it && it.y);
      }
    });
    if (selected && drawer.classList.contains("open")) { renderDrawer(); if (!snap.metadata.fromCache) ackSeen(selected); }
    if (!snap.metadata.fromCache || actKnown !== null) renderActivity();
    if (!$("roomSheet").hidden) renderSheet();
  }, () => {
    clearTimeout(loadTimer); S.loaded = true; renderNotice();
    $("forecast").textContent = "This chamber couldn't be opened. Reload the page to try again.";
  });
}
async function roomLabel() {
  if (S.local) return "Example chamber";
  if (!S.meta) return S.room ? "Chamber " + fmtCode(S.room) : "No chamber";
  if (S.meta.name) return String(S.meta.name);
  if (S.meta.owner === S.me) return "Your chamber";
  const ps = await nameOf([S.meta.owner]);
  const n = ps[S.meta.owner] && ps[S.meta.owner].name;
  return n ? n + "'s chamber" : "A shared chamber";
}
async function renderRoomBtn() {
  $("roomBtn").classList.toggle("off", S.local || !S.room);
  $("roomName").textContent = await roomLabel();
}

// sheets
const roomSheet = $("roomSheet"), rankSheet = $("rankSheet"), actSheet = $("actSheet"), guideSheet = $("guideSheet"), scrim = $("scrim");
function closeSheets() { roomSheet.hidden = true; rankSheet.hidden = true; actSheet.hidden = true; guideSheet.hidden = true; scrim.hidden = true; $("joinMsg").textContent = ""; }

// ---------- guide: every mark in the chamber, drawn small, with what it means ----------
function gIcon(k) {
  const c = "#7d8eff", body = (fill = true) => fill
    ? `<circle cx="17" cy="17" r="9" fill="${c}"/><circle cx="14" cy="14" r="3" fill="#fff" opacity=".7"/>`
    : `<circle cx="17" cy="17" r="9" fill="${c}" fill-opacity=".14" stroke="${c}" stroke-width="1.5"/>`;
  const moon = (x, y, col, kind) => kind === "ring" ? `<circle cx="${x}" cy="${y}" r="2.6" fill="none" stroke="${col}" stroke-width="1.3"/>`
    : kind === "comet" ? `<circle cx="${x - 5}" cy="${y + 3.6}" r="1.2" fill="${col}" opacity=".35"/><circle cx="${x - 2.6}" cy="${y + 1.8}" r="1.7" fill="${col}" opacity=".55"/><circle cx="${x}" cy="${y}" r="5.5" fill="${col}" opacity=".35"/><circle cx="${x}" cy="${y}" r="2.6" fill="#fff"/>`
    : `<circle cx="${x}" cy="${y}" r="2.3" fill="${col}"/>`;
  const svg = {
    untold: body(),
    told: body(false),
    gone: `<circle cx="17" cy="17" r="9" fill="${c}" opacity=".28"/>`,
    cleared: `<circle cx="17" cy="17" r="7" fill="none" stroke="${c}" stroke-width="1.3"/><circle cx="17" cy="17" r="10.5" fill="none" stroke="${c}" stroke-opacity=".4" stroke-width="1.2"/><path d="M13.5 17l2.6 2.6 4.6-5" fill="none" stroke="#efe9f7" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    crack: body() + `<path d="M10 14l4.5 3 1.8-4 3.2 4.5 3.6-1.8M16.3 13l.8-3.6" fill="none" stroke="#fff" stroke-width="1.2"/><circle cx="17" cy="17" r="12.5" fill="none" stroke="#e7d26a" stroke-width="1.4" opacity=".8"/>`,
    tell: body() + `<circle cx="17" cy="17" r="13" fill="none" stroke="#5fe3c4" stroke-width="1.2" stroke-dasharray="2 3.5"/>`,
    pin: body() + `<path d="M17 8V3.5" stroke="#efe9f7" stroke-width="1.5"/><circle cx="17" cy="2.8" r="2.4" fill="#efe9f7"/>`,
    size: `<circle cx="9" cy="20" r="4.5" fill="${c}"/><circle cx="23" cy="17" r="9" fill="${c}"/>`,
    hear: body() + moon(27, 10, "#ff9fc8"),
    side: body() + moon(27, 10, "#7d8eff"),
    clarify: body() + moon(27, 10, "#e7d26a"),
    comet: body() + moon(27, 10, "#ff9fc8", "comet"),
    ring: body() + moon(27, 10, "#7d8eff", "ring"),
    filled: body() + moon(27, 10, "#7d8eff")
  }[k];
  return `<svg viewBox="0 0 34 34" aria-hidden="true">${svg}</svg>`;
}
const GUIDE = [
  ["Bubbles", [
    ["feel", "Colour = the feeling. " + Object.values(FEELS).map(f => `<b style="color:${f.color}">${f.name}</b>`).join(" · ")],
    ["size", "Size = how heated it is, times how long it is."],
    ["untold", "<b>Solid and glowing</b>: untold. Still building up."],
    ["told", "<b>Outlined ring</b>: told. It was said, or the other person has read it."],
    ["gone", "<b>Faint</b>: let go. It drifts to the top; open it to bring it back."],
    ["cleared", "<b>Two rings and a tick</b>: cleared. A misunderstanding that burst."],
    ["crack", "<b>Hairline crack, yellow ring</b>: someone says “It's not what you think”. If it's yours, open it and choose Burst it or Still feel it."],
    ["tell", "<b>Dashed green circle</b>: on your tell list."],
    ["pin", "<b>Pin on top</b>: pinned where someone dragged it."]
  ]],
  ["Replies: the moons", [
    ["hear", "<b style='color:#ff9fc8'>Pink moon</b>: an “I hear you” reply."],
    ["side", "<b style='color:#7d8eff'>Blue moon</b>: a “My side” reply."],
    ["clarify", "<b style='color:#e7d26a'>Yellow moon</b>: an “It's not what you think” reply."],
    ["comet", "<b>White moon with a comet tail</b>: a reply to you that <b>you haven't opened yet</b>. It settles into a coloured dot once you open the bubble."],
    ["ring", "<b>Empty ring moon</b>: <b>your</b> reply that <b>the other person hasn't seen yet</b>."],
    ["filled", "<b>Small filled dot</b>: a reply everyone has seen. Up to three moons show; the bubble lists them all."]
  ]],
  ["Inside a bubble", [
    [null, "<b>Seen by … · time</b>: who has opened your bubble, and when."],
    [null, "<span class='gtag yes'>✓✓ Seen by …</span> under your reply: they've read it. <span class='gtag no'>○ Not seen yet by …</span>: they haven't opened it since you sent or edited it."],
    [null, "<span class='gtag new'>New</span> on a reply: it arrived since you last opened this bubble."],
    [null, "<b>edited</b>: changed after it was first sent."]
  ]],
  ["Up top", [
    [null, "<b>Activity</b> and its red number: things the other person did that you haven't checked off yet."],
    [null, "<b>Motion</b>: Lively, Calm or Still. Still stops bubbles moving on their own."],
    [null, "<b>Rank ring</b>: your steam and rank; Pressure Run levels are in there too."]
  ]]
];
function renderGuide() {
  const feelDots = `<svg viewBox="0 0 34 34" aria-hidden="true">${Object.values(FEELS).map((f, i) => `<circle cx="${7 + (i % 3) * 10}" cy="${i < 3 ? 11 : 23}" r="4" fill="${f.color}"/>`).join("")}</svg>`;
  $("guideBody").innerHTML = GUIDE.map(([h, rows]) => `<h3 class="gh">${h}</h3><div class="grows">${rows.map(([k, txt]) =>
    `<div class="grow">${k === "feel" ? feelDots : k ? gIcon(k) : ""}<p>${txt}</p></div>`).join("")}</div>`).join("");
}
function openGuide() { closeComposer(); closeSheets(); renderGuide(); guideSheet.hidden = false; scrim.hidden = false; }
$("guideBtn").onclick = () => guideSheet.hidden ? openGuide() : closeSheets();
$("guideClose").onclick = closeSheets;
function openActSheet() { closeComposer(); closeSheets(); actSheet.hidden = false; scrim.hidden = false; actFilter = buildActivity().some(e => !isChecked(e)) ? "new" : "all"; renderActivity(); }
$("actBtn").onclick = () => actSheet.hidden ? openActSheet() : closeSheets();
$("actClose").onclick = closeSheets;
function openRoomSheet() { if (S.local) { toast("Open this page signed in to claude.ai to use chambers"); return; } closeComposer(); closeSheets(); renderSheet(); roomSheet.hidden = false; scrim.hidden = false; }
function openRankSheet() { closeComposer(); closeSheets(); rankSheet.hidden = false; scrim.hidden = false; renderRank(); }
$("roomBtn").onclick = () => roomSheet.hidden ? openRoomSheet() : closeSheets();
$("rankBtn").onclick = () => rankSheet.hidden ? openRankSheet() : closeSheets();
$("playBtn").onclick = () => { openRankSheet(); $("levels").scrollIntoView({ block: "center" }); };
$("sheetClose").onclick = closeSheets;
$("rankClose").onclick = closeSheets;
scrim.onclick = closeSheets;
async function renderSheet() {
  $("sheetName").textContent = await roomLabel();
  $("codeOut").textContent = fmtCode(S.room);
  $("codeHelp").textContent = isRoomOwner()
    ? "Give this code to someone you trust. Anyone with it, who can also open this page, can read and add to this chamber."
    : "You're a guest here. Bubbles you open are marked told for whoever wrote them.";
  const ids = [S.meta && S.meta.owner, ...S.members].filter((v, i, a) => v && a.indexOf(v) === i);
  const ps = await nameOf(ids);
  const mem = $("members"); mem.innerHTML = "";
  ids.forEach(id => {
    const p = ps[id] || {};
    const el = document.createElement("span"); el.className = "member";
    if (p.avatarUrl) { const img = document.createElement("img"); img.src = p.avatarUrl; img.alt = ""; el.appendChild(img); }
    el.appendChild(document.createTextNode((id === S.me ? "You" : (p.name || "Someone")) + (S.meta && id === S.meta.owner ? " · owner" : "")));
    const rk = id === S.me ? rankOf(P.steam) + 1 : S.players[id] && S.players[id].rank;
    if (rk) { const em = document.createElement("em"); em.textContent = `R${rk} ${RANKS[rk - 1][0]}`; el.appendChild(em); }
    mem.appendChild(el);
  });
  const list = $("roomList"); list.innerHTML = "";
  S.index.rooms.forEach(r => {
    const row = document.createElement("div"); row.className = "roomRow" + (r.code === S.room ? " cur" : "");
    const lbl = document.createElement("div"); lbl.className = "lbl";
    const a = document.createElement("strong"); a.textContent = r.mine ? "Private chamber" : "Joined chamber";
    const b = document.createElement("span"); b.textContent = fmtCode(r.code) + (r.code === S.room ? " · open now" : "");
    lbl.append(a, b); row.appendChild(lbl);
    if (r.code !== S.room) { const o = document.createElement("button"); o.textContent = "Open"; o.onclick = () => { openRoom(r.code); closeSheets(); }; row.appendChild(o); }
    if (!r.mine) { const l = document.createElement("button"); l.textContent = "Leave"; l.onclick = () => leaveRoom(r.code); row.appendChild(l); }
    list.appendChild(row);
  });
  $("newRoom").hidden = !S.writable;
}
function leaveRoom(code) {
  S.index.rooms = S.index.rooms.filter(r => r.code !== code); saveIndex();
  if (S.room === code) { const next = S.index.rooms[0]; if (next) openRoom(next.code); else { if (S.unsub) S.unsub(); S.room = null; items.length = 0; S.loaded = true; renderNotice(); renderRoomBtn(); } }
  renderSheet(); toast("Left the chamber");
}
$("copyCode").onclick = () => {
  const txt = fmtCode(S.room);
  award("share", 0);
  if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => toast("Code copied"), () => selectCode());
  else selectCode();
  checkTasks();
};
function selectCode() { const r = document.createRange(); r.selectNodeContents($("codeOut")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast("Code selected. Copy it from here."); }
$("joinIn").addEventListener("input", e => { const c = normCode(e.target.value).slice(0, 10); e.target.value = c.length > 5 ? c.slice(0, 5) + "-" + c.slice(5) : c; });
$("joinForm").addEventListener("submit", async e => {
  e.preventDefault();
  const code = normCode($("joinIn").value), msg = $("joinMsg");
  if (code.length !== 10) { msg.textContent = "Codes have 10 letters and numbers, like ABCDE-23456."; return; }
  if (S.index.rooms.some(r => r.code === code)) { openRoom(code); closeSheets(); return; }
  msg.textContent = "Checking…";
  try {
    const m = await S.db.doc(STORE.metaDoc(code)).get();
    if (!m.exists) { msg.textContent = "No chamber has that code. Check it with the person who sent it."; return; }
    S.index.rooms.push({ code, mine: false }); saveIndex();
    $("joinIn").value = ""; openRoom(code); closeSheets(); toast("Joined");
  } catch (err) { msg.textContent = "Couldn't check that code. Try again in a moment."; }
});
// ---------- backup ----------
// A backup file holds every doc of every chamber you're in, exactly as saved.
// Restoring only ever adds docs that are missing; it never overwrites or deletes.
function readRoom(code) {
  return new Promise((resolve, reject) => {
    let un = null, done = false;
    const finish = (fn, v) => { if (done) return; done = true; clearTimeout(t); setTimeout(() => un && un()); fn(v); };
    const t = setTimeout(() => finish(reject, new Error("timeout")), 15000);
    un = S.db.collection(STORE.room(code)).onSnapshot(snap => {
      if (snap.metadata.fromCache) return;
      const docs = {}; snap.docs.forEach(d => { docs[d.id] = d.data() || {}; });
      finish(resolve, docs);
    }, err => finish(reject, err));
  });
}
const backupMsg = t => { $("backupMsg").textContent = t; };
$("backupBtn").onclick = async () => {
  if (S.local || !S.db) { backupMsg("Sign in to claude.ai to back up your chambers. The example chamber isn't saved anywhere."); return; }
  const btn = $("backupBtn"); btn.disabled = true; backupMsg("Reading your chambers…");
  try {
    const rooms = {}, missed = [];
    for (const r of S.index.rooms) { try { rooms[r.code] = await readRoom(r.code); } catch (e) { missed.push(fmtCode(r.code)); } }
    const file = { app: "pressure-chamber", schema: STORE.version, exportedAt: new Date().toISOString(), by: S.me,
                   index: S.index, progress: P, rooms };
    const n = Object.values(rooms).reduce((s, d) => s + Object.keys(d).filter(k => k.startsWith(STORE.bubblePrefix)).length, 0);
    const what = `${Object.keys(rooms).length} chamber${Object.keys(rooms).length === 1 ? "" : "s"} and ${n} bubble${n === 1 ? "" : "s"}`;
    // the page can't download on its own: claude.ai saves the file after you confirm
    const C = window.claude;
    let dl = null; try { dl = C && C.use ? await C.use("downloads") : null; } catch (e) { dl = null; }
    if (!dl) { backupMsg("This view can't save files. Open the page on claude.ai in a browser on a computer and try again."); btn.disabled = false; return; }
    backupMsg(`Ready: ${what}. Confirm the save to keep the file.`);
    try {
      await dl.save({ filename: `pressure-chamber-backup-${new Date().toISOString().slice(0, 10)}.json`, data: JSON.stringify(file, null, 1) });
      backupMsg(`Saved ${what} to a file.` + (missed.length ? ` Couldn't reach ${missed.join(", ")}.` : ""));
      SFX.play("soft");
    } catch (err) {
      const code = err && err.code;
      backupMsg(code === "declined" ? "Not saved: the save was cancelled. Nothing changed."
        : code === "rate_limited" ? "A save is already waiting for you. Answer that one first, then try again."
        : code === "host_unavailable" ? "This app can't save files. Open the page on claude.ai in a browser on a computer."
        : "The backup file couldn't be saved here. Try on claude.ai in a browser on a computer.");
    }
  } catch (e) { backupMsg("The backup didn't finish. Try again in a moment."); }
  btn.disabled = false;
};
$("restoreBtn").onclick = () => {
  if (S.local || !S.db) { backupMsg("Sign in to claude.ai to restore a backup."); return; }
  if (!S.canGlobal) { backupMsg("Restoring needs edit access to this page. Ask its owner, or restore into your own copy."); return; }
  $("restoreIn").value = ""; $("restoreIn").click();
};
$("restoreIn").addEventListener("change", async e => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  let file;
  try { file = JSON.parse(await f.text()); } catch (err) { backupMsg("That file isn't a Pressure Chamber backup."); return; }
  if (!file || file.app !== "pressure-chamber" || !file.rooms || typeof file.rooms !== "object") { backupMsg("That file isn't a Pressure Chamber backup."); return; }
  // the same person can get a different id on a new copy of the page: carry their authorship over
  const old = typeof file.by === "string" ? file.by : null;
  const swap = v => {
    if (old && old !== S.me && v === old) return S.me;
    if (Array.isArray(v)) return v.map(swap);
    if (v && typeof v === "object") { const o = {}; for (const k in v) o[old && old !== S.me && k === old ? S.me : k] = swap(v[k]); return o; }
    return v;
  };
  backupMsg("Restoring…");
  let added = 0, kept = 0, rooms = 0; const skipped = [];
  try {
    for (const raw of Object.keys(file.rooms)) {
      const code = normCode(raw); if (code.length !== 10) continue;
      // if what's there can't be read, don't write blind: skip this chamber
      let have; try { have = await readRoom(code); } catch (err) { skipped.push(fmtCode(code)); continue; }
      for (const [id, doc] of Object.entries(file.rooms[raw] || {})) {
        if (typeof id !== "string" || !id || id.includes("/")) continue;
        if (id in have) { kept++; continue; }
        const mapped = id.startsWith(STORE.member("")) || id.startsWith(STORE.player(""))
          ? id.replace(old && old !== S.me ? old : "\u0000", S.me) : id;
        if (mapped in have) { kept++; continue; }
        await S.db.doc(STORE.roomDoc(code, mapped)).set(swap(doc)); added++;
      }
      const wasMine = file.index && Array.isArray(file.index.rooms) && file.index.rooms.some(r => r && normCode(r.code) === code && r.mine);
      if (!S.index.rooms.some(r => r.code === code)) S.index.rooms.push({ code, mine: !!wasMine });
      rooms++;
    }
    saveIndex(); renderSheet(); if (S.room) openRoom(S.room);
    backupMsg(`Restored ${rooms} chamber${rooms === 1 ? "" : "s"}: added ${added} missing item${added === 1 ? "" : "s"}, left ${kept} that were already here untouched.` + (skipped.length ? ` Couldn't reach ${skipped.join(", ")}; try again later.` : ""));
    SFX.play("keep");
  } catch (err) { backupMsg(`Stopped after adding ${added} item${added === 1 ? "" : "s"}. Nothing was overwritten. Try the same file again to finish.`); }
});
$("newRoom").onclick = async () => {
  try { const code = await createRoom(); openRoom(code); closeSheets(); toast("New private chamber ready"); }
  catch (e) { writeErr(e); }
};

let toastT;
function toast(msg) { const el = $("toast"); el.textContent = msg; el.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("show"), 2400); }
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (!roomSheet.hidden || !rankSheet.hidden || !actSheet.hidden || !guideSheet.hidden) closeSheets();
  else if (composer.classList.contains("open")) closeComposer();
  else if (S.mode === "run") { if (R && !R.over) R.over = true; exitRun(); }
  else if (editingText) { editingText = null; renderDrawer(); }
  else closeDrawer();
});
window.addEventListener("resize", resize);

// ---------- boot ----------
function startLocal(reason) {
  S.local = true; S.loaded = true;
  P = cleanProgress(LS.get("progress", null));
  const hAgo = h => new Date(Date.now() - h * 3600000).toISOString();
  syncItems(EXAMPLES.map((e, i) => clean({ feel: e[0], who: e[1], heat: e[2], status: e[3], title: e[4], text: e[5], order: i, seen: i === 0 ? { them: hAgo(2) } : i === 1 ? { them: hAgo(1.2) } : {} }, "x" + i)));
  // a sample of the two-way side, so the example shows what a friend's replies look like
  S.replies = new Map();
  addReply(cleanReply({ bubble: "x1", by: "them", type: "clarify", text: "That thumbs up was me on a packed train. I read every word and meant to reply properly that night, then didn't. Not because it didn't matter.", at: hAgo(1) }, "r-x1-demo"));
  addReply(cleanReply({ bubble: "x5", by: "them", type: "hear", text: "Three tries each is brutal. Grandma's phone is a fortress.", at: hAgo(5) }, "r-x5-demo"));
  loadFeed();
  $("forecast").textContent = reason;
  renderRoomBtn(); renderLegend(); renderRank(); renderActivity();
}
async function boot() {
  const C = window.claude;
  const use = async n => { try { return C && C.use ? await C.use(n) : null; } catch (e) { return null; } };
  const [db, user] = await Promise.all([use("db"), use("user")]);
  if (!db || !user) { startLocal("Example chamber. Open this page signed in to claude.ai to get your own private one."); return; }
  const me = await user.id();
  if (!me) { startLocal("Example chamber. Sign in to claude.ai to get your own private one."); return; }
  Object.assign(S, { db, user, me, local: false, owner: await user.isOwner() });
  const cw = await user.can("data.write");
  S.writable = cw !== false; S.canGlobal = S.writable;
  renderLegend();
  try {
    const [idx, prog] = await Promise.all([db.doc(STORE.userIndex(me)).get(), db.doc(STORE.userProgress(me)).get()]);
    if (idx.exists) { const d = idx.data(); S.index = { rooms: Array.isArray(d.rooms) ? d.rooms.filter(r => r && typeof r.code === "string").map(r => ({ code: normCode(r.code), mine: !!r.mine })) : [], last: typeof d.last === "string" ? d.last : null }; }
    P = cleanProgress(prog.exists ? prog.data() : LS.get("progress", null));
  } catch (e) { P = cleanProgress(LS.get("progress", null)); }
  renderRank();
  LS.get("rooms", []).forEach(r => { if (r && r.code && !S.index.rooms.some(x => x.code === r.code)) S.index.rooms.push({ code: normCode(r.code), mine: false }); });
  if (!S.index.rooms.some(r => r.mine) && S.writable) {
    try { await createRoom(); } catch (e) { if (e && e.code === "invalid_argument") S.writable = false; }
  }
  const start = S.index.rooms.find(r => r.code === S.index.last) || S.index.rooms.find(r => r.mine) || S.index.rooms[0];
  if (start) openRoom(start.code);
  else { S.loaded = true; renderNotice(); renderRoomBtn(); $("forecast").textContent = "Join a chamber with a code to start reading."; }
}

setLens(lens);
resize(); renderNotice(); renderLegend(); renderRank(); requestAnimationFrame(loop);
if (document.fonts) document.fonts.ready.then(() => { resize(); });
boot();
})();
