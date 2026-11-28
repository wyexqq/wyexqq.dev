const ZOOM_MIN_GAIN = 1.2;
const SWIPE_MIN_DISTANCE = 50;

const shotLinks = Array.from(document.querySelectorAll('.case-shot a'));

if (shotLinks.length > 0) {
  setupViewer(shotLinks);
}

function setupViewer(links) {
  const viewer = createViewerElement(links.length);
  const image = viewer.querySelector('.viewer__image');
  const closeButton = viewer.querySelector('.viewer__close');
  const counter = viewer.querySelector('.viewer__counter');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  let currentIndex = 0;
  let zoomGain = 1;
  let linkToFocusOnClose = null;
  let swipeStartX = null;

  document.body.append(viewer);

  links.forEach((link, index) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      linkToFocusOnClose = link;
      openViewer(index);
    });
  });

  closeButton.addEventListener('click', closeViewer);
  viewer.querySelector('.viewer__prev').addEventListener('click', () => showImage(currentIndex - 1));
  viewer.querySelector('.viewer__next').addEventListener('click', () => showImage(currentIndex + 1));

  viewer.addEventListener('click', (event) => {
    if (event.target === viewer) {
      closeViewer();
    }
  });

  image.addEventListener('click', (event) => {
    if (canZoom()) {
      toggleZoom(event);
    } else {
      closeViewer();
    }
  });

  viewer.addEventListener('pointermove', (event) => {
    if (isZoomed()) {
      moveZoomTo(event);
    }
  });

  viewer.addEventListener('touchstart', (event) => {
    const singleFinger = event.touches.length === 1;
    swipeStartX = singleFinger ? event.touches[0].clientX : null;
  }, { passive: true });

  viewer.addEventListener('touchend', (event) => {
    if (swipeStartX === null || isPageZoomed() || links.length < 2) {
      return;
    }

    const distance = event.changedTouches[0].clientX - swipeStartX;
    swipeStartX = null;

    if (Math.abs(distance) >= SWIPE_MIN_DISTANCE) {
      const step = distance < 0 ? 1 : -1;
      showImage(currentIndex + step);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (!isOpen()) {
      return;
    }

    if (event.key === 'Escape') {
      closeViewer();
    }

    if (event.key === 'ArrowLeft') {
      showImage(currentIndex - 1);
    }

    if (event.key === 'ArrowRight') {
      showImage(currentIndex + 1);
    }
  });

  window.addEventListener('resize', () => {
    if (isOpen()) {
      fitImage();
    }
  });

  function openViewer(index) {
    showImage(index);
    viewer.classList.add('is-open');
    document.documentElement.classList.add('viewer-open');
    setPageInert(true);
    closeButton.focus({ preventScroll: true });
  }

  function closeViewer() {
    resetZoom();
    viewer.classList.remove('is-open');
    document.documentElement.classList.remove('viewer-open');
    setPageInert(false);

    if (linkToFocusOnClose) {
      linkToFocusOnClose.focus({ preventScroll: true });
    }
  }

  function showImage(index) {
    currentIndex = (index + links.length) % links.length;

    const link = links[currentIndex];
    const thumbnail = link.querySelector('img');

    image.src = link.href;
    image.alt = thumbnail.alt;
    counter.textContent = `${currentIndex + 1} / ${links.length}`;
    fitImage();
  }

  function fitImage() {
    const thumbnail = links[currentIndex].querySelector('img');
    const naturalWidth = Number(thumbnail.getAttribute('width'));
    const naturalHeight = Number(thumbnail.getAttribute('height'));

    const viewerStyle = window.getComputedStyle(viewer);
    const freeWidth = viewer.clientWidth - parseFloat(viewerStyle.paddingLeft) - parseFloat(viewerStyle.paddingRight);
    const freeHeight = viewer.clientHeight - parseFloat(viewerStyle.paddingTop) - parseFloat(viewerStyle.paddingBottom);
    const fitScale = Math.min(freeWidth / naturalWidth, freeHeight / naturalHeight);

    image.style.width = `${Math.floor(naturalWidth * fitScale)}px`;
    image.style.height = `${Math.floor(naturalHeight * fitScale)}px`;

    zoomGain = 1 / fitScale;
    resetZoom();
    viewer.classList.toggle('viewer--zoomable', canZoom());
  }

  function canZoom() {
    return finePointer.matches && zoomGain >= ZOOM_MIN_GAIN;
  }

  function isZoomed() {
    return image.classList.contains('is-zoomed');
  }

  function toggleZoom(event) {
    if (isZoomed()) {
      resetZoom();
      return;
    }

    moveZoomTo(event);
    image.style.setProperty('--zoom', zoomGain);
    image.classList.add('is-zoomed');
  }

  function moveZoomTo(event) {
    const x = (event.clientX / window.innerWidth) * 100;
    const y = (event.clientY / window.innerHeight) * 100;
    image.style.transformOrigin = `${x}% ${y}%`;
  }

  function resetZoom() {
    image.classList.remove('is-zoomed');
  }

  function isOpen() {
    return viewer.classList.contains('is-open');
  }

  function isPageZoomed() {
    return window.visualViewport && window.visualViewport.scale > 1.01;
  }

  function setPageInert(inert) {
    for (const element of document.body.children) {
      if (element !== viewer) {
        element.inert = inert;
      }
    }
  }
}

function createViewerElement(imageCount) {
  const viewer = document.createElement('div');
  viewer.className = imageCount > 1 ? 'viewer' : 'viewer viewer--single';
  viewer.setAttribute('role', 'dialog');
  viewer.setAttribute('aria-modal', 'true');
  viewer.setAttribute('aria-label', 'Просмотр скриншота');

  viewer.innerHTML = `
    <img class="viewer__image" alt="" decoding="async">
    <button class="viewer__button viewer__close" type="button" aria-label="Закрыть">${icon('M6 6l12 12M18 6 6 18')}</button>
    <button class="viewer__button viewer__prev" type="button" aria-label="Предыдущий скриншот">${icon('M15 5l-7 7 7 7')}</button>
    <button class="viewer__button viewer__next" type="button" aria-label="Следующий скриншот">${icon('M9 5l7 7-7 7')}</button>
    <p class="viewer__counter" aria-live="polite"></p>
  `;

  return viewer;
}

function icon(path) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
}
