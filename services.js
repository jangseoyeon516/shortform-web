// 한 작품은 한 스타일에 연결한다. 첫 작품을 대표 영상으로 사용한다.
const services = [
  {
    id: 'product', type: 'visual', name: '제품 광고 숏폼', films: ['11','14','08','09','17'],
    homeOrder: 0, homeIntro: '향수병에 비친 햇살처럼 제품의 질감을 살려요.',
    intro: '빛과 배경으로 제품의 매력을 보여주는 광고',
    description: '제품 사진에서 색과 형태를 확인하고, 브랜드에 어울리는 배경을 AI로 만듭니다. 향수라면 빛이 유리병을 통과하는 순간과 물결을 이어 맑은 인상을 남겨요.',
    uses: '신제품 출시, 상품 상세 페이지, 매장 광고', materials: '제품 사진, 로고, 강조할 특징 한 가지',
    basis: '제품 수와 배경 장면 수',
    scope: ['제품 특징과 콘셉트 정리', '가상 배경과 제품 장면 제작', '색 보정과 제품명 자막'],
    note: '제품의 색이나 로고처럼 꼭 유지할 부분을 알려주세요.'
  },
  {
    id: 'fantasy', type: 'visual', name: '초현실 광고 숏폼', films: ['20','02','15'],
    homeOrder: 1, homeIntro: '도시 한가운데 건물만 한 텀블러를 띄워요.',
    intro: '크기와 움직임을 과장해 눈길을 끄는 광고',
    description: '도심에 거대한 텀블러가 나타나거나 자동차 부품이 공중에서 조립되는 장면을 상상해 보세요. AI로 배경과 움직임을 만들고 실제 제품의 비율과 로고를 기준으로 다듬어요.',
    uses: '신제품 티저, 브랜드 캠페인, 옥외 광고', materials: '제품 사진, 상상한 장면이나 참고 영상',
    basis: '가상 장면 수와 움직임의 복잡도',
    scope: ['첫 장면과 반전 구상', 'AI 이미지와 움직임 제작', '합성과 효과음 편집'],
    note: '어떤 공간에서 제품이 어떻게 움직이면 좋을지 알려주세요.'
  },
  {
    id: 'used-car', type: 'visual', name: '중고차 숏폼', films: ['21','03'],
    homeOrder: 2, homeIntro: '차량의 특징과 리스 조건을 짧고 선명하게 보여줘요.',
    intro: '매물 소개부터 중고차 리스 상담까지 이어지는 광고',
    description: '차량을 찾는 고객에게는 외관과 실내, 주행거리를 먼저 보여줘요. 리스 문의가 목적이라면 차종과 계약 조건을 함께 보여주고, 마지막에 상담 방법을 안내해요.',
    uses: '중고차 매물 소개, 리스 광고, 딜러 채널',
    materials: '차량 내외관 사진, 연식·주행거리·옵션표, 게시할 조건과 문의처',
    basis: '차량 대수와 비교 항목 수',
    scope: ['차종별 특징과 소개 순서 기획', '차량 사진 편집과 AI 배경 연출', '매물 정보와 상담 안내 자막'],
    note: '소개할 차량과 매물 문의, 리스 상담 중 어떤 반응을 원하는지 알려주세요.'
  },
  {
    id: 'lookbook', type: 'visual', name: '패션 룩북 숏폼', films: ['05','18','16'],
    homeOrder: 4, homeIntro: '코디에 맞춰 배경과 음악의 박자를 바꿔요.',
    intro: '여러 스타일을 음악에 맞춰 보여주는 룩북',
    description: '옷과 액세서리 사진을 바탕으로 어울리는 코디와 배경을 정해요. 전체 실루엣과 소재가 잘 보이는 장면을 번갈아 배치해 컬렉션을 소개합니다.',
    uses: '시즌 컬렉션, 신상품 소개, 스타일 제안', materials: '착장이나 상품 사진, 코디별 상품명',
    basis: '착장 수와 배경 전환 수',
    scope: ['착장별 순서와 분위기 기획', '코디와 가상 배경 연출', '음악에 맞춘 장면 전환'],
    note: '보여주고 싶은 착장 수와 선호하는 분위기를 알려주세요.'
  },
  {
    id: 'review', type: 'story', name: '사용 리뷰 숏폼', films: ['lip-tint','color-lenses','skin-care','hair-care','10'],
    homeOrder: 3, homeIntro: '발색부터 사용 순서까지 궁금한 부분을 짚어줘요.',
    intro: '제품을 쓰는 과정을 가까이서 보여주는 리뷰',
    description: '틴트를 바른 모습이나 패드를 사용하는 순서처럼 구매 전에 궁금한 점을 보여줘요. 실제 발색과 사용 결과는 제공해 주신 자료를 기준으로 담고, 설명과 배경을 보완합니다.',
    uses: '사용법 안내, 컬러 비교, 제품 리뷰', materials: '실제 사용 사진이나 영상, 설명할 특징',
    basis: '비교할 제품 수와 설명 분량',
    scope: ['사용 순서와 비교 항목 정리', '사용 자료 선별과 설명 장면 구성', '포인트 자막과 내레이션 편집'],
    note: '실제 사용 장면이 있는지, 어떤 차이를 보여주고 싶은지 알려주세요.'
  },
  {
    id: 'daily', type: 'story', name: '일상 브이로그 숏폼', films: ['06','07','19'],
    homeOrder: 5, homeIntro: '출근길이나 점심시간에 브랜드가 등장해요.',
    intro: '하루의 한 장면에 제품이나 가게를 담는 영상',
    description: '아침에 집을 나서거나 점심 메뉴를 고르는 순간에 제품과 장소를 자연스럽게 소개합니다. 매장 사진과 가상 장면을 조합하고 짧은 독백으로 하루를 이어 가요.',
    uses: '매장 소개, 지역 맛집 홍보, 라이프스타일 광고', materials: '장소나 제품 사진, 소개할 일상과 이용 정보',
    basis: '장소 수와 이야기 분량',
    scope: ['하루의 동선과 대사 구성', '장소 자료와 가상 장면 연결', '독백과 일상 자막 편집'],
    note: '누구의 하루를 보여줄지, 꼭 등장할 장소나 메뉴가 있는지 알려주세요.'
  },
  {
    id: 'scenario', type: 'story', name: '서비스 소개 숏폼', films: ['13','01','04','12'],
    homeOrder: 6, homeIntro: '고객의 고민을 짧은 상황극이나 비교로 풀어요.',
    intro: '상황극과 비교로 서비스 선택을 돕는 영상',
    description: '‘첫 차를 살까, 빌릴까?’처럼 고객이 자주 묻는 질문에서 시작해요. 가상 인물의 대화나 짧은 비교 장면으로 선택 기준을 보여주고 상담 방법을 안내합니다.',
    uses: '서비스 홍보, 견적 비교, 상담 유도', materials: '자주 받는 질문, 서비스 조건, 상담 방법',
    basis: '대사 분량과 등장인물 수',
    scope: ['고객 질문과 대본 구성', '가상 인물이나 비교 장면 제작', '목소리와 안내 자막 편집'],
    note: '고객이 자주 묻는 질문과 꼭 표시해야 하는 조건을 알려주세요.'
  }
];

