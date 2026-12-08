(() => {
  const root = document.documentElement;
  const slider = document.querySelector('#text-size');
  const toggle = document.querySelector('#text-size-toggle');
  const sizes = ['small', 'slightly-small', 'standard', 'slightly-large', 'large'];
  const key = 'portfolio:text-size';
  const localPreview = location.protocol === 'file:';
  const parameter = 'text-size';

  function apply() {
    const index = Number(slider.value) - 1;
    root.dataset.textSize = sizes[index];
    root.style.setProperty('--text-progress', index / (sizes.length - 1));
  }

  let changedHere = false;
  function restore() {
    let saved;
    try { saved = localStorage.getItem(key); } catch {}
    const previewSize = new URLSearchParams(location.search).get(parameter);
    const index = sizes.indexOf(!changedHere && localPreview && sizes.includes(previewSize) ? previewSize : saved);
    if (index >= 0) slider.value = index + 1;
    apply();
  }

  restore();
  window.addEventListener('pageshow', restore);
  window.addEventListener('storage', event => {
    if (event.key === key) restore();
  });
  slider.addEventListener('input', () => {
    changedHere = true;
    apply();
    try { localStorage.setItem(key, root.dataset.textSize); } catch {}
  });
  if (localPreview) {
    document.addEventListener('click', event => {
      const link = event.target.closest('a[data-file-href]');
      if (!link) return;
      const url = new URL(link.dataset.fileHref, location.href);
      url.searchParams.set(parameter, root.dataset.textSize);
      link.href = url.href;
    });
  }

  function show(open) {
    toggle.setAttribute('aria-expanded', String(open));
    slider.tabIndex = open ? 0 : -1;
  }
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  toggle.addEventListener('click', () => show(!isOpen()));
  document.addEventListener('pointerdown', event => {
    if (isOpen() && !toggle.parentElement.contains(event.target)) show(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isOpen()) {
      show(false);
      toggle.focus({preventScroll:true});
    }
  });

  const reference = document.createElement('span');
  reference.className = 'text-size-reference';
  reference.setAttribute('aria-hidden', 'true');
  reference.textContent = document.querySelector('meta[name="text-size-reference"]')?.content ??
    document.querySelector('.award-entry p[data-lang="' + root.lang + '"]').textContent;
  const probe = document.createElement('div');
  probe.className = 'text-size-probe';
  probe.append(reference);
  document.body.append(probe);
  function fit() {
    const viewport = root.clientWidth;
    const gutter = Math.min(64, Math.max(36, viewport * .084));
    const width = Math.min(1120, viewport - gutter) - (matchMedia('(max-width:800px)').matches ? 0 : 167);
    root.style.setProperty('--fitted-text-size', (16 * (width - 2) / reference.getBoundingClientRect().width).toFixed(2) + 'px');
  }
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('pageshow', fit);
  document.fonts.ready.then(fit);
})();
