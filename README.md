# BARO SHORT (바로숏)

프로젝트 루트를 정적 HTTP 서버로 열면 됩니다. 배포용 HTML, CSS, JavaScript가 저장소에 포함되어 있어 사이트를 실행할 때 패키지 설치나 빌드가 필요 없습니다.

## 수정할 위치

| 영역 | 원본 |
| --- | --- |
| 공통 헤더, 푸터, 상품 카드, 홈 예시 카드, 공통 영상 뷰어 | `partials/` |
| 숏폼 스타일, 예시 영상 ID, 홈 노출 순서, 견적 기준, 상담 안내 | `services.js` |
| 스타일별 상세 설명, 제작 단계, FAQ | `stories.js` |
| 작품과 미리보기 경로, 홈 예시 순서와 문구, 저장 목록 | `works.js` |
| 견적 선택지, 단위, 이메일 초안과 복사 문구 | `brief.js` |
| 공통 여백과 제목, 상품 필터, 선택 버튼, 영상 뷰어 | `styles.css`, `library.css`, `library.js` |
| 홈·목록의 분류 선택과 상품 비교 | `catalog.js`, `products.js` |
| 세로 영상 뷰어, 재생 조작·화면 확대 | `partials/viewer.html`, `viewer.js`, `library.css` |
| 홈 예시 자동 이동, 포트폴리오 검색과 미리보기 | `examples.js`, `portfolio.js` |
| 상품 상세, 요금 안내, 상담 양식 | `product.js`, `pricing.js`, `contact.js` |
| 스크롤 단계와 보간 | `motion.js` |
| 홈 장면 배치, 향수 렌더링, 편집 타임라인 | `journey.js`, `noctis.js`, `timeline.js` |

개별 화면의 동작은 해당 HTML과 같은 이름의 JavaScript에서 관리합니다. 요금 안내와 상담 양식에 공통으로 쓰이는 스타일은 `quote.css`에 있습니다.

## 공통 영역 동기화

`partials/`, CSS 또는 JavaScript를 바꾼 뒤 프로젝트 루트에서 다음 명령을 실행하고 변경된 HTML도 함께 커밋합니다. Node.js 22 이상을 권장합니다.

```sh
node scripts/sync-pages.cjs
```

각 HTML에서 `<!-- shared:... -->`와 종료 주석 사이의 내용과 로컬 CSS·JavaScript 주소의 버전이 자동으로 갱신됩니다. 버전은 파일 내용으로 계산하므로 변경된 파일만 새로 내려받습니다. 페이지별 본문은 주석 밖에서 직접 수정합니다. 홈과 목록의 카드 순서 및 설명은 각각 `homeOrder`·`homeIntro`와 배열 순서·`intro`를 사용합니다.

상품을 추가할 때는 `services.js`와 `stories.js`에 같은 ID를 쓰고 제작 범위와 단계 설명의 순서를 맞춥니다. `stories.js`에 상품별 제목(`headline`), 제작 결과물과 추천 대상(`outcome`), 맞춤 범위(`customization`), 분량 예시(`volume`), 견적 기준(`quoteGuide`), 상담 요청 예시 두 개(`requests`의 `title`, `text`, `count`, `duration`)를 작성하세요.

각 스타일의 `films`에 `works.js`의 영상 ID를 최소 두 편 넣습니다. 상품 상세 페이지의 제작 예시에는 해당 상품의 모든 영상을 표시합니다. 영상 선택 시 상담 스타일이 자동으로 정해지므로 각 영상은 한 상품에만 연결합니다. 저장된 영상 ID는 브라우저에 남아 있으므로 기존 ID를 다른 영상에 재사용하지 않습니다.

홈의 숏폼 제작 예시는 `works.js`의 `homeReels`에서 순서와 문구를, `partials/home-reel.html`에서 카드 구조를 수정합니다. `lightweightPreviews`에 포함된 영상은 홈과 포트폴리오에서 `previews/{id}.mp4`를 사용합니다. 나머지 미리보기와 전체 재생은 `branding/{id}.mp4`를 사용합니다. 영상 ID는 `03`처럼 앞자리 0을 포함한 문자열로 관리합니다.

홈·상품 상세·요금 안내·포트폴리오는 같은 세로 영상 뷰어를 사용합니다. 뷰어의 저장·공유 아이콘은 장식용입니다. 영상 저장은 포트폴리오 목록에서만 가능합니다. 포트폴리오에서는 필터 결과 순서로 이전·다음 영상을 탐색할 수 있습니다. 공유 링크는 현재 사이트의 `portfolio.html?work=03` 형식이며, 링크로 진입하면 해당 영상을 음소거 상태로 엽니다. 로컬 주소는 같은 기기에서만 유효합니다.

## 상담 연결

- 상품 상세의 상담 예시는 `sampleContactUrl`이 상품 ID와 1부터 시작하는 예시 번호를 전달합니다. 요청 문구는 상담 페이지가 `stories.js`에서 읽습니다.
- 요금 안내에서 선택한 편수와 길이는 상품 상담과 영상 뷰어 양쪽에 전달합니다. 선택지는 `brief.presets`에서 수정하고 주소에서 허용할 값은 `brief.quoteChoices`에서 검사합니다.
- 참고 영상이 모두 같은 상품에 속하면 그 상품을 자동 선택합니다. 고객이 직접 고른 상품이나 ‘상담 후 결정’이 우선합니다.
- 현재 상담 페이지는 검수용입니다. 미리보기와 복사, 수신자가 비어 있는 이메일 초안까지만 지원합니다. 사이트에서 문의를 전송하거나 접수하지 않습니다.

## 검사

```sh
node scripts/sync-pages.cjs --check
node --test tests/site.test.cjs
```

첫 명령은 파일을 쓰지 않고 동기화 여부를 확인합니다. 테스트는 정적 링크와 영상 파일, 상품 연결, 저장 목록, 상담 문구, 스크롤 동작을 검사합니다. 화면을 수정한 경우 브라우저에서 PC와 모바일 레이아웃, 영상 재생, 상품 비교, 상담 연결도 확인합니다.

기존 숏폼 슬라이드 마크업은 `archive/reels.html`에 보관합니다. 다시 사용할 때는 해당 섹션을 홈에 넣고 루트의 `reels.css`와 `reels.js`를 연결합니다.
