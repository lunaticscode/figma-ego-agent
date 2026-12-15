# figma-ego-agent

유료 Figma API나 토큰 없이, 클로드가 Figma 웹에서 직접 시안을 조회·복제·수정하게 해 주는 Claude Code 스킬입니다.
로그인된 Ego Lite 브라우저에서 Figma를 열고, 편집 화면 안에서 Figma Plugin API를 실행합니다.

## 할 수 있는 일

- 프레임 만들기, 복제, 글자 수정, 섹션 정리
- 프레임 목록, 텍스트, 컴포넌트, 글꼴 조회 (조회 전용 모드)
- 프레임을 PNG로 내보내기

## 준비물

- macOS 또는 Windows, Claude Code
- [Ego Lite](https://lite.ego.app) (`ego-browser` 명령과 스킬 포함)
- Ego Lite 안에서 로그인한 Figma 계정
- Figma 글꼴 설치 프로그램([figma.com/downloads](https://www.figma.com/downloads/))과 시안에 쓰인 글꼴

## 설치

Claude Code에서 실행합니다.

```
/plugin marketplace add lunaticscode/figma-ego-agent
/plugin install figma-ego-agent@figma-ego-agent
```

설치한 뒤 클로드에게 "figma-ego-agent 사전 점검 돌려줘"라고 하면 빠진 준비물을 알려 줍니다.

## 사용 예

```
/figma-ego-agent 새 초안에 알람 앱 화면 3장 그려줘
/figma-ego-agent [Figma 링크] 프레임 목록만 뽑아줘. 수정은 하지 마
/figma-ego-agent [Figma 링크] 사본을 만들어서 로그인 버튼 문구를 "시작하기"로 바꿔줘
```

작업지시서 양식은 [request-template.md](skills/figma-ego-agent/references/request-template.md)에 있습니다.

## 주의할 점

- 실제 Figma 파일을 수정합니다. 기본 동작은 원본을 초안으로 복제해 사본에서만 작업하는 것이지만, 중요한 파일은 먼저 백업하세요.
- 조회 전용 모드는 실수를 막는 장치이고, 완전한 차단은 아닙니다.
- Figma 공식 제품이 아닙니다. Figma 웹이 바뀌면 동작하지 않을 수 있습니다.
- Windows용 점검 스크립트와 안내는 실제 Windows에서 시험하지 않았습니다.

## 라이선스

[MIT](LICENSE)
