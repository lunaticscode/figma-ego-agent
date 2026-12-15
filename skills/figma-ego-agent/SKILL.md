---
name: figma-ego-agent
description: Edit Figma design files for free by driving Figma web in the Ego Lite browser (ego-browser) and running the Figma Plugin API in the page, with no paid Figma API, REST token or MCP connector. Use this skill whenever the user wants Claude to change, duplicate, build or reorganize frames in a Figma file from a spec, work order or 작업지시서, gives a figma.com/design link with edit instructions, says things like "피그마 시안 수정", "프레임 복제해서 반영", "_명세반영", "섹션으로 모아줘", or only wants to look at a file without changing it: list pages, sections, frames and node ids, read texts, components or fonts, check overlaps, or export frames to PNG ("프레임 목록 뽑아줘", "구조 확인", "텍스트 추출", "PNG로 내보내줘"), or asks how to set up or test this free Figma integration on macOS or Windows — even when they don't name Ego Lite or the Plugin API, and even when a Figma MCP connector is missing or read-only.
compatibility: Requires Ego Lite with the ego-browser command and its skill, a Figma account signed in inside Ego Lite, the Figma font installer (FigmaAgent), and the fonts the target file uses. macOS or Windows.
---

# figma-ego-agent

Claude edits a Figma file by opening it in **Ego Lite** (through the `ego-browser` skill) and evaluating JavaScript against the `figma` object that the Figma web editor exposes in the page. Everything happens in the user's own browser session, so it costs nothing beyond Claude usage — but it also means a bad script edits a real file. The workflow below exists to keep the original safe and the result reviewable.

Before any browser step, run `ego-browser skill` and follow that guide (this skill depends on it). Use one ego-browser TaskSpace for the whole job.

## 1. Preflight (once per machine, and whenever something fails)

Run the doctor script for the OS and fix what it reports before touching Figma:

- macOS: `sh <skill>/scripts/doctor.sh`
- Windows (PowerShell): `powershell -ExecutionPolicy Bypass -File <skill>\scripts\doctor.ps1`

It checks the `ego-browser` command, the ego-browser skill, and the Figma font helper on `127.0.0.1:44950` (the request needs an `Origin: https://www.figma.com` header; without it the helper answers 403 and prints nothing). Installation steps are in `references/setup-macos.md` and `references/setup-windows.md`. Installs that need a password or admin rights (font installer, Ego Lite) are the user's to run; downloading the free Pretendard font needs the user's OK first.

## 2. Read-only jobs (조회만)

When the user only wants information (frame lists and node ids, texts, component or font usage, overlap checks, PNG exports) and nothing in the file should change, skip the duplicate:

1. Open the original link and use **its** fileKey in the runner config.
2. Pass `readOnly: true` to every `runInFigma` call. The runner scans your task code (not `figma-lib.js`) and refuses to run if it finds a write: node mutations such as `.remove()`, `.clone()`, `appendChild`, `figma.create*`, property assignments like `.name =` or `.characters =`, and the editing helpers (`st`, `dupTo`, `cl`, `rm`, `fill`, `hug`, `swap`, …). It is a guard against mistakes, not a sandbox, so still write read-only code on purpose. `exportPng` only reads and is fine on the original.
3. Use the read helpers: `G`, `T`/`TS`/`TI`, `N`, `dump`, `kids`, `overlaps`, `log`/`ret`, plus Plugin API reads such as `figma.root.children`, `figma.setCurrentPageAsync(page)` (switching pages does not change the file) and `listAvailableFontsAsync()`.
4. Fonts don't need to be installed just to read text; `characters` and `fontName` work without loading.
5. If the `figma` object is not available because the user only has view access to the original, duplicate to drafts as in section 3 and read the copy instead. Tell the user a draft file was created.

If the job turns into editing partway through, stop using the original: duplicate it (section 3) and continue in the copy without `readOnly`.

## 3. Protect the original

1. Open the original link in Ego Lite. If Figma shows a sign-up dialog or "가입하세요" banner, the Ego Lite profile is not signed in: call `task.handOff()`, ask the user to sign in there, and resume after they confirm. Never type credentials.
2. Duplicate it: file name ▾ → **초안으로 복제 (Duplicate to drafts)** → pick the team → the copy opens as a popup page. Node IDs are preserved in the copy, so IDs from the user's spec still work.
3. Close the original's tab and record the copy's **fileKey** (from `figma.com/design/<fileKey>/…`). Tell the user the new link.
4. Every script you run must first check `figma.fileKey === <copy key>`; the runner below does this for you.

If the user explicitly wants the original edited instead, confirm once in plain words before doing it.

## 4. Check the copy is editable

Run a read-only probe with the runner (section 5): `figma.fileKey`, the page names, and whether every font family used by the target frames is in `figma.listAvailableFontsAsync()`. If a family is missing, Figma will refuse to edit or even move text in it (`unloaded font …` / `could not be loaded`). Fix fonts first (setup references), then reload the tab.

