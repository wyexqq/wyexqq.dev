const FIGURE_HOLD = 2200;

function setupHeroFigure() {
  const words = [...document.querySelectorAll('[data-figure]')];
  const figure = createFigure(document.querySelector('.hero__figure'));
  let tour = 0;

  function show(word) {
    words.forEach((item) => item.classList.toggle('is-active', item === word));
    figure.show(word.dataset.figure);
  }

  function playTour(index) {
    show(words[index % words.length]);

    if (index < words.length) {
      tour = setTimeout(playTour, FIGURE_HOLD, index + 1);
    }
  }

  words.forEach((word) => {
    ['pointerenter', 'click'].forEach((type) => word.addEventListener(type, () => {
      clearTimeout(tour);
      show(word);
    }));
  });

  if (figure.reducedMotion.matches) {
    show(words[0]);
  } else {
    playTour(0);
  }
}

function setupPlatforms() {
  const buttons = [...document.querySelectorAll('.platform')];
  const screens = [...document.querySelectorAll('.screen')];
  const device = document.querySelector('.device');

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      screens.forEach((screen, screenIndex) => screen.classList.toggle('is-active', screenIndex === index));
      device.dataset.shape = button.dataset.shape;
    });
  });
}

function setupMenu() {
  const root = document.documentElement;
  const burger = document.querySelector('.nav__burger');

  function setOpen(open) {
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
  }

  burger.addEventListener('click', () => setOpen(!root.classList.contains('menu-open')));
  document.querySelectorAll('.menu a').forEach((link) => link.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      setOpen(false);
    }
  });
  window.matchMedia('(max-width: 760px)').addEventListener('change', () => setOpen(false));
}

function setupNav() {
  const nav = document.querySelector('.nav');
  const update = () => nav.classList.toggle('nav--solid', window.scrollY > 8);
  window.addEventListener('scroll', update, { passive: true });
  update();
}

function setupCopyButtons() {
  document.querySelectorAll('[data-copy]').forEach((button) => {
    const originalText = button.textContent;

    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        button.textContent = 'Скопировано';
      } catch {
        button.textContent = button.dataset.copy;
      }
      setTimeout(() => {
        button.textContent = originalText;
      }, 1800);
    });
  });
}

setupHeroFigure();
setupPlatforms();
setupMenu();
setupNav();
setupCopyButtons();
