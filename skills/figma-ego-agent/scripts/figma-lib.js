// figma-lib.js — helpers evaluated INSIDE the Figma page (prepended by runInFigma).
// Plain statements only (no import/export). Your task file runs after this and should `return` a value.
//
//   G(id)                 node by id (sync; fine in the web editor)
//   lf(node)              load every font used by text in node (call before editing/moving text)
//   st(textNode, str)     load fonts + set characters
//   T(root, s) / TS / TI  find text exactly / all exact / containing
//   N(root, name)         find node by name
//   dupTo(parent, id, name, x, y)  clone node `id` into parent at x,y (fonts loaded first)
//   cl(ref) / after(n, ref) / before(n, ref) / cto(src, parent, idx)  clone & insert in auto layout
//   rm(n)                 remove if present
//   fill(n) / hug(n) / hugV(n)  layoutSizingHorizontal FILL / HUG, vertical HUG (errors ignored)
//   hugChain(n, stop)     set HUG on every auto-layout ancestor up to `stop`
//   swap(inst, variantId) swapComponent to a variant node id
//   dump(n, depth)        compact tree text (type, name, id, size, auto-layout, text, instance variant)
//   kids(section)         one line per child: id | type | name | x,y wxh
//   overlaps(section)     list of child pairs whose bounds intersect, plus children outside the section
//   log(...) / ret        collect lines; `return ret.join("\n")` at the end

const G = (id) => figma.getNodeById(id);
const _fonts = new Set();
async function lf(node) {
  const texts = node.type === "TEXT" ? [node] : (node.findAllWithCriteria ? node.findAllWithCriteria({ types: ["TEXT"] }) : []);
  for (const t of texts) {
    const len = t.characters.length;
    const fonts = len ? t.getRangeAllFontNames(0, len) : [t.fontName];
    for (const f of fonts) {
      if (f === figma.mixed) continue;
      const k = f.family + "|" + f.style;
      if (!_fonts.has(k)) { await figma.loadFontAsync(f); _fonts.add(k); }
    }
  }
}
async function st(t, s) { if (!t) throw new Error("st: no text node for " + JSON.stringify(s)); await lf(t); t.characters = s; return t; }
const T = (root, s) => root.findOne((n) => n.type === "TEXT" && n.characters.trim() === s);
const TS = (root, s) => root.findAll((n) => n.type === "TEXT" && n.characters.trim() === s);
const TI = (root, s) => root.findOne((n) => n.type === "TEXT" && n.characters.includes(s));
const N = (root, s) => root.findOne((n) => n.name === s);
async function dupTo(parent, id, name, x, y) {
  const src = typeof id === "string" ? G(id) : id; if (!src) throw new Error("dupTo: missing " + id);
  await lf(src); const c = src.clone(); parent.appendChild(c);
  if (x !== undefined) c.x = x; if (y !== undefined) c.y = y; if (name) c.name = name; return c;
}
function after(n, ref) { ref.parent.insertChild(ref.parent.children.indexOf(ref) + 1, n); return n; }
function before(n, ref) { ref.parent.insertChild(ref.parent.children.indexOf(ref), n); return n; }
function cl(ref) { return after(ref.clone(), ref); }
function cto(src, parent, idx) { const c = src.clone(); if (idx === undefined) parent.appendChild(c); else parent.insertChild(idx, c); return c; }
function rm(n) { if (n && !n.removed) n.remove(); }
function fill(n) { try { n.layoutSizingHorizontal = "FILL"; } catch (e) {} return n; }
function hug(n) { try { n.layoutSizingHorizontal = "HUG"; } catch (e) {} return n; }
function hugV(n) { try { n.layoutSizingVertical = "HUG"; } catch (e) {} return n; }
function hugChain(n, stop) { let p = n.parent; while (p && p !== stop && p.type !== "SECTION" && p.type !== "PAGE") { if (p.layoutMode && p.layoutMode !== "NONE") hugV(p); p = p.parent; } }
function swap(inst, variantId) { inst.swapComponent(G(variantId)); return inst; }
function dump(n, maxD, d = 0, out = []) {
  const pad = "  ".repeat(d);
  let s = `${pad}${n.type} "${n.name}" [${n.id}] ${Math.round(n.width || 0)}x${Math.round(n.height || 0)}@${Math.round(n.x || 0)},${Math.round(n.y || 0)}`;
  if (n.layoutMode && n.layoutMode !== "NONE") s += ` AL:${n.layoutMode[0]} gap${n.itemSpacing}`;
  if (n.visible === false) s += " HIDDEN";
  if (n.type === "TEXT") s += ` «${n.characters.replace(/\n/g, "⏎").slice(0, 100)}»`;
  if (n.type === "INSTANCE") { try { const mc = n.mainComponent; s += ` ⇒${mc && mc.parent && mc.parent.type === "COMPONENT_SET" ? mc.parent.name + "/" : ""}${mc ? mc.name : "?"}${mc ? " (" + mc.id + ")" : ""}`; } catch (e) {} }
  out.push(s);
  if (d < (maxD || 3) && "children" in n && !(n.type === "INSTANCE" && d > 0)) for (const c of n.children) dump(c, maxD, d + 1, out);
  else if ("children" in n && n.children.length) out.push(pad + "  …" + n.children.length + " children");
  return d === 0 ? out.join("\n") : out;
}
function kids(sec) { return sec.children.map((c) => `${c.id} | ${c.type} | ${c.name} | ${Math.round(c.x)},${Math.round(c.y)} ${Math.round(c.width)}x${Math.round(c.height)}`).join("\n"); }
function overlaps(sec) {
  const bb = (n) => [n.x, n.y, n.x + n.width, n.y + n.height];
  const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const ks = sec.children.filter((n) => n.visible !== false), res = [];
  for (let i = 0; i < ks.length; i++) {
    const a = bb(ks[i]);
    if (sec.type === "SECTION" && (a[0] < 0 || a[1] < 0 || a[2] > sec.width || a[3] > sec.height)) res.push("OUTSIDE " + ks[i].id + " " + ks[i].name);
    for (let j = i + 1; j < ks.length; j++) if (hit(a, bb(ks[j]))) res.push("OVERLAP " + ks[i].id + " " + ks[i].name + " <> " + ks[j].id + " " + ks[j].name);
  }
  return res;
}
const ret = [];
function log(...a) { ret.push(a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" ")); }
