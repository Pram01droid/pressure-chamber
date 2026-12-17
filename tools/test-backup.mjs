// Runs the real schema.js + app.js against a fake page and a fake in-memory db,
// then exercises Download backup and Restore from file.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const src = f => readFileSync(root + f, "utf8");
const tick = (ms = 0) => new Promise(r => setTimeout(r, ms));

// ---- a page that accepts anything ----
function fake(name = "el") {
  const props = { textContent: "", innerHTML: "", value: "", hidden: false, disabled: false, style: name === "style" ? {} : fake("style"), dataset: {}, children: [], files: null };
  const handlers = {};
  const fn = function () { return fake(name + "()"); };
  const p = new Proxy(fn, {
    get(t, k) {
      if (k === "then") return undefined;
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === Symbol.iterator) return function* () {};
      if (k === "__handlers") return handlers;
      if (k === "addEventListener") return (ev, h) => { (handlers[ev] ||= []).push(h); };
      if (k === "classList") return { add() {}, remove() {}, toggle() {}, contains: () => false };
      if (k === "getContext") return () => fake("ctx");
      if (k === "getBoundingClientRect") return () => ({ left: 0, top: 0, width: 800, height: 600, right: 800, bottom: 600 });
      if (k === "querySelectorAll" || k === "getElementsByTagName") return () => [];
      if (k === "length") return 0;
      if (k in props) return props[k];
      return fake(name + "." + String(k));
    },
    set(t, k, v) { props[k] = v; return true; },
    apply() { return fake(name + "()"); }
  });
  return p;
}
const els = {};
const document = new Proxy({}, {
  get(t, k) {
    if (k === "getElementById") return id => (els[id] ||= fake("#" + id));
    if (k === "createElement") return tag => { const e = fake("<" + tag + ">"); return e; };
    if (k === "addEventListener") return () => {};
    if (k === "body" || k === "documentElement") return fake(String(k));
    if (k === "querySelectorAll") return () => [];
    if (k === "querySelector") return () => fake("q");
    if (k === "fonts") return undefined;
    if (k === "hidden") return false;
    return fake("document." + String(k));
  }
});

// ---- fake db ----
function makeDb(store) {
  const listeners = [];
  const snapOf = col => ({ metadata: { fromCache: false }, docs: Object.keys(store).filter(p => p.startsWith(col + "/") && !p.slice(col.length + 1).includes("/")).map(p => ({ id: p.slice(col.length + 1), data: () => structuredClone(store[p]) })) });
  const notify = path => listeners.forEach(l => { if (path.startsWith(l.col + "/")) setTimeout(() => l.cb(snapOf(l.col))); });
  const merge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) && a[k] && typeof a[k] === "object") merge(a[k], b[k]); else a[k] = b[k]; } };
  const writes = [];
  return { writes, store, api: {
    doc: path => ({
      get: async () => ({ exists: path in store, data: () => structuredClone(store[path]) }),
      set: async v => { writes.push(["set", path]); store[path] = structuredClone(v); notify(path); },
      update: async v => { writes.push(["update", path]); if (!(path in store)) throw new Error("missing " + path); merge(store[path], structuredClone(v)); notify(path); },
      delete: async () => { writes.push(["delete", path]); delete store[path]; notify(path); }
    }),
    collection: col => ({ onSnapshot(cb) { const l = { col, cb }; listeners.push(l); setTimeout(() => cb(snapOf(col))); return () => listeners.splice(listeners.indexOf(l), 1); } })
  } };
}

