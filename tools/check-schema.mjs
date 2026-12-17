#!/usr/bin/env node
// Refuses any change that would make saved chamber data invisible to the app.
//
// It checks that:
//   1. every storage name in schema.lock.json still comes out of schema.js unchanged
//   2. app.js only reaches the database through STORE (no hand-typed paths)
//   3. every saved field and tag value the lock lists is still read by app.js
//   4. schema.lock.json itself only ever grows: compared with the base commit
//      (BASE env var, or HEAD), nothing in it may be removed or changed
//
// Run: node tools/check-schema.mjs
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = f => readFileSync(root + f, "utf8");
const errors = [];
const fail = msg => errors.push(msg);

const lock = JSON.parse(read("schema.lock.json"));
const app = read("app.js");

// 1. storage names
const ctx = {};
vm.runInNewContext(read("schema.js") + "\nthis.STORE = STORE;", ctx);
const STORE = ctx.STORE;
// call each path helper with its parameter names in capitals: room(code) -> "room-CODE"
const params = fn => String(fn).split("=>")[0].replace(/[()\s]/g, "").split(",").filter(Boolean);
const actual = {};
for (const [k, v] of Object.entries(STORE)) {
  if (k === "version") continue;
  actual[k] = typeof v === "string" ? v : v(...params(v).map(p => p.toUpperCase()));
}
for (const [k, want] of Object.entries(lock.paths)) {
  if (!(k in actual)) fail(`schema.js no longer has STORE.${k} (was "${want}")`);
  else if (actual[k] !== want) fail(`STORE.${k} changed: "${want}" -> "${actual[k]}"`);
}
if (STORE.version < lock.version) fail(`STORE.version went down: ${lock.version} -> ${STORE.version}`);

// 2. no hand-typed database paths in app.js
const raw = [/["'`]room-/, /data\/users\//, /startsWith\(["'`](b|r|member|player)-/, /=== ["']meta["']/];
app.split("\n").forEach((line, i) => {
  if (raw.some(re => re.test(line))) fail(`app.js:${i + 1} types a storage name by hand; use STORE instead:\n    ${line.trim()}`);
});

// 3. fields and tag values still read
const body = name => {
  const start = app.indexOf(`function ${name}(`);
  if (start < 0) { fail(`app.js no longer has ${name}()`); return ""; }
  return app.slice(start, app.indexOf("\n}\n", start));
};
const bubble = body("clean"), reply = body("cleanReply");
for (const f of lock.bubbleFields) if (!new RegExp(`\\bb\\.${f}\\b`).test(bubble)) fail(`clean() no longer reads bubble field "${f}"`);
for (const f of lock.replyFields) if (!new RegExp(`\\bv\\.${f}\\b`).test(reply)) fail(`cleanReply() no longer reads reply field "${f}"`);
for (const f of lock.otherFields) if (!new RegExp(`\\b${f}\\b`).test(app)) fail(`app.js no longer uses saved field "${f}"`);

const literal = name => {
  const at = app.indexOf(`const ${name} = `);
  if (at < 0) { fail(`app.js no longer defines ${name}`); return {}; }
  let i = app.indexOf("{", at), depth = 0, j = i;
  for (; j < app.length; j++) { if (app[j] === "{") depth++; else if (app[j] === "}" && --depth === 0) break; }
  return vm.runInNewContext("(" + app.slice(i, j + 1) + ")");
};
for (const [name, keys] of Object.entries(lock.values)) {
  const have = Object.keys(literal(name));
  for (const k of keys) if (!have.includes(k)) fail(`${name} lost the saved value "${k}": bubbles tagged with it would be re-tagged`);
}

// 4. the lock only grows
const base = process.env.BASE || "HEAD";
let old = null;
try { old = JSON.parse(execFileSync("git", ["show", `${base}:schema.lock.json`], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })); } catch {}
if (old) {
  for (const [k, v] of Object.entries(old.paths)) if (lock.paths[k] !== v) fail(`schema.lock.json: paths.${k} was "${v}" in ${base}; it can't be changed or removed`);
  for (const list of ["bubbleFields", "replyFields", "otherFields"])
    for (const f of old[list]) if (!lock[list].includes(f)) fail(`schema.lock.json: ${list} lost "${f}" (it was in ${base})`);
  for (const [name, keys] of Object.entries(old.values))
    for (const k of keys) if (!(lock.values[name] || []).includes(k)) fail(`schema.lock.json: values.${name} lost "${k}" (it was in ${base})`);
  if (lock.version < old.version) fail(`schema.lock.json: version went down`);
}

if (errors.length) {
  console.error("\nSchema check FAILED: this change would hide saved chamber data.\n");
  errors.forEach(e => console.error(" - " + e));
  console.error("\nOld names must stay. To store something new, add a new name to schema.js and schema.lock.json.\n");
  process.exit(1);
}
console.log("Schema check passed: every saved name is still where the app looks for it.");
