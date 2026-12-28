# BARO SHORT (바로숏)

프로젝트 루트를 정적 HTTP 서버로 열면 됩니다. 배포용 HTML, CSS, JavaScript가 저장소에 포함되어 있어 사이트를 실행할 때 패키지 설치나 빌드가 필요 없습니다.

## 수정할 위치

| 영역 | 원본 |
| --- | --- |
| 공통 헤더, 푸터, 상품 카드 | `partials/` |
| 숏폼 스타일, 예시 영상 ID, 홈 노출 순서, 견적 기준, 상담 안내 | `services.js` |
| 스타일별 상세 설명, 제작 단계, FAQ | `stories.js` |
| 포트폴리오와 저장 목록 | `works.js` |
| 견적 선택지, 단위, 이메일 초안과 복사 문구 | `brief.js` |
| 공통 스타일과 영상 재생, 대화상자 | `styles.css`, `library.css`, `library.js` |
| 상품 필터와 비교 | `catalog.js`, `products.js` |
| 스크롤 단계와 보간 | `motion.js` |
| 홈 장면 배치, 향수 렌더링, 편집 타임라인 | `journey.js`, `noctis.js`, `timeline.js` |

개별 화면의 동작은 해당 HTML과 같은 이름의 JavaScript에서 관리합니다. 요금 안내와 상담 양식에 공통으로 쓰이는 스타일은 `quote.css`에 있습니다.

## 공통 영역 동기화

`partials/`, CSS 또는 JavaScript를 바꾼 뒤 프로젝트 루트에서 다음 명령을 실행하고 변경된 HTML도 함께 커밋합니다. Node.js 22 이상을 권장합니다.

```sh
node scripts/sync-pages.cjs
```

각 HTML에서 `<!-- shared:... -->`와 종료 주석 사이의 내용과 로컬 CSS·JavaScript 주소의 버전이 자동으로 갱신됩니다. 버전은 파일 내용으로 계산하므로 변경된 파일만 새로 내려받습니다. 페이지별 본문은 주석 밖에서 직접 수정합니다. 홈과 목록의 카드 순서 및 설명은 각각 `homeOrder`·`homeIntro`와 배열 순서·`intro`를 사용합니다.

상품을 추가할 때는 `services.js`와 `stories.js`에 같은 ID를 쓰고 제작 범위와 단계 설명의 순서를 맞춥니다. 각 스타일의 `films`에 `works.js`의 영상 ID를 넣습니다. 상품당 최소 두 편을 연결하며 홈에는 최대 세 편이 표시됩니다. 첫 영상은 상세 페이지의 대표 영상입니다. 교체할 때는 `stories.js`의 `chapters`에 시작 시각(초), 제목, 설명을 맞추고 `directions`(활용 방법)와 `sample`(상담 요청 예시)도 확인하세요. 상품 목록은 `partials/catalog-card.html`에서 첫 편을 크게 보여 주고 나머지를 작은 재생 버튼으로 표시합니다. 영상 선택 시 상담 스타일이 자동으로 정해지므로 각 영상은 한 곳에만 연결합니다. 저장된 영상 ID는 브라우저에 남아 있으므로 기존 ID를 다른 영상에 재사용하지 않습니다.

## 검사

```sh
node scripts/sync-pages.cjs --check
node --test tests/site.test.cjs
```

첫 명령은 파일을 쓰지 않고 동기화 여부를 확인합니다. 테스트는 정적 링크와 영상 파일, 상품 연결, 저장 목록, 상담 문구, 스크롤 동작을 검사합니다. 화면을 수정한 경우 브라우저에서 PC와 모바일 레이아웃, 영상 재생, 상품 비교, 상담 연결도 확인합니다.

기존 숏폼 슬라이드 마크업은 `archive/reels.html`에 보관합니다. 다시 사용할 때는 해당 섹션을 홈에 넣고 루트의 `reels.css`와 `reels.js`를 연결합니다.
