# 읽기 인덱스·테마·타이포그래피 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 최신 글·카테고리·태그의 역할을 분리한 홈과, 자체 제공 Pretendard 및 시스템/라이트/다크 테마를 갖춘 읽기 화면을 만든다.

**Architecture:** 콘텐츠 쿼리는 `src/lib/posts.ts`에서 최신 12개를 명시적으로 자르고, 기존 카테고리·태그 정적 경로는 그대로 재사용한다. 테마 선택은 초기 인라인 스크립트가 `html[data-theme]`를 먼저 적용하고 헤더의 라디오 그룹이 저장·변경을 담당한다. Markdown 표는 `<!-- table-nowrap -->` 주석을 바로 다음 GFM 표의 `table-nowrap` 클래스로 바꾸는 작은 Remark 플러그인으로, 기본 줄바꿈을 깨지 않고 예외만 표시한다.

**Tech Stack:** Astro 7, TypeScript, Astro content collections, Remark/GFM, CSS custom properties, Vitest, Playwright

**Spec:** `docs/superpowers/specs/2026-09-27-reading-index-theme-and-typography-design.md`

## Global Constraints

- `main` 브랜치에서 작업하며, 별도 브랜치나 worktree를 만들지 않는다.
- 공개 글 URL `/{category}/{slug}/`, 기존 카테고리·태그 경로, Markdown의 정적 렌더링을 바꾸지 않는다.
- Pretendard는 공식 `orioncactus/pretendard` 릴리스 `v1.3.9`의 Variable WOFF2 한 파일을 자체 제공하고, 같은 배포물의 SIL Open Font License와 출처·SHA-256을 저장소에 둔다.
- 외부 글꼴 CDN, 새 런타임 의존성, 검색, 댓글, 자동 RSS, 다국어, 페이지네이션·무한 스크롤, 별도 전체 아카이브, 썸네일·캐러셀은 추가하지 않는다.
- 기본 표 셀은 줄바꿈을 허용한다. `<!-- table-nowrap -->` 바로 다음의 명령·경로·식별자·숫자 표만 `table-nowrap`로 가로 스크롤할 수 있다.
- Mermaid는 계속 build-time SVG로 렌더링하며, 잘못된 Mermaid는 검증 또는 빌드를 실패시킨다.
- `dist/`나 임시 Markdown fixture를 쓰는 Vitest 파일은 파일 단위로 직렬 실행한다.
- 모든 제품 커밋은 서명하고 Angular 형식의 한글 제목과 아래 트레일러를 사용한다. GPG 암호를 요구하면 즉시 멈추고 사용자에게 알린다.

```text
Co-authored-by: Codex (AI-generated) <codex@namonak.dev>
```

## Review Focus

- 저장된 `dark` 선택: CSS가 내려오기 전에 문서의 `data-theme`가 다크 토큰을 가리키고, 라디오 선택도 다크로 동기화되어야 한다. — Task 2의 Playwright 초기화 테스트.
- `system` 선택 뒤 OS 색상 변경: 저장값은 `system`으로 남고 화면은 새 시스템 색상에 맞춰 바뀌어야 한다. — Task 2의 `emulateMedia` 테스트.
- 최신 12개에 들어온 한국어 태그: URL 인코딩한 태그 링크가 정적 태그 경로와 정확히 일치해야 한다. — Task 1의 임시 최신 글 fixture 빌드 테스트.
- 설명형 표: 작은 화면에서 문서 전체 폭을 넓히지 않고 셀 안에서 줄바꿈되어야 한다. — Task 3의 모바일 Playwright 테스트.
- 숫자 표: `table-nowrap`만 내부 가로 스크롤하고, 다른 표에는 이 클래스가 붙지 않아야 한다. — Task 3의 fixture 빌드·모바일 Playwright 테스트.

---

### Task 1: 홈을 최신 12개와 링크형 주제 인덱스로 만든다

**Files:**

- Create: `vitest.config.ts`
- Create: `tests/home-navigation.test.ts`
- Modify: `tests/posts.test.ts`
- Modify: `src/lib/posts.ts`
- Modify: `src/pages/index.astro`
- Modify: `src/components/PostCard.astro`
- Modify: `e2e/home.spec.ts`

**Interfaces:**

- Consumes: 날짜 내림차순 공개 글 배열 `readonly T[]`
- Produces: `getRecentPosts<T extends PostEntry>(posts: readonly T[], limit: number): T[]` 및 기존 카테고리·태그 정적 경로를 가리키는 홈 링크

- [ ] **Step 1: 최신 글 범위와 정적 홈 탐색의 실패 테스트를 작성한다.**

