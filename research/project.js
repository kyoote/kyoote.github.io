if (location.protocol === 'file:') {
  document.querySelectorAll('[data-file-href]').forEach(link => {
    link.href = link.dataset.fileHref;
  });
}

const slideTime = 420;

document.querySelectorAll('[data-carousel]').forEach(carousel => {
  const viewport = carousel.querySelector('.carousel-viewport');
  const track = carousel.querySelector('.carousel-track');
  const slides = [...track.querySelectorAll('figure')];
  const images = slides.map(slide => slide.querySelector('img'));
  const stills = images.map(image => image.src);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new Map();
  const multiple = slides.length > 1;
  const endPause = Number(carousel.dataset.endPause) || 0;
  let index = 0;
  let revision = 0;
  let timer;
  let clipURL;
  let inView = false;
  let sliding = false;
  let touchStart;

  if (multiple) {
    for (const [slide, method] of [[slides.at(-1), 'prepend'], [slides[0], 'append']]) {
      const clone = slide.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track[method](clone);
    }
  }

  function position(offset) {
    track.style.transform = 'translateX(' + (-100 * offset) + '%)';
  }

  function snap() {
    track.style.transition = 'none';
    position(index + Number(multiple));
    track.getBoundingClientRect();
    track.style.removeProperty('transition');
  }

  function stopClip(still) {
    images[index].src = still;
    if (clipURL) URL.revokeObjectURL(clipURL);
    clipURL = undefined;
  }

  async function createClip(image, cycle) {
    const url = new URL(image.dataset.animation, document.baseURI);
    if (url.protocol === 'file:') {
      url.searchParams.set('cycle', cycle);
      return url.href;
    }
    if (!animations.has(url.href)) {
      animations.set(url.href, fetch(url).then(response => {
        if (!response.ok) throw new Error('Could not load animation');
        return response.blob();
      }).catch(error => {
        animations.delete(url.href);
        throw error;
      }));
    }
    return URL.createObjectURL(await animations.get(url.href));
  }

  function canPlay() {
    return inView && !document.hidden && !motion.matches;
  }

  async function play() {
    if (!canPlay()) return;
    const cycle = ++revision;
    const image = images[index];
    try {
      const url = await createClip(image, cycle);
      if (cycle !== revision) {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
        return;
      }
      if (url.startsWith('blob:')) clipURL = url;
      const loaded = await new Promise(resolve => {
        const finish = () => {
          image.removeEventListener('load', finish);
          image.removeEventListener('error', finish);
          resolve(image.src === url && image.naturalWidth > 0);
        };
        image.addEventListener('load', finish);
        image.addEventListener('error', finish);
        image.src = url;
      });
      if (!loaded && cycle === revision) stopClip(stills[index]);
    } catch {
      if (cycle === revision) stopClip(stills[index]);
    }
    if (cycle === revision && multiple) {
      timer = setTimeout(() => {
        if (!endPause) {
          move(1, true);
          return;
        }
        stopClip(image.dataset.end);
        timer = setTimeout(() => move(1, true), endPause);
      }, Number(image.dataset.duration));
    }
  }

  function move(step, finished = false) {
    if (!multiple || sliding) return;
    ++revision;
    clearTimeout(timer);
    const from = index + 1;
    stopClip(finished ? images[index].dataset.end : stills[index]);
    index = (index + step + slides.length) % slides.length;
    images[index].src = stills[index];
    slides.forEach((slide, i) => slide.setAttribute('aria-hidden', String(i !== index)));
    if (motion.matches) {
      snap();
      return;
    }
    sliding = true;
    position(from + step);
    timer = setTimeout(() => {
      sliding = false;
      snap();
      void play();
    }, slideTime);
  }

  function refresh() {
    ++revision;
    clearTimeout(timer);
    sliding = false;
    stopClip(stills[index]);
    snap();
    void play();
  }

  snap();
  const observer = new IntersectionObserver(entries => {
    const visible = entries.at(-1).intersectionRatio >= 0.35;
    if (inView === visible) return;
    inView = visible;
    refresh();
  }, {threshold: 0.35});
  observer.observe(viewport);
  document.addEventListener('visibilitychange', refresh);
  motion.addEventListener('change', refresh);

  carousel.querySelectorAll('[data-carousel-step]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => move(Number(button.dataset.carouselStep)));
  });
  viewport.addEventListener('touchstart', event => {
    touchStart = event.touches[0].clientX;
  }, {passive: true});
  viewport.addEventListener('touchend', event => {
    if (touchStart === undefined) return;
    const offset = event.changedTouches[0].clientX - touchStart;
    touchStart = undefined;
    if (Math.abs(offset) >= 40) move(offset < 0 ? 1 : -1);
  }, {passive: true});
  viewport.addEventListener('touchcancel', () => { touchStart = undefined; });
});
