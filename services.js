// 요금 안내와 상담 양식에서 같은 상품 ID를 사용합니다.
const services = [
  {
    id: 'product', type: 'short', name: '제품 광고 숏폼', cover: 'product.webp',
    intro: '제품의 질감과 사용 장면을 담는 광고',
    basis: '촬영 컷 수와 장소',
    scope: ['제품 콘셉트와 촬영 구성', '제품 디테일 및 사용 장면 촬영', '색 보정과 제품명 자막'],
    note: '제품 샘플과 강조할 특징을 알려주세요.'
  },
  {
    id: 'motion', type: 'short', name: '모션그래픽 숏폼', cover: 'motion.svg',
    intro: '글자와 그래픽으로 설명하는 서비스 소개',
    basis: '그래픽 수와 구현 난이도',
    scope: ['핵심 문구와 화면 순서 구성', '로고와 그래픽 애니메이션', '장면 전환과 효과음 편집'],
    note: '로고, 브랜드 색상, 필수 문구가 있으면 알려주세요.'
  },
  {
    id: 'highlight', type: 'short', name: '강의 하이라이트', cover: 'highlight.svg',
    intro: '긴 강의에서 핵심만 뽑은 미리보기',
    basis: '원본 길이와 완성 편수',
    scope: ['강의 원본 검토와 구간 선별', '세로 화면에 맞춘 컷 편집', '핵심 자막과 강조 효과'],
    note: '강의 원본 길이와 소개할 구간을 알려주세요.'
  },
  {
    id: 'screen', type: 'class', name: '화면 녹화 강의', cover: 'screen.svg',
    intro: '클릭 순서를 따라가는 프로그램 사용법',
    basis: '녹화 분량과 실습 단계 수',
    scope: ['실습 순서와 예제 구성', '프로그램 화면 녹화', '클릭 위치 확대와 설명 자막'],
    note: '프로그램 이름과 실습 순서를 알려주세요.'
  },
  {
    id: 'demo', type: 'class', name: '실습·시연 강의', cover: 'drawing.webp',
    intro: '손동작과 도구 사용법을 보여주는 수업',
    basis: '촬영 시간과 카메라 수',
    scope: ['실습 단계별 촬영 구성', '작업대와 손동작 근접 촬영', '시점 전환과 단계별 자막'],
    note: '실습 장소와 필요한 도구를 알려주세요.'
  },
  {
    id: 'studio', type: 'class', name: '스튜디오 강의', cover: 'cinema.webp',
    intro: '강사의 설명과 수업 자료를 함께 보는 강의',
    basis: '강의 회차와 자료 편집량',
    scope: ['회차별 목차와 자료 검토', '강사 촬영과 음성 녹음', '슬라이드 삽입과 음량 조정'],
    note: '목차, 강의 자료, 회차별 예상 분량을 알려주세요.'
  }
];