`tests/posts.test.ts`에 13개의 발행 글을 만들어 `getRecentPosts(entries, 12)`가 최신 12개만, 2개 입력은 2개만 반환한다고 검증한다. `tests/home-navigation.test.ts`는 `src/content/blog/test-home-navigation/korean-tag.md` fixture를 `publishedAt: 2099-01-01`, `category: "test-home-navigation"`, 태그 `ai-agent`, `우선순위큐`로 만들고 `npm run build` 뒤 `dist/index.html`을 읽는다. 홈에는 정확히 12개의 `.post-card`, `/categories/`, `/categories/ai/`, `/tags/ai-agent/`, `/tags/%EC%9A%B0%EC%84%A0%EC%88%9C%EC%9C%84%ED%81%90/`가 있어야 한다. `finally`에서 fixture와 빈 디렉터리만 제거한다.

`vitest.config.ts`에는 다음 설정을 넣어 기존 빌드 테스트와 새 fixture 빌드가 같은 `dist/`를 동시에 쓰지 않게 한다.

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { fileParallelism: false },
});
```

- [ ] **Step 2: 현재 상태에서 테스트가 실패하는지 확인한다.**

Run: `npx vitest run tests/posts.test.ts tests/home-navigation.test.ts`

Expected: `getRecentPosts`가 없고, 홈은 모든 글을 렌더링하며 카테고리·태그가 텍스트뿐이어서 실패한다.

- [ ] **Step 3: 최신 글 쿼리와 홈 마크업을 구현한다.**

`src/lib/posts.ts`에 `getRecentPosts`를 추가한다. 이 함수는 이미 공개·날짜순인 배열을 `slice(0, limit)`만 하며 재정렬하거나 draft를 다시 해석하지 않는다.

`src/pages/index.astro`는 `getRecentPosts(posts, 12)`만 카드에 전달한다. 섹션의 수량 문구는 전체 게시물 수가 아닌 표시 중인 수와 전체 수를 함께 알려주는 `12 / ${posts.length}개 글` 형식으로 한다. 데스크톱 `aside`는 `aria-label="주제별 글"`과 제목 `주제별 글`을 갖는 목록이며 각 항목은 `/categories/${category}/` 링크다. 작은 화면에는 `aside`를 숨기고 최신 글 뒤에 `/categories/`로 가는 `모든 주제 보기` 링크를 렌더링한다.

`src/components/PostCard.astro`의 태그는 다음 링크로 바꾼다.

```astro
<li><a href={`/tags/${encodeURIComponent(tag)}/`}>{tag}</a></li>
```

기존 읽기 중심 여백을 유지하며, 카테고리·태그 링크의 hover와 `:focus-visible` 상태가 일반 본문 링크와 구별되도록 해당 컴포넌트 스타일을 조정한다. 히어로의 `letter-spacing`은 `-0.04em`으로 완화한다.

- [ ] **Step 4: 정적·반응형 탐색 테스트를 통과시킨다.**

`e2e/home.spec.ts`는 데스크톱에서 `aside[aria-label="주제별 글"]`와 카테고리 링크가 보이고, 태블릿·모바일에서 aside는 숨겨져도 `모든 주제 보기` 링크가 보인다고 검증한다. `npm run build`를 포함한 Vitest 테스트와 홈 E2E 테스트를 실행한다.

Run: `npx vitest run tests/posts.test.ts tests/home-navigation.test.ts tests/korean-tag-build.test.ts && npx playwright test e2e/home.spec.ts`

Expected: 빌드 fixture가 남지 않고, 최신 12개·카테고리·한국어 태그 링크와 세 화면 폭의 주제 탐색이 모두 확인된다.

- [ ] **Step 5: 독립 커밋을 만든다.**

```bash
git add vitest.config.ts tests/posts.test.ts tests/home-navigation.test.ts e2e/home.spec.ts src/lib/posts.ts src/pages/index.astro src/components/PostCard.astro
git commit -S -m "feat(홈): 최신 글과 주제 탐색을 정리한다" \
  -m "홈에는 최근 12개를 두고 카테고리와 태그 경로를 연결한다." \
  -m "Co-authored-by: Codex (AI-generated) <codex@namonak.dev>"
