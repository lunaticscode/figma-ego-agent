// figma-runner.mjs — run code inside a Figma web tab driven by ego-browser.
// Load from an `ego-browser nodejs` round file:
//   const R = await import("file:///ABS/PATH/figma-ego-agent/scripts/figma-runner.mjs");
// `taskSpace` is a global provided by the ego-browser runtime.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const LIB = path.join(here, "figma-lib.js");

async function pageOf(space, page) {
  if (typeof taskSpace !== "function") throw new Error("Run this inside `ego-browser nodejs` (taskSpace is missing).");
  const task = await taskSpace(space);
  return task.page(page || "p1");
}

function guardWrap(fileKey, body) {
  if (!fileKey) throw new Error("fileKey is required (the copy's key, or the original's for a read-only job) — refusing to run unguarded.");
  return `(async () => {
  if (typeof figma === "undefined") return { ERROR: "figma object not available on this page (open the file in the editor; reload if needed)" };
  if (figma.fileKey !== ${JSON.stringify(fileKey)}) return { ERROR: "WRONG FILE: page has " + figma.fileKey + ", expected ${fileKey}. Nothing was run." };
  try {
${body}
  } catch (e) { return { ERROR: String((e && e.stack) || e) }; }
})()`;
}

// Write calls that readOnly mode refuses: Plugin API mutations and the figma-lib.js helpers that edit.
// A pattern check, not a sandbox: it stops mistakes, not code written to get around it.
const WRITE_PATTERNS = [
  /\.(remove|appendChild|insertChild|clone|resize|resizeWithoutConstraints|rescale|swapComponent|detachInstance|createInstance|setProperties|setBoundVariable|setPluginData|setSharedPluginData|setRelaunchData|setRange\w+|set\w+StyleIdAsync|setReactionsAsync)\s*\(/,
  /\bfigma\.(create\w+|group|ungroup|flatten|union|subtract|intersect|exclude|combineAsVariants|importComponentByKeyAsync|importStyleByKeyAsync)\s*\(/,
  /\.(x|y|name|characters|fills|strokes|strokeWeight|effects|visible|locked|opacity|rotation|cornerRadius|fontSize|fontName|textCase|textDecoration|lineHeight|letterSpacing|textAlignHorizontal|textAlignVertical|layoutMode|layoutSizingHorizontal|layoutSizingVertical|layoutAlign|layoutGrow|layoutPositioning|primaryAxisSizingMode|counterAxisSizingMode|primaryAxisAlignItems|counterAxisAlignItems|itemSpacing|padding\w*|constraints|clipsContent|fillStyleId|strokeStyleId|textStyleId|effectStyleId|description)\s*(=(?!=)|\+=|-=)/,
  /(^|[^\w.])(st|dupTo|cl|after|before|cto|rm|fill|hug|hugV|hugChain|swap)\s*\(/,
];

function findWrites(src) {
  const hits = [];
  src.split("\n").forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, "");
    if (WRITE_PATTERNS.some((re) => re.test(code))) hits.push(`${i + 1}: ${line.trim()}`);
  });
  return hits;
}

/**
 * Concatenate `files` (lib first, task last) and evaluate them in the page, guarded by fileKey.
 * readOnly: refuse to run if the task code (everything except LIB) contains a write call.
 */
export async function runInFigma({ space, page, fileKey, files = [], code = "", readOnly = false }) {
  let body = "";
  const hits = [];
  for (const f of files) {
    const src = await fs.readFile(f, "utf8");
    if (readOnly && path.resolve(f) !== LIB) hits.push(...findWrites(src).map((h) => `${path.basename(f)}:${h}`));
    body += src + "\n";
  }
  if (readOnly) hits.push(...findWrites(code).map((h) => `code:${h}`));
  if (hits.length) return { ERROR: "READ-ONLY: write calls found, nothing was run.\n" + hits.join("\n") };
  body += code;
  const p = await pageOf(space, page);
  return p.evaluate(guardWrap(fileKey, body));
}

/** Export nodes to PNG files (one evaluate per node to stay under the time limit). Read-only; safe on the original. */
export async function exportPng({ space, page, fileKey, ids = [], scale = 1, outDir }) {
  if (!outDir) throw new Error("outDir is required");
  const p = await pageOf(space, page);
  await fs.mkdir(outDir, { recursive: true });
  const out = [];
  for (const id of ids) {
    const body = `const n = figma.getNodeById(${JSON.stringify(id)}); if (!n) return { ERROR: "missing ${id}" };
    const b = await n.exportAsync({ format: "PNG", constraint: { type: "SCALE", value: ${Number(scale)} } });
    return { b64: figma.base64Encode(b), name: n.name };`;
    const r = await p.evaluate(guardWrap(fileKey, body));
    if (!r || r.ERROR) { out.push({ id, error: r && r.ERROR }); continue; }
    const file = path.join(outDir, id.replace(/[:;]/g, "-") + ".png");
    await fs.writeFile(file, Buffer.from(r.b64, "base64"));
    out.push({ id, name: r.name, file });
  }
  return out;
}
