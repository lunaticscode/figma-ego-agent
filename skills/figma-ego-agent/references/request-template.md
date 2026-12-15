# Work-order template (give this to users)

```
/figma-ego-agent 로 Figma 작업을 해줘.
- 원본: [원본 링크]  → 절대 수정하지 말고 「초안으로 복제」만 해줘.
- 작업은 사본에서만 하고, 모든 스크립트는 figma.fileKey가 사본 키인지 먼저 확인해.
- 대상: 섹션 [섹션 이름]([node id]). 이 섹션 밖의 화면은 고치지 마.
- 기존 컴포넌트·텍스트 스타일·색상만 쓰고, 새 스타일은 만들지 마.
- 기존 프레임은 지우지 말고 복제해서 고치고, 이름 끝에 「_명세반영」을 붙여.
- 지시 내용:
[작업지시서 붙여넣기]
- 끝나면 프레임마다 이미지로 내보내서 확인하고, 프레임 목록(이름, node id)을 알려줘.
```

Read-only work order (nothing is duplicated or changed):

```
/figma-ego-agent 로 조회만 해줘. 파일은 절대 수정하지 마.
- 파일: [링크]
- 대상: 섹션 [섹션 이름]([node id])
- 알려줄 것: [예: 프레임 목록(이름, node id), 화면별 텍스트, 사용된 컴포넌트·폰트, 겹치는 프레임]
- 필요하면 프레임을 PNG로 내보내줘.
```

Follow-up requests that work well:
- `[섹션 이름]_v2 섹션을 만들어서 수정된 프레임만 지시서 순서대로 모아줘.` Create the section in free canvas space, one row per spec item with a cloned heading, and move (not copy) the frames.
- `프레임 목록을 표로 다시 정리해줘` / `이 프레임만 다시 고쳐줘 (node id)`.

When the spec is ambiguous, pick the reading closest to the existing screens. Make it and list the choice in the final report rather than stopping to ask about every detail. Do stop and ask when the choice would touch other screens, the original file, or anything outside the named section.
