// 상품 목록, 요금 안내, 상담 양식에서 같은 상품 ID를 사용합니다.
const services = [
  {
    id: 'product', type: 'short', name: '제품 광고 숏폼', cover: 'product.webp',
    homeOrder: 0, homeIntro: '질감과 사용 장면으로 제품의 강점을 보여줘요.',
    description: '제품의 어떤 특징을 보여줄지 정하고, 클로즈업과 사용 장면을 연결합니다. 마지막 컷에 제품명과 구매 안내를 담을 수 있어요.',
    uses: '신제품 출시, 상세 페이지, 릴스 광고', materials: '제품 사진이나 샘플, 강조할 특징 한 가지',
    intro: '제품의 질감과 사용 장면을 담는 광고',
    basis: '촬영 컷 수와 장소',
    scope: ['제품 콘셉트와 촬영 구성', '제품 디테일 및 사용 장면 촬영', '색 보정과 제품명 자막'],
    note: '제품 샘플과 강조할 특징을 알려주세요.'
  },
  {
    id: 'motion', type: 'short', name: '모션그래픽 숏폼', cover: 'motion.svg',
    homeOrder: 2, homeIntro: '숫자와 문구에 움직임을 더해 핵심을 전해요.',
    description: '복잡한 설명을 짧은 문장으로 정리하고, 글자와 그래픽이 등장하는 순서로 메시지를 전달합니다. 실물 촬영 없이 시작할 수 있어요.',
    uses: '서비스 소개, 이벤트 공지, 앱 기능 안내', materials: '로고, 브랜드 색상, 꼭 들어가야 하는 문구',
    intro: '글자와 그래픽으로 설명하는 서비스 소개',
    basis: '그래픽 수와 구현 난이도',
    scope: ['핵심 문구와 화면 순서 구성', '로고와 그래픽 애니메이션', '장면 전환과 효과음 편집'],
    note: '로고, 브랜드 색상, 필수 문구가 있으면 알려주세요.'
  },
  {
    id: 'highlight', type: 'short', name: '강의 하이라이트', cover: 'highlight.svg',
    homeOrder: 4, homeIntro: '긴 강의에서 한 가지 배움을 짧게 소개해요.',
    description: '기존 강의에서 질문과 답이 이어지는 구간을 골라 세로 화면으로 편집합니다. 소리 없이 봐도 이해할 수 있게 핵심 자막을 넣습니다.',
    uses: '강의 홍보, 세미나 요약, 미리보기 영상', materials: '강의 원본, 소개할 주제, 강조하고 싶은 구간',
    intro: '긴 강의에서 핵심만 뽑은 미리보기',
    basis: '원본 길이와 완성 편수',
    scope: ['강의 원본 검토와 구간 선별', '세로 화면에 맞춘 컷 편집', '핵심 자막과 강조 효과'],
    note: '강의 원본 길이와 소개할 구간을 알려주세요.'
  },
  {
    id: 'screen', type: 'class', name: '화면 녹화 강의', cover: 'screen.svg',
    homeOrder: 1, homeIntro: '클릭부터 결과까지 화면을 따라가며 설명해요.',
    description: '작업 순서를 나눠 화면을 녹화하고, 클릭 위치와 입력값을 확대해 보여줍니다. 실습이 긴 부분은 단계별로 나눕니다.',
    uses: '소프트웨어 교육, 사내 업무 매뉴얼', materials: '녹화할 프로그램, 실습 순서, 예제 파일',
    intro: '클릭 순서를 따라가는 프로그램 사용법',
    basis: '녹화 분량과 실습 단계 수',
    scope: ['실습 순서와 예제 구성', '프로그램 화면 녹화', '클릭 위치 확대와 설명 자막'],
    note: '프로그램 이름과 실습 순서를 알려주세요.'
  },
  {
    id: 'demo', type: 'class', name: '실습·시연 강의', cover: 'drawing.webp',
    homeOrder: 3, homeIntro: '손동작과 도구 사용법을 가까이서 담아요.',
    description: '전체 작업대와 손끝을 번갈아 보여주며 수강생이 놓치기 쉬운 동작을 짚습니다. 준비물과 단계별 결과를 자막으로 정리합니다.',
    uses: '드로잉, 공예, 조리법 등 실습 수업', materials: '준비물 목록, 시연 순서, 완성 예시',
    intro: '손동작과 도구 사용법을 보여주는 수업',
    basis: '촬영 시간과 카메라 수',
    scope: ['실습 단계별 촬영 구성', '작업대와 손동작 근접 촬영', '시점 전환과 단계별 자막'],
    note: '실습 장소와 필요한 도구를 알려주세요.'
  },
  {
    id: 'studio', type: 'class', name: '스튜디오 강의', cover: 'cinema.webp',
    homeOrder: 5, homeIntro: '강사의 설명과 수업 자료를 한 화면에 담아요.',
    description: '회차별 목차에 맞춰 강사의 설명을 촬영하고, 도표나 예시가 필요한 지점에 강의 슬라이드를 배치합니다.',
    uses: '온라인 클래스, 자격증 과정, 직무 교육', materials: '강의 목차, 슬라이드, 회차별 예상 분량',
    intro: '강사의 설명과 수업 자료를 함께 보는 강의',
    basis: '강의 회차와 자료 편집량',
    scope: ['회차별 목차와 자료 검토', '강사 촬영과 음성 녹음', '슬라이드 삽입과 음량 조정'],
    note: '목차, 강의 자료, 회차별 예상 분량을 알려주세요.'
  }
];

const serviceTypes = { short: '숏폼 영상', class: '강의 영상', unknown: '상담 후 결정' };

function getService(id) {
  return services.find(service => service.id === id);
}

function detailUrl(service) {
  return 'product.html?id=' + encodeURIComponent(service.id);
}

function contactUrl(service) {
  return 'contact.html?product=' + encodeURIComponent(service.id);
}

function pricingUrl(service) {
  return 'pricing.html?type=' + service.type + '#' + service.id;
}

// 정적 HTML 동기화 및 테스트에서도 같은 데이터를 사용한다.
if (typeof module !== 'undefined') {
  module.exports = { services, serviceTypes, getService, detailUrl, contactUrl, pricingUrl };
}
