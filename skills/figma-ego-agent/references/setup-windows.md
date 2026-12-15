# Setup and self-test — Windows 10/11 (PowerShell)

Run `powershell -ExecutionPolicy Bypass -File scripts\doctor.ps1` first; it tells you which steps are still needed.

## 1. Ego Lite + ego-browser
1. Download the Windows installer from `lite.ego.app` and run it. If "Windows protected your PC" (SmartScreen) appears: More info → Run anyway.
2. Finish onboarding (importing another browser's data is optional and brings sign-ins along). Onboarding registers `ego-browser`, **but only for terminals opened afterwards — open a new PowerShell window.**
3. Check the Claude Code skill: `%USERPROFILE%\.claude\skills\ego-browser\SKILL.md`. If it's missing, finish Ego Lite onboarding (see `lite.ego.app`) and restart Claude Code.
4. Verify in a new PowerShell:
   ```powershell
   Get-Command ego-browser
   ego-browser --version
   ego-browser nodejs -e "console.log('ego-browser ready')"
   Test-Path "$env:USERPROFILE\.claude\skills\ego-browser\SKILL.md"
   ```
   A `[ego-browser:notice] … update is available` line is fine.

PowerShell notes for Claude: there is no heredoc. Don't pass multi-line scripts or scripts with double quotes to `-e`. Windows PowerShell 5.1 drops the inner quotes. Write a UTF-8 `.mjs` file with your file tool and run `ego-browser nodejs -e "await import('file:///C:/path/round-01.mjs')"` (forward slashes). In cmd, `ego-browser nodejs < C:\path\round-01.mjs` also works. Keep non-ASCII text (Korean) inside the file, never in `-e`.

## 2. Fonts used by the file (e.g. Pretendard)
From `github.com/orioncactus/pretendard` → Releases → zip → `public\static\*.otf` (9 files): select all → right-click → **Install for all users**. On Windows 11 it's under "Show more options". Approve the admin prompt. A plain "Install" (current user only) may not be seen by Figma's font helper. The fonts should appear in `C:\Windows\Fonts`.

## 3. Figma font installer (FigmaAgent)
`figma.com/downloads` → Font installers → Windows (admin prompt; the user installs it). The Figma desktop app includes the same helper.
```powershell
curl.exe -s -H "Origin: https://www.figma.com" http://127.0.0.1:44950/figma/version
```
Use `curl.exe`. In PowerShell 5.1, plain `curl` is an alias for Invoke-WebRequest. Without the `Origin` header the helper answers 403 and prints nothing.

## 4. Sign in to Figma inside Ego Lite, then 5. reload the tab
Same as macOS: sign-ins aren't shared between browsers, and you need to reload after installing fonts or the helper. If the browser asks for local network access, allow it.

## Self-test (10 min, on a blank draft file)
0. `ego-browser --version`; `ego-browser nodejs -e "console.log('ego-browser ready')"`; `ego-browser skill | Select-Object -Last 1`
1. `curl.exe -s -H "Origin: https://www.figma.com" http://127.0.0.1:44950/figma/font-files | Select-String -Pattern Pretendard -Quiet` → `True`
2. In Ego Lite: Figma home → Drafts → New design file; note the fileKey.
3. DevTools console: **Ctrl+Shift+J** (type `allow pasting` if asked). Same snippets as the macOS self-test, steps 3–4.
4. Ask Claude: `/figma-ego-agent [test file link] — check the fileKey and fonts, create a "연동 테스트" frame, export it as an image and show me.`

These Windows commands follow the ego-browser skill's Windows guidance and PowerShell semantics. They have not been run on a Windows machine by the skill author, so report anything that behaves differently.
