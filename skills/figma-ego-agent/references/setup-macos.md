# Setup and self-test — macOS

Run `sh scripts/doctor.sh` first; it tells you which of these steps are still needed.

## 1. Ego Lite + ego-browser
1. Download Ego Lite from `lite.ego.app`, install to `/Applications`, launch it.
2. Finish onboarding. Importing another browser's data is optional (it brings sign-ins along). Onboarding registers `ego-browser` in `~/.local/bin`.
3. Check the Claude Code skill: `~/.claude/skills/ego-browser/SKILL.md`. If it's missing, finish Ego Lite onboarding (see `lite.ego.app`) and restart Claude Code.
4. Verify:
   ```bash
   command -v ego-browser
   ego-browser --version
   ego-browser nodejs -e "console.log('ego-browser ready')"
   ```
   A `[ego-browser:notice] … update is available` line is fine. `command not found` → `export PATH="$HOME/.local/bin:$PATH"` (add it to `~/.zshrc`).

## 2. Fonts used by the file (e.g. Pretendard)
Free (OFL) from `github.com/orioncactus/pretendard` → Releases → zip → `public/static/*.otf` (9 files). Double-click to install, or:
```bash
cp ~/Downloads/Pretendard-1.3.9/public/static/Pretendard-*.otf ~/Library/Fonts/
```
Claude may download and copy these for the user only after the user agrees.

## 3. Figma font installer (FigmaAgent)
`figma.com/downloads` → Font installers → macOS. Needs an admin password, so the user installs it. The Figma desktop app includes the same helper.
```bash
curl -s -H "Origin: https://www.figma.com" \
  http://127.0.0.1:44950/figma/version
```
→ `{"version":…,"package":"…"}`. Without the `Origin` header the helper answers 403 and prints nothing.

## 4. Sign in to Figma inside Ego Lite
Ego Lite, Claude's in-app browser and Chrome don't share sign-ins. Sign in at figma.com in Ego Lite; it persists.

## 5. Reload
After installing fonts or the helper, reload the Figma tab. If the browser asks to let figma.com access other apps/services on this device, allow it.

## Self-test (10 min, on a blank draft file)
0. `ego-browser --version`; `ego-browser nodejs -e "console.log('ego-browser ready')"`; `ego-browser skill | tail -1` → ends with `[ego-browser:skill] end of guide …`
1. ```bash
   curl -s -H "Origin: https://www.figma.com" \
     http://127.0.0.1:44950/figma/font-files | grep -o Pretendard | head -1
   ```
   → `Pretendard`
2. In Ego Lite: Figma home → Drafts → New design file. Note the fileKey from the URL.
3. DevTools console (⌘⌥J; type `allow pasting` if asked):
   ```js
   ({ fileKey: figma.fileKey, page: figma.currentPage.name,
      pretendard: (await figma.listAvailableFontsAsync()).filter(f => f.fontName.family === "Pretendard").length })
   ```
   → fileKey matches, `pretendard: 9`.
4. Write test (replace the key; a different file stops without changes):
   ```js
   (async () => {
     if (figma.fileKey !== "TEST_FILE_KEY") throw new Error("다른 파일입니다. 중단");
     await figma.loadFontAsync({ family: "Pretendard", style: "Regular" });
     const f = figma.createFrame(); f.name = "연동 테스트"; f.resize(320, 120);
     const t = figma.createText(); t.fontName = { family: "Pretendard", style: "Regular" };
     t.characters = "연동 테스트 성공"; t.fontSize = 20; t.x = 24; t.y = 44; f.appendChild(t);
     figma.viewport.scrollAndZoomIntoView([f]); return "생성 완료";
   })()
   ```
   Clean up: `figma.currentPage.findOne(n => n.name === "연동 테스트")?.remove();`
5. Ask Claude: `/figma-ego-agent [test file link] — check the fileKey and fonts, create a "연동 테스트" frame, export it as an image and show me.`