```

### Task 2: 자체 제공 Pretendard와 3단 테마 선택기를 추가한다

**Files:**

- Create: `public/fonts/pretendard/PretendardVariable.woff2`
- Create: `public/fonts/pretendard/LICENSE.txt`
- Create: `public/fonts/pretendard/SOURCE.md`
- Create: `src/components/ThemeSelector.astro`
- Create: `tests/theme-assets.test.ts`
- Create: `e2e/theme.spec.ts`
- Modify: `src/layouts/BaseLayout.astro`
- Modify: `src/components/SiteHeader.astro`
- Modify: `src/styles/global.css`

**Interfaces:**

- Consumes: localStorage key `namonak.theme` with `system | light | dark`, and `prefers-color-scheme`
- Produces: resolved `html[data-theme="light" | "dark"]`, a labelled `fieldset` radio group, and self-hosted `/fonts/pretendard/PretendardVariable.woff2`

- [ ] **Step 1: 테마·글꼴 자산의 실패 테스트를 작성한다.**

`tests/theme-assets.test.ts`는 WOFF2·라이선스·출처 파일의 존재, `v1.3.9` 출처와 SHA-256 기록, `BaseLayout.astro`의 font preload, `global.css`의 `Pretendard Variable` 및 `font-display: swap`을 확인한다.

`e2e/theme.spec.ts`는 다음을 검증한다.

```ts
await page.addInitScript(() => localStorage.setItem("namonak.theme", "dark"));
await page.goto("/");
await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
await expect(page.getByRole("radio", { name: "다크" })).toBeChecked();
```

같은 파일에서 라디오의 화살표 키 이동으로 라이트·다크가 전환되고 저장되는지, `system` 선택 뒤 `page.emulateMedia({ colorScheme: "dark" })`가 다크 토큰으로 바뀌는지, 다크 상태의 본문 배경과 텍스트가 서로 다른 계산 색인지 확인한다.

- [ ] **Step 2: 현재 상태에서 테스트가 실패하는지 확인한다.**

Run: `npx vitest run tests/theme-assets.test.ts && npx playwright test e2e/theme.spec.ts`

Expected: 글꼴 자산·preload·선택기가 없으므로 테스트가 실패한다.

- [ ] **Step 3: 고정 글꼴 자산과 테마 기반을 구현한다.**

공식 Pretendard `v1.3.9` 릴리스에서 Variable WOFF2와 SIL Open Font License를 받아 위 경로에 저장한다. `SOURCE.md`에는 공식 릴리스 URL, 파일명, 릴리스 버전, 다운로드 날짜, `shasum -a 256` 출력값을 기록한다. 이진 자산은 내려받은 뒤 해시가 문서 값과 일치할 때만 스테이징한다.

`BaseLayout.astro`의 `<head>`에는 WOFF2 preload와, CSS보다 먼저 실행되는 인라인 초기화 스크립트를 둔다. 초기화 스크립트는 저장값이 `light` 또는 `dark`이면 그 값을, `system` 또는 값이 없으면 `matchMedia("(prefers-color-scheme: dark)")`의 해석값을 `document.documentElement.dataset.theme`에 넣는다. localStorage 접근 실패는 `try/catch`로 무시하고 시스템 기본값을 적용한다.

`ThemeSelector.astro`는 `aria-label="색상 테마"`인 `fieldset` 안에 `시스템`, `라이트`, `다크` 라디오를 제공한다. 브라우저 스크립트는 선택값을 `namonak.theme`에 저장하고, 해석된 색만 `data-theme`에 적용한다. `system`일 때만 `matchMedia` 변경 이벤트를 구독하며, 다른 값을 고르면 구독을 해제한다. `SiteHeader.astro`는 기존 주 내비게이션의 오른쪽에 이 컴포넌트를 둔다.

`global.css`에는 다음을 포함한다.

- `@font-face`의 family `Pretendard Variable`, `src: url("/fonts/pretendard/PretendardVariable.woff2") format("woff2")`, `font-weight: 45 920`, `font-display: swap`
- 기본 글꼴 첫 순서 `"Pretendard Variable"`, 코드 전용 `--font-mono`
- 설계 명세의 라이트·다크 색 토큰과 `html[data-theme="dark"]` 재정의
- 선택기의 충분한 대비, 현재 라디오 상태, 키보드 포커스, 767px 이하 헤더 줄바꿈 스타일

- [ ] **Step 4: 글꼴·테마 검증을 통과시킨다.**

Run: `npx vitest run tests/theme-assets.test.ts && npx playwright test e2e/theme.spec.ts && npm run build`

Expected: 외부 글꼴 요청 없이 로컬 WOFF2가 preload되고, 저장된 선택·키보드 전환·시스템 색상 변경이 모두 예상한 `data-theme`와 라디오 상태를 만든다.

- [ ] **Step 5: 독립 커밋을 만든다.**

```bash
git add public/fonts/pretendard src/components/ThemeSelector.astro tests/theme-assets.test.ts e2e/theme.spec.ts src/layouts/BaseLayout.astro src/components/SiteHeader.astro src/styles/global.css
git commit -S -m "feat(화면): 자체 글꼴과 테마 선택을 추가한다" \
  -m "Pretendard를 자체 제공하고 시스템·라이트·다크 선택을 저장한다." \
  -m "Co-authored-by: Codex (AI-generated) <codex@namonak.dev>"
