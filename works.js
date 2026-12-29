// 미리보기에만 경량 파일을 사용한다. 뷰어에서는 항상 원본을 재생한다.
const lightweightPreviews = new Set(['hair-care', 'color-lenses', 'lip-tint', 'skin-care']);

// 파일명, 제목, 업종, 제작 형식, 재생 시간(초)
const works = [
  ['05','키네틱스 패션 룩북','패션','룩북','13','KINETIX'],
  ['11','녹티스 오 드 퍼퓸','뷰티','브랜드 필름','14','NOCTIS 향수'],
  ['02','한 대의 차가 되기까지','자동차','제품 광고','10'],
  ['15','장미 이슬에서 한 방울로','뷰티','제품 광고','13'],
  ['14','수국 정원 속 세럼','뷰티','브랜드 필름','14'],
  ['20','도심 속 초대형 텀블러','라이프스타일','제품 광고','08'],
  ['18','블랑세 선글라스','패션','룩북','14'],
  ['lip-tint','겨울 쿨톤 틴트 발색','뷰티','리뷰','26'],
  ['16','러닝화 스타일링','패션','제품 광고','10','운동화 스니커즈'],
  ['07','을지로 단골 맛집','푸드','브이로그','10'],
  ['13','강아지의 차 고르기','자동차','상황극','23'],
  ['10','보습 크림 사용법','뷰티','제품 시연','13'],
  ['06','아침부터 출근까지','라이프스타일','브이로그','11'],
  ['09','립스틱 컬러 컬렉션','뷰티','제품 광고','12'],
  ['19','휴식의 온기','라이프스타일','브랜드 필름','08'],
  ['hair-care','겨울철 헤어 케어','뷰티','리뷰','21'],
  ['12','신차 장기렌트 알아보기','자동차','서비스 소개','18'],
  ['color-lenses','컬러 렌즈 착용 비교','뷰티','리뷰','44'],
  ['04','신차를 뽑는다면?','자동차','상황극','10'],
  ['17','우리 집 스마트 TV','라이프스타일','제품 소개','14'],
  ['08','헤어 마스크의 질감','뷰티','제품 광고','20'],
  ['03','중고차 리스 상담기','자동차','상황극','18','자동차 리스 상담기'],
  ['skin-care','토너 패드 사용법','뷰티','리뷰','31'],
  ['01','장기렌트 견적 비교','자동차','서비스 소개','05'],
  ['21','G80 중고차 리스','자동차','서비스 소개','21']
].map(([id, title, industry, format, seconds, keywords = '']) => {
  const src = 'branding/' + id + '.mp4';
  return {
    id, title, industry, format, keywords, time: '0:' + seconds,
    src, poster: 'branding/' + id + '.jpg',
    preview: lightweightPreviews.has(id) ? 'previews/' + id + '.mp4' : src,
  };
});

// 홈에 표시할 순서와 짧은 문구. 영상과 포스터 경로는 작품 정보에서 가져온다.
const homeReels = [
  { id: '11', label: '향수', caption: '빛과 물결로 표현한 향' },
  { id: '20', label: '텀블러', caption: '거리 한가운데 뜬 텀블러' },
  { id: '15', label: '세럼', caption: '장미 이슬에서 한 방울로' },
  { id: '02', label: '자동차', caption: '부품이 모여 한 대의 차로' },
  { id: 'hair-care', label: '헤어 케어', caption: '겨울철 모발 관리법' },
  { id: 'color-lenses', label: '컬러 렌즈', caption: '색상별 착용 비교' },
  { id: 'skin-care', label: '스킨케어', caption: '토너 패드 사용법' },
  { id: 'lip-tint', label: '립 틴트', caption: '겨울 쿨톤 발색 리뷰' },
];

function workContactUrl(work, choices = []) {
  const params = new URLSearchParams([['work', work.id], ...choices]);
  return 'contact.html?' + params;
}

function getWork(id) {
  return works.find(work => work.id === id);
}

const savedWorks = {
  key: 'baro.portfolio.saved',

  read() {
    try {
      const ids = JSON.parse(localStorage.getItem(this.key));
      if (Array.isArray(ids)) return works.filter(work => ids.includes(work.id));
    } catch { /* 저장소 접근이 제한되거나 데이터가 손상된 경우 */ }
    return [];
  },

  write(ids) {
    try {
      localStorage.setItem(this.key, JSON.stringify([...ids]));
    } catch { /* 저장소가 없어도 현재 화면에서 선택 상태 유지 */ }
  },
};

if (typeof module !== 'undefined') module.exports = { works, getWork, savedWorks, homeReels, workContactUrl };