## 5. Running code in Figma

Use the bundled runner instead of hand-rolling `page.evaluate` strings each round. In each round, write a small `.mjs` file and run it with `ego-browser nodejs`. Use a file rather than an inline heredoc so the same steps work on Windows:

```js
// round-03.mjs  (absolute file:// URL to this skill's scripts folder)
const R = await import("file:///ABS/PATH/figma-ego-agent/scripts/figma-runner.mjs");
const cfg = { space: 7, page: "p2", fileKey: "COPY_FILE_KEY" };
// in-page code: figma-lib.js helpers + your task body; the last statement should `return` a value
console.log(await R.runInFigma({ ...cfg, files: [R.LIB, "/ABS/PATH/work/task-03.js"] }));
// render nodes to PNG for review
console.log(await R.exportPng({ ...cfg, ids: ["123:456"], scale: 0.6, outDir: "/ABS/PATH/work/png" }));
```

Run it with `ego-browser nodejs < round-03.mjs` (bash/zsh, Git Bash, cmd). In PowerShell, use `$null | ego-browser nodejs -e "await import('file:///…/round-03.mjs')"`. Whenever you use `-e` from a non-interactive shell, close stdin first (`</dev/null` in bash, `$null |` in PowerShell). Otherwise `ego-browser nodejs -e` waits on the open stdin pipe and never returns. In a human's interactive terminal it exits normally.

- `runInFigma` wraps your code in an async function, refuses to run if the fileKey differs, and returns `{ ERROR }` with a stack instead of throwing. With `readOnly: true` it also refuses code that writes (section 2).
- `figma-lib.js` (loaded first via `R.LIB`) provides helpers such as `G`, `lf`/`st` (load fonts, set text), `T`/`TI` (find text), `dupTo`, `cl`/`after`/`before`, `fill`/`hug`/`hugV`/`hugChain`, `dump`, `overlaps`. Read its header comment for the full list.
- Read the PNGs with your image tool after every meaningful change. The image is the only reliable way to see auto-layout surprises.

Each `page.evaluate` call has a ~14 s limit. Do one screen or one group of frames per call, and never `findAll` across a whole large page.

## 6. Working method

1. **Read before writing.** Look at the target section's children (`dump`) and export the reference frames to PNG. Note which component instances and text styles they use, so you can reuse existing nodes as templates. Clone an existing row, card or text and change it, instead of creating styled nodes from scratch. That keeps "no new styles" true without extra effort.
2. **Prove the approach on one frame**, look at the PNG, fix, then scale out.
3. **Copy, don't modify**: clone the reference frame (`dupTo`), rename it per the user's convention (for example a `_명세반영` suffix), and leave the source frame alone.
4. **Placement**: put new frames in empty space inside the section the user named. Run `overlaps(section)` afterwards. Never move or resize other sections or other teams' screens to make room. If the section has no room, grow it only into free space, or ask. A common good option is a new section `<name>_v2` placed in free canvas space, holding only the new frames in spec order, with a heading text cloned from an existing title.
5. **Report**: finish with a table of every created frame (name, node id) and the copy link. List the judgment calls you made where the spec was ambiguous, and anything you could not verify.

## 7. Gotchas learned the hard way

See `references/troubleshooting.md` for the full table. The ones that cost the most time:

- Load fonts **before** `appendChild`/moving a node that contains text: `await lf(node)`. A failed append can leave a stray clone in the original parent; check for it and clean it up.
- `findAll(n => n.name === "button")` also matches instances nested inside other instances. Swapping those throws "would create a cycle". Filter with `n.parent.type !== "INSTANCE"`.
- After changing content, auto-layout parents that are `FIXED` height clip or overlap. Set `layoutSizingVertical = "HUG"` up the chain (`hugChain`). Don't blanket-apply sizing changes to frames *inside* instances; it squashes components.
- When you resize a frame, absolutely-positioned children with CENTER/SCALE constraints (scrollbars and similar) move or stretch. Reset their size and position from the source frame.
- `setPluginData` is unavailable (no plugin id). Keep state in your round files, not in the document.
- If the user clicks inside Ego Lite during a run, ego-browser hard-stops ("control is with the user"). Stop and ask them to say 계속 진행. Don't route around it.
- Hidden instance children (counts, badges) can reappear after `swapComponent`; re-hide them.

## 8. Cost note for the user

Figma web, the Plugin API, Pretendard and the font installer are free. Things worth mentioning: a free Figma plan may have a file-count limit (the duplicate is a new file), org plans may count editing toward seats, and Claude usage is the one real cost. Many PNG reviews on a big job use a lot of it.

## References

- `references/setup-macos.md`, `references/setup-windows.md`: install and verify Ego Lite, ego-browser, fonts and the font helper; a 10-minute self-test.
- `references/troubleshooting.md`: symptoms → fixes.
- `references/request-template.md`: a copy-paste work-order template for users.