```

### Task 3: 표의 기본 줄바꿈과 명시적 nowrap 예외를 구현한다

**Files:**

- Create: `scripts/remark-table-nowrap.mjs`
- Create: `tests/table-nowrap-build.test.ts`
- Modify: `astro.config.mjs`
- Modify: `src/styles/global.css`
- Modify: `docs/content-guide.md`
- Modify: `src/content/blog/operating-system/cpu-scheduling.md`
- Modify: `e2e/article.spec.ts`

**Interfaces:**

- Consumes: 표 바로 앞의 단독 Markdown 주석 `<!-- table-nowrap -->`
- Produces: 해당 GFM `table`에만 `class="table-nowrap"`, 기본 표에는 `white-space: normal`

- [ ] **Step 1: Markdown 표 변환과 모바일 동작의 실패 테스트를 작성한다.**

`tests/table-nowrap-build.test.ts`는 임시 공개 Markdown 글에 설명형 표 하나와 `<!-- table-nowrap -->` 바로 다음 숫자 표 하나를 만든다. 빌드한 HTML에는 정확히 한 `table-nowrap` 클래스가 있고 주석 원문은 없어야 한다. `finally`에서 fixture 파일과 빈 디렉터리만 제거한다.

`e2e/article.spec.ts`의 기존 "모든 표가 모바일에서 내부 스크롤" 기대를 삭제한다. 대신 설명형 표가 있는 `/database/database-types-scaling-performance/`에서 `th`의 계산 `white-space`가 `normal`이고 문서 폭이 넘치지 않는지 확인한다. `/operating-system/cpu-scheduling/`에서 `table.table-nowrap`가 모바일에서만 자체 `scrollWidth > clientWidth`를 가질 수 있고 문서 전체 폭은 넘치지 않는지 확인한다.

- [ ] **Step 2: 현재 상태에서 테스트가 실패하는지 확인한다.**

Run: `npx vitest run tests/table-nowrap-build.test.ts && npx playwright test e2e/article.spec.ts --project=mobile`

Expected: 현재 모든 셀이 nowrap이고 Markdown 주석을 클래스에 옮기는 플러그인이 없어 fixture와 계산 스타일 기대가 실패한다.

- [ ] **Step 3: 주석 변환 플러그인과 CSS 예외를 구현한다.**

`scripts/remark-table-nowrap.mjs`는 root의 자식 배열을 순회해 값이 정확히 `<!-- table-nowrap -->`인 `html` 노드와 바로 뒤 `table` 노드를 찾는다. 주석 노드는 제거하고 table의 `data.hProperties.className`에 `table-nowrap`를 추가한다. 다른 HTML 주석, 표 사이의 빈 아닌 노드, 이미 지정된 클래스는 바꾸지 않는다. `astro.config.mjs`는 `remarkGfm` 다음에 이 플러그인을 등록한다.

`global.css`의 `.prose th, .prose td`는 `white-space: normal; overflow-wrap: anywhere;`를 기본으로 한다. `.prose table.table-nowrap th, .prose table.table-nowrap td`만 `white-space: nowrap; overflow-wrap: normal;`로 재정의한다. 기존 `.prose table`의 `display: block; overflow-x: auto; max-width: 100%`는 유지해 표의 스크롤이 문서 바깥으로 새지 않게 한다.

`cpu-scheduling.md`의 세 작업 시간 수치 표(FIFO, SJF, STCF) 바로 앞에 주석을 추가한다. 설명형 질문·정책 표에는 주석을 추가하지 않는다.

`docs/content-guide.md`에는 설명형 표는 일반 GFM 표로 쓰고, 값이 중간에서 끊기면 안 되는 표만 다음 문법을 쓴다고 기록한다.

```markdown
<!-- table-nowrap -->

