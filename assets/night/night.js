(() => {
  const dialog = document.querySelector('dialog');
  const input = dialog.querySelector('input');
  const results = document.querySelector('#results');
  const search = document.querySelector('#search');
  let posts;

  function showResults() {
    if (!posts) return;
    const words = input.value.trim().toLowerCase().split(/\s+/);
    const matches = posts.filter(post => words.every(word => post.text.includes(word)));
    results.replaceChildren();
    if (!matches.length) {
      results.textContent = '没有找到相关文章，换个关键词试试。';
      return;
    }
    for (const post of matches) {
      const link = document.createElement('a');
      link.className = 'row';
      link.href = post.url;
      const time = document.createElement('time');
      time.textContent = post.date.slice(0, 10).replaceAll('-', '.');
      const title = document.createElement('strong');
      title.textContent = post.title;
      link.append(time, title);
      results.append(link);
    }
  }

  async function loadIndex() {
    results.textContent = '正在加载文章…';
    try {
      const response = await fetch(dialog.dataset.index, {signal: AbortSignal.timeout(12000)});
      if (!response.ok) throw new Error(response.status);
      const data = await response.json();
      posts = data.map(({title, url, date, content, tags, categories}) => {
        if (new URL(url, location.href).origin !== location.origin) throw new Error('Invalid link');
        return {title, url, date, text: [title, content, tags, categories].join(' ').toLowerCase()};
      });
      showResults();
    } catch {
      posts = null;
      results.textContent = '搜索暂时不可用。';
      const retry = document.createElement('button');
      retry.textContent = '重新加载';
      retry.onclick = loadIndex;
      results.append(retry);
    }
  }

  search.hidden = false;
  search.onclick = () => {
    input.value = '';
    dialog.showModal();
    input.focus();
    if (posts) showResults();
    else loadIndex();
  };
  input.oninput = showResults;
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.querySelector('form').onsubmit = event => {
    event.preventDefault();
    results.querySelector('a')?.click();
  };
  dialog.onclick = event => {
    if (event.target === dialog || event.target.closest('a')) dialog.close();
  };

  const tools = document.querySelector('.tools');
  if (!tools) return;
  tools.hidden = false;
  const smaller = document.querySelector('#smaller');
  const larger = document.querySelector('#larger');
  let size = 18;
  function adjust(by) {
    size = Math.max(15, Math.min(size + by, 25));
    document.documentElement.style.setProperty('--size', size + 'px');
    smaller.disabled = size === 15;
    larger.disabled = size === 25;
  }
  smaller.onclick = () => adjust(-1);
  larger.onclick = () => adjust(1);
  document.querySelector('#top').onclick = () => window.scrollTo(0, 0);

  const toggle = document.querySelector('#directory');
  const headings = [...document.querySelectorAll('.prose h2[id]')];
  if (!toggle || headings.length < 2) return;
  toggle.hidden = false;
  const toc = document.querySelector('#toc');
  for (const heading of headings) {
    const link = document.createElement('a');
    link.href = '#' + encodeURIComponent(heading.id);
    link.textContent = heading.textContent;
    toc.append(link);
  }
  function openDirectory(open) {
    tools.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.onclick = () => openDirectory(!tools.classList.contains('open'));
  document.addEventListener('click', event => {
    if (!tools.contains(event.target) || toc.contains(event.target)) openDirectory(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && tools.classList.contains('open')) {
      openDirectory(false);
      toggle.focus();
    }
  });
  function highlight() {
    const active = headings.findLastIndex(h => h.getBoundingClientRect().top < innerHeight * .32);
    [...toc.children].forEach((a, i) => a.classList.toggle('active', i === active));
  }
  window.addEventListener('scroll', highlight, {passive: true});
  highlight();
})();