async function boot(me, store, local = {}, saveMode = "accept") {
  for (const k in els) delete els[k];
  const db = makeDb(store);
  const user = { id: async () => me, isOwner: async () => true, can: async () => true, profiles: async ids => Object.fromEntries(ids.map(i => [i, { name: i }])) };
  let blob = null, saved = null;
  // claude.ai's save dialog: accept, or reject with a code like the real one
  const downloads = { save: async ({ filename, data }) => {
    if (saveMode !== "accept") throw { code: saveMode, message: saveMode };
    saved = { filename, data: String(data) }; return { status: "saved" };
  } };
  const URL_ = { createObjectURL: b => { blob = b; return "blob:x"; }, revokeObjectURL() {} };
  const ls = new Map(Object.entries(local));
  const win = {
    claude: { use: async n => n === "db" ? db.api : n === "user" ? user : n === "downloads" ? (saveMode === "none" ? null : downloads) : null },
    document, localStorage: { getItem: k => ls.has(k) ? ls.get(k) : null, setItem: (k, v) => ls.set(k, String(v)), removeItem: k => ls.delete(k) },
    matchMedia: () => ({ matches: false, addEventListener() {} }), requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    innerWidth: 800, innerHeight: 600, devicePixelRatio: 1, navigator: { clipboard: null }, getSelection: () => fake("sel"),
    addEventListener() {}, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, console, crypto: globalThis.crypto,
    Blob, URL: URL_, ResizeObserver: function () { return { observe() {} }; }, AudioContext: undefined, performance,
    structuredClone, Promise, Date, Math, JSON
  };
  win.window = win; win.self = win; win.globalThis = win;
  const ctx = vm.createContext(win);
  vm.runInContext(src("schema.js") + "\nthis.STORE = STORE;", ctx);
  vm.runInContext(src("app.js"), ctx, { filename: "app.js" });
  await tick(50);
  return { db, el: id => els[id], saved: () => saved, ls };
}

const fails = [];
const check = (ok, what) => { console.log((ok ? "  ok   " : "  FAIL ") + what); if (!ok) fails.push(what); };

// ---- phase 1: original page, user u1, one chamber with data ----
const original = {
  "data/users/u1/index": { rooms: [{ code: "ABCDE23456", mine: true }], last: "ABCDE23456" },
  "room-ABCDE23456/meta": { owner: "u1", name: null, created: "2026-12-01T00:00:00Z" },
  "room-ABCDE23456/member-friend": { uid: "friend", joined: "2026-12-02T00:00:00Z" },
  "room-ABCDE23456/b-one": { feel: "A", who: "ak", heat: 3, status: "open", title: "First bubble", text: "Something unsaid.", author: "u1", seen: { u1: "2026-12-03T00:00:00Z", friend: "2026-12-04T00:00:00Z" }, created: "2026-12-01T01:00:00Z", order: 1 },
  "room-ABCDE23456/b-two": { feel: "F", who: "me", heat: 5, status: "said", title: "Second bubble", text: "Said it.", author: "u1", toldBy: "u1", created: "2026-12-01T02:00:00Z", order: 2 },
  "room-ABCDE23456/r-b-one-aaaaaa": { bubble: "b-one", by: "friend", type: "hear", text: "I hear you", at: "2026-12-04T00:00:00Z" }
};
console.log("Phase 1: back up the original page");
const p1 = await boot("u1", structuredClone(original));
await p1.el("backupBtn").onclick();
await tick(50);
const file1 = p1.saved();
check(!!file1 && /^pressure-chamber-backup-\d{4}-\d\d-\d\d\.json$/.test(file1.filename), "the backup went through claude.ai's save, as a .json file");
check(/^Saved 1 chamber and 2 bubbles/.test(p1.el("backupMsg").textContent), "it says Saved only after the save went through");
const backup = JSON.parse(file1.data);
check(backup.app === "pressure-chamber" && backup.schema === 1 && backup.by === "u1", "file is labelled, versioned and records who made it");
const room = backup.rooms.ABCDE23456 || {};
check(["meta", "member-friend", "b-one", "b-two", "r-b-one-aaaaaa"].every(k => k in room), "every doc of the chamber is in the file");
check(room["b-one"] && room["b-one"].text === "Something unsaid.", "bubble text is saved exactly");
console.log("  msg: " + p1.el("backupMsg").textContent);

