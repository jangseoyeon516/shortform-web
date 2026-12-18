const brief = {
  presets: {
    count: ['1편', '3편', '5편', '10편'],
    deadline: ['1주 이내', '2주 이내', '한 달 이내'],
    budget: ['50만 원 미만', '50~100만 원', '100~300만 원'],
  },
  lengths: ['10초', '15초', '30초', '60초'],
  custom: '직접 입력',

  // 요금 안내에서 선택한 값만 상담 양식의 기본값으로 사용한다.
  quoteChoices(params) {
    const choices = new Map();
    for (const [key, options] of [['count', this.presets.count], ['duration', this.lengths]]) {
      const value = params.get(key);
      if (options.includes(value)) choices.set(key, value);
    }
    return choices;
  },

  format(key, choice, raw, unit) {
    if (choice !== this.custom) return choice || '';
    const units = { count: '편', duration: unit, budget: '만 원' };
    const number = raw.replaceAll(',', '');
    if (!units[key] || !/^\d+(\.\d+)?$/.test(number)) return raw;
    return Number(number).toLocaleString('ko-KR', { maximumFractionDigits: 6 }) + units[key];
  },

  // 화면, 클립보드, 이메일이 같은 항목과 순서를 사용한다.
  compose(title, values) {
    const entries = [
      ['제작 편수', values.count],
      ['한 편당 길이', values.duration],
      ['희망 일정', values.deadline],
      ['전체 예산', values.budget],
      ['요청사항', values.goal],
      ['참고 영상', values.references.filter(Boolean).join(', ')],
    ];
    const message = [
      '안녕하세요. 숏폼 제작 견적을 문의드립니다.', '', '제작 상품  ' + title,
      ...entries.map(([label, text]) => label + '  ' + (text || '미정')),
    ].join('\r\n');
    const mailto = 'mailto:?subject=' + encodeURIComponent('[숏폼 제작 문의] ' + title)
      + '&body=' + encodeURIComponent(message);
    return { entries, message, mailto };
  },
};

if (typeof module !== 'undefined') module.exports = brief;
