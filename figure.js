const FIGURE_CELLS = 36;
const FIGURE_DURATION = 420;
const FIGURE_SPREAD = 260;

const FIGURES = {
  bot(shape) {
    shape.fill('white', 'M1 17 35 3 28 32 17 24 13 31 12 21Z');
    shape.fill('blue', 'M12 21 30 7.5 17 24 13 31Z');
  },
  parser(shape) {
    for (let row = 0; row < 5; row++) {
      const top = 4 + row * 6;
      shape.fill(row === 2 ? 'blue' : 'white', `M2 ${top}h7v4h-7z M12 ${top}h13v4h-13z M28 ${top}h6v4h-6z`);
    }
  },
  site(shape) {
    shape.fill('white', 'M1 5h34v5h-34z M1 11h2v21h-2z M33 11h2v21h-2z M3 30h30v2h-30z M6 14h13v3h-13z M6 19h9v2h-9z M22 14h8v13h-8z');
    shape.fill('blue', 'M6 24h8v3h-8z');
  },
  app(shape) {
    shape.fill('white', 'M9 1h18v2h-18z M9 33h18v2h-18z M8 2h2v32h-2z M26 2h2v32h-2z M15 4h6v2h-6z M13 9h10v5h-10z M13 16h10v5h-10z');
    shape.fill('blue', 'M13 25h10v4h-10z');
  },
};

function rasterizeFigure(draw) {
  const scale = 8;
  const canvas = document.createElement('canvas');
  canvas.width = FIGURE_CELLS * scale;
  canvas.height = FIGURE_CELLS * scale;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.scale(scale, scale);

  draw({
    fill(color, path) {
      context.fillStyle = color === 'blue' ? '#00f' : '#f00';
      context.fill(new Path2D(path));
    },
  });

  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);

  return Array.from({ length: FIGURE_CELLS ** 2 }, (_, index) => {
    const x = (index % FIGURE_CELLS) * scale + scale / 2;
    const y = Math.floor(index / FIGURE_CELLS) * scale + scale / 2;
    const offset = (y * canvas.width + x) * 4;
    return { isOn: data[offset + 3] > 127, isBlue: data[offset + 2] > 127 };
  });
}

function createFigure(canvas) {
  const context = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const figures = Object.fromEntries(Object.entries(FIGURES).map(([name, draw]) => [name, rasterizeFigure(draw)]));
  const cells = figures.bot.map((cell) => ({ level: 0, from: 0, to: 0, isBlue: cell.isBlue, nextBlue: cell.isBlue }));
  let current = null;
  let startedAt = 0;
  let frame = 0;

  function draw() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const size = canvas.clientWidth;
    const pixels = Math.round(size * ratio);

    if (canvas.width !== pixels || canvas.height !== pixels) {
      canvas.width = pixels;
      canvas.height = pixels;
    }

    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, size, size);
    const pitch = size / FIGURE_CELLS;

    cells.forEach((cell, index) => {
      const x = ((index % FIGURE_CELLS) + 0.5) * pitch;
      const y = (Math.floor(index / FIGURE_CELLS) + 0.5) * pitch;
      const isLit = cell.level > 0.02;
      context.fillStyle = isLit ? (cell.isBlue ? '#5cc8ff' : '#f5f5f7') : '#2a2a31';
      context.beginPath();
      context.arc(x, y, pitch * (0.09 + cell.level * 0.33), 0, Math.PI * 2);
      context.fill();
    });
  }

  function tick(now) {
    const elapsed = now - startedAt;

    cells.forEach((cell, index) => {
      const column = index % FIGURE_CELLS;
      const delay = (column / FIGURE_CELLS) * FIGURE_SPREAD;
      const progress = Math.min(1, Math.max(0, (elapsed - delay) / FIGURE_DURATION));

      if (progress >= 0.5 || cell.from === 0) {
        cell.isBlue = cell.nextBlue;
      }
      cell.level = cell.from + (cell.to - cell.from) * (1 - (1 - progress) ** 3);
    });

    draw();
    frame = elapsed < FIGURE_DURATION + FIGURE_SPREAD ? requestAnimationFrame(tick) : 0;
  }

  function show(name) {
    if (name === current) {
      return;
    }
    current = name;

    figures[name].forEach((target, index) => {
      const cell = cells[index];
      cell.from = cell.level;
      cell.to = target.isOn ? 1 : 0;
      cell.nextBlue = target.isOn ? target.isBlue : cell.isBlue;
    });

    cancelAnimationFrame(frame);
    startedAt = reducedMotion.matches ? -Infinity : performance.now();
    if (reducedMotion.matches) {
      tick(0);
    } else {
      frame = requestAnimationFrame(tick);
    }
  }

  new ResizeObserver(draw).observe(canvas);

  return { show, reducedMotion };
}
