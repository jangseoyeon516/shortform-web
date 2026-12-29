// 상품 상세와 같은 자료 목록을 사용하고 상담 양식에 선택을 넘긴다.
(() => {
  const guide = document.querySelector('.prep-guide');
  const select = guide.querySelector('select');
  const materials = guide.querySelector('#materials');
  const link = guide.querySelector('a');
  for (const service of [...services].sort((a, b) => a.homeOrder - b.homeOrder)) {
    select.add(new Option(service.name, service.id));
  }
  function updateGuide() {
    const service = getService(select.value);
    materials.textContent = service.materials;
    link.href = contactUrl(service);
  }
  select.addEventListener('change', updateGuide);
  window.addEventListener('pageshow', updateGuide);
  updateGuide();
  guide.hidden = false;
})();