| 작업 | 도착 | 실행 시간 |
| ---- | ---: | --------: |
| A    |    0 |       100 |
```

- [ ] **Step 4: 표 회귀 테스트를 통과시킨다.**

Run: `npx vitest run tests/table-nowrap-build.test.ts tests/mermaid-validation.test.ts && npx playwright test e2e/article.spec.ts --project=mobile && npm run build`

Expected: Markdown marker는 의도한 한 표에만 클래스를 추가하고, 설명형 표는 줄바꿈되며 숫자 표만 내부 가로 스크롤을 유지한다. Mermaid 검증과 정적 빌드는 계속 성공한다.

- [ ] **Step 5: 독립 커밋을 만든다.**

```bash
git add scripts/remark-table-nowrap.mjs tests/table-nowrap-build.test.ts astro.config.mjs src/styles/global.css docs/content-guide.md src/content/blog/operating-system/cpu-scheduling.md e2e/article.spec.ts
git commit -S -m "feat(본문): 표 유형별 줄바꿈을 구분한다" \
  -m "설명 표는 줄바꿈하고 숫자 표만 명시적으로 가로 스크롤한다." \
  -m "Co-authored-by: Codex (AI-generated) <codex@namonak.dev>"
```

### Task 4: 전체 산출물과 세 화면 폭을 배포 전 검증한다

**Files:**

- Verify only: Tasks 1–3에서 변경한 파일과 `dist/`

**Interfaces:**

- Consumes: 최신 글 인덱스, 정적 카테고리·태그 경로, 글꼴 자산, 테마 선택기, 표 마커
- Produces: 배포 가능한 정적 산출물과 검증 기록

- [ ] **Step 1: 정적 검사·테스트·빌드를 모두 실행한다.**

Run: `npm run check && npm run test && npm run build && npm run validate:mermaid && npm run test:e2e`

Expected: Astro 진단 0개, Vitest 실패 0개, Mermaid 검증 성공, 정적 build 성공, desktop/tablet/mobile Playwright 실패 0개.

- [ ] **Step 2: 정적 산출물과 로컬 자산을 직접 검사한다.**

Run:

```bash
rg -n 'href="/categories/ai/"|href="/tags/ai-agent/"' dist/index.html
rg -n 'PretendardVariable\.woff2' dist/index.html dist/_astro
rg -n 'table-nowrap' dist/operating-system/cpu-scheduling/index.html
```

Expected: 홈에는 카테고리·태그 링크가 있고, 산출물이 로컬 WOFF2만 가리키며, CPU 스케줄링의 세 숫자 표에만 `table-nowrap`가 있다.

- [ ] **Step 3: 배포 전 화면을 수동 검토한다.**

정적 preview에서 1440px, 834px, 375px로 `/`, `/categories/`, `/categories/ai/`, `/tags/우선순위큐/`, `/database/database-types-scaling-performance/`, `/operating-system/cpu-scheduling/`을 검토한다. 각 폭에서 헤더 테마 선택기의 포커스와 클릭, 라이트·다크 대비, 모바일 `모든 주제 보기`, 설명 표의 줄바꿈, 숫자 표의 내부 스크롤, 문서 전체의 가로 넘침 여부를 확인한다.

- [ ] **Step 4: 커밋 서명·작업 트리·푸시 범위를 확인해 보고한다.**

Run: `git status --short && git log --show-signature -3 && git diff origin/main...HEAD --check`

Expected: 계획에 속한 커밋은 모두 유효한 서명을 갖고, 사용자 미추적 파일은 스테이징되지 않으며, diff 공백 오류가 없다. 푸시는 사용자가 명시적으로 요청할 때만 실행한다.

## Self-Review

- **Spec coverage:** Task 1은 최신 12개와 카테고리·태그 탐색을, Task 2는 자체 제공 Pretendard와 세 테마 상태를, Task 3은 표의 기본·예외 동작과 작성 규칙을 구현한다. Task 4는 명세의 전체 검증·반응형 검토 요구를 묶는다.
- **Step scan:** 각 작업은 실패 테스트, 현재 실패 확인, 최소 구현, 통과 검증, 서명 커밋으로 끝난다. 글꼴 버전·저장 키·라디오 이름·표 marker·선택적 기존 표가 구체적으로 정해져 있다.
- **Type consistency:** Task 1의 `getRecentPosts`는 `PostEntry` 제약과 날짜순 공개 글 배열만 사용한다. Task 2의 저장 키와 상태 값은 초기 스크립트·선택기·E2E에서 모두 `namonak.theme`, `system | light | dark`로 같다. Task 3의 marker와 CSS 클래스는 모두 `table-nowrap`다.
- **Review focus:** 저장 테마, 시스템 테마 변경, 최신 한국어 태그, 설명형 표, 숫자 표의 다섯 실패 조건을 각각 소유 테스트에 연결했다.
- **Proportion:** 구현 코드 대신 파일 경계·인터페이스·검증 가능한 기대값만 기록했다. 이미 문서화·커밋된 정적 본문 검증 작업은 반복하지 않는다.