const serviceTypes = { visual: '광고·룩북', story: '리뷰·스토리' };

const homeServices = [...services].sort((a, b) => a.homeOrder - b.homeOrder);

function getService(id) {
  return services.find(service => service.id === id);
}

function serviceForWork(workId) {
  return services.find(service => service.films.includes(workId));
}

// 직접 선택한 스타일(상담 후 결정 포함)이 참고 영상의 자동 선택보다 우선한다.
function styleForReferences(ids, pinned) {
  if (pinned !== undefined) return pinned;
  const styles = new Set([...ids].map(id => serviceForWork(id)?.id));
  return styles.size === 1 ? [...styles][0] ?? '' : '';
}

function detailUrl(service) {
  return 'product.html?id=' + encodeURIComponent(service.id);
}

function contactUrl(service, choices = []) {
  const params = new URLSearchParams([['product', service.id], ...choices]);
  return 'contact.html?' + params;
}

function sampleContactUrl(service, index, request) {
  return contactUrl(service, [
    ['sample', String(index + 1)],
    ['count', request.count],
    ['duration', request.duration],
  ]);
}

function pricingUrl(service) {
  return 'pricing.html?type=' + service.type + '#' + service.id;
}

if (typeof module !== 'undefined') {
  module.exports = {
    services, homeServices, serviceTypes, getService, serviceForWork, styleForReferences,
    detailUrl, contactUrl, sampleContactUrl, pricingUrl,
  };
}
