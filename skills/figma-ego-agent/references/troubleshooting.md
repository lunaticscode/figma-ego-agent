# Troubleshooting

| Symptom | Fix |
|---|---|
| Figma shows a sign-up dialog / "가입하세요" banner, or figma.com/files redirects to login | The Ego Lite profile isn't signed in (sign-ins in Chrome or Claude's in-app browser don't count). `task.handOff()`, ask the user to sign in in Ego Lite, resume after they confirm, then reload the file. |
| "이 파일은 보기와 댓글 달기만 가능합니다" (view only) | Expected for the original. Duplicate to drafts and work in the copy. Never click "편집 권한 요청" (request edit access) for the user. |
| `figma is not defined` / runner says figma object not available | Make sure the tab is the editor (`/design/…`), not the file browser. Reload. If it still fails, run any plugin once from the menu and retry. |
| `unloaded font "X"` on appendChild / characters | Call `await lf(node)` on the node (or its source) first. If an append failed after `clone()`, a stray clone may sit in the source's parent with the source's name. Find and remove it. |
| `The font "X" could not be loaded` / font count 0 | The family isn't available to Figma web. Run the doctor script. Install the font (on Windows, "Install for all users"). Install or start FigmaAgent, then **reload the tab**. If the helper answers but Figma still shows 0, check the browser's local-network-access permission for figma.com. |
| Font helper `curl` prints nothing | Add `-H "Origin: https://www.figma.com"` (otherwise 403). On Windows use `curl.exe`. |
| `Cannot swap main component, change would create a cycle` | You matched a nested instance with the same name (e.g. a `button` inside a `button`). Filter `n.parent.type !== "INSTANCE"`. |
| Content overlaps or gets clipped after edits | Auto-layout parents with FIXED height. Use `hugV` up the chain (`hugChain`), then grow the page frame to its content. A detached or cloned child may be `FILL` vertically; set it to `HUG`. |
| Inner component layout squashed | You changed sizing on frames inside instances. Rebuild that frame from the source rather than trying to undo overrides. |
| Scrollbar or overlay moved/stretched after resizing a frame | It has CENTER/SCALE constraints. Set vertical constraint `MIN` and copy size and position from the source frame. |
| Hidden counters/badges reappear after `swapComponent` | Overrides reset on swap. Re-hide them after swapping. |
| `page.evaluate exceeded its 14000ms` | Split the work: one frame or screen per call. Avoid page-wide `findAll`; search inside the section. |
| `setPluginData` / `getPluginData` error (no plugin id) | Not available in this mode. Keep state in round files, or derive it from the document (e.g. max bottom of children). |
| ego-browser: "Control of this task space is with the user" | The user clicked in Ego Lite. Hard stop: tell the user and wait for "계속 진행", then `takeOverTaskSpace(id)`. |
| `ego-browser nodejs -e …` never returns (from Claude or a script) | stdin is an open non-terminal pipe and `-e` waits on it. Add `</dev/null` (bash) or prefix `$null \|` (PowerShell), or use `ego-browser nodejs < file.mjs`. |
| `SyntaxError: await is only valid …` | The shell mangled an inline script (common in PowerShell). Write a `.mjs` file and `await import()` it. |
| `ego-browser` not found | Finish Ego Lite onboarding. macOS: add `~/.local/bin` to PATH. Windows: open a new PowerShell window. |
| `Unknown command: skill` | Ego Lite is older than the ego-browser skill. `ego-browser upgrade` (ask the user first). |
| Growing a section overlaps another section | Don't move other sections. Shrink back, use empty space inside the section, or create a `<name>_v2` section in free canvas space. |
| The in-app browser pane can't sign in or shows a different account | It's a separate profile. Use Ego Lite for this skill. |