// ---- phase 1b: the viewer cancels, or this view can't save ----
for (const [mode, want] of [["declined", /^Not saved: the save was cancelled/], ["host_unavailable", /can't save files/], ["none", /can't save files/]]) {
  const p = await boot("u1", structuredClone(original), {}, mode);
  await p.el("backupBtn").onclick(); await tick(50);
  const msg = p.el("backupMsg").textContent;
  check(want.test(msg) && !/^Saved/.test(msg), `when the save is ${mode === "none" ? "unavailable" : mode}, it says so and never claims Saved`);
}

// ---- phase 2: the page was deleted; a new copy, empty, and the user has a new id ----
console.log("Phase 2: restore into a brand-new, empty copy (user now u2)");
const p2 = await boot("u2", {});
const fileEl = p2.el("restoreIn");
fileEl.files = [{ text: async () => JSON.stringify(backup) }];
const run = () => Promise.all((fileEl.__handlers.change || []).map(h => h({ target: fileEl })));
await run(); await tick(80);
const s = p2.db.store;
check(["meta", "member-friend", "b-one", "b-two", "r-b-one-aaaaaa"].every(k => `room-ABCDE23456/${k}` in s), "all docs are back in the new copy");
check(s["room-ABCDE23456/meta"].owner === "u2", "chamber ownership moved to the new id");
check(s["room-ABCDE23456/b-one"].author === "u2" && s["room-ABCDE23456/b-two"].toldBy === "u2", "your bubbles are still yours (author/toldBy moved to new id)");
check(s["room-ABCDE23456/b-one"].seen.u2 && s["room-ABCDE23456/b-one"].seen.friend, "seen times kept, yours under the new id");
check(s["room-ABCDE23456/r-b-one-aaaaaa"].by === "friend", "the other person's reply still belongs to them");
check(s["data/users/u2/index"] && s["data/users/u2/index"].rooms.some(r => r.code === "ABCDE23456" && r.mine), "chamber is listed as yours again");
console.log("  msg: " + p2.el("backupMsg").textContent);

// ---- phase 3: restore again after changes: nothing may be overwritten ----
console.log("Phase 3: restore the same file again after editing a bubble");
s["room-ABCDE23456/b-one"].text = "Edited after restore";
const before = p2.db.writes.length;
await run(); await tick(80);
const roomWrites = p2.db.writes.slice(before).filter(([op, path]) => path.startsWith("room-ABCDE23456/") && path !== "room-ABCDE23456/player-u2");
check(s["room-ABCDE23456/b-one"].text === "Edited after restore", "the newer edit was not overwritten");
check(roomWrites.length === 0, "second restore wrote nothing into the chamber" + (roomWrites.length ? ": " + JSON.stringify(roomWrites) : ""));
console.log("  msg: " + p2.el("backupMsg").textContent);

// ---- phase 4: unreadable chamber is skipped, not written blind ----
console.log("Phase 4: a chamber that can't be read is skipped");
const p4 = await boot("u3", {});
p4.db.api.collection = col => ({ onSnapshot(cb, err) { setTimeout(() => err(new Error("denied"))); return () => {}; } });
const f4 = p4.el("restoreIn"); f4.files = [{ text: async () => JSON.stringify(backup) }];
const w4 = p4.db.writes.length;
await Promise.all((f4.__handlers.change || []).map(h => h({ target: f4 }))); await tick(80);
check(!p4.db.writes.slice(w4).some(([, p]) => p.startsWith("room-ABCDE23456/b-")), "no bubbles written into a chamber it couldn't read");
console.log("  msg: " + p4.el("backupMsg").textContent);

// ---- phase 5: junk file ----
const f5 = p4.el("restoreIn"); f5.files = [{ text: async () => "{\"hello\":1}" }];
await Promise.all((f5.__handlers.change || []).map(h => h({ target: f5 }))); await tick(20);
check(/isn't a Pressure Chamber backup/.test(p4.el("backupMsg").textContent), "a file that isn't a backup is refused");

console.log(fails.length ? `\n${fails.length} check(s) failed` : "\nAll backup checks passed");
process.exit(fails.length ? 1 : 0);
