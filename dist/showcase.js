const sequence = document.querySelector('.sequence');
const chapters = [...sequence.querySelectorAll('.chapter')];
const links = [...document.querySelectorAll('.chapter-nav a')];
const stage = sequence.querySelector('.stage');
const mobile = matchMedia('(max-width: 740px)');
const compactLandscape = matchMedia('(min-width: 600px) and (max-height: 500px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const scenes = [
  { x: 74, mobileX: 54, y: 49, mobileY: 25, width: 36, mobileWidth: 65, ratio: 84 / 55, pitch: 17, yaw: -25, roll: -13, light: 29, ink: 1, letter: 0, postcard: 0, notecard: 0, flap: 0, colour: '#e6f5f1' },
  { x: 25, mobileX: 43, y: 48, mobileY: 25, width: 26, mobileWidth: 47, ratio: 0.76, pitch: 17, yaw: 22, roll: -11, light: 64, ink: 1, letter: 0, postcard: 1, notecard: 0, flap: 0, colour: '#ecefed' },
  { x: 74, mobileX: 55, y: 46, mobileY: 25, width: 23, mobileWidth: 43, ratio: 0.72, pitch: 20, yaw: -22, roll: -10, light: 34, ink: 0, letter: 1, postcard: 0.32, notecard: 1, flap: 0, colour: '#e8f4ef' },
  { x: 25, mobileX: 43, y: 45, mobileY: 26, width: 22, mobileWidth: 44, ratio: 0.78, pitch: 18, yaw: 21, roll: -12, light: 67, ink: 1, letter: 0, postcard: 1, notecard: 0, flap: 1, colour: '#fbe9eb' },
];

const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const css = sequence.style;
let anchors = [];
let sequenceTop = 0;
let end = 0;
let headerHeight = 0;
let currentChapter = links.findIndex(link => link.hasAttribute('aria-current'));
let firstFrame;
let printRenderer;
let frame = 0;

function measure() {
  sequenceTop = sequence.getBoundingClientRect().top + scrollY;
  end = sequenceTop + sequence.offsetHeight;
  headerHeight = document.querySelector('.header').offsetHeight;
  anchors = chapters.map(chapter => chapter.offsetTop);
  printRenderer?.resize();
  queueRender();
}

function interpolateColour(a, b, amount) {
  const channels = [1, 3, 5].map(index => {
    const start = parseInt(a.slice(index, index + 2), 16);
    const finish = parseInt(b.slice(index, index + 2), 16);
    return Math.round(mix(start, finish, amount));
  });
  return `rgb(${channels.join(' ')})`;
}

function render(time) {
  frame = 0;
  firstFrame ??= time;
  const position = Math.max(0, scrollY + headerHeight - sequenceTop);
  const startIndex = anchors.findLastIndex(anchor => anchor <= position);
  const index = clamp(startIndex, 0, scenes.length - 1);
  const next = Math.min(index + 1, scenes.length - 1);
  const span = anchors[next] - anchors[index];
  const relative = span ? clamp((position - anchors[index]) / span) : 0;
  const selected = relative >= .5 ? next : index;
  if (selected !== currentChapter) {
    if (currentChapter >= 0) links[currentChapter].removeAttribute('aria-current');
    links[selected].setAttribute('aria-current', 'location');
    currentChapter = selected;
  }

  const staticScene = reducedMotion.matches;
  const smallScreen = mobile.matches && !compactLandscape.matches;
  const from = scenes[staticScene ? selected : index];
  const to = scenes[staticScene ? selected : next];
  const progress = staticScene ? 0 : ease(clamp((relative - .07) / .84));
  const turn = Math.sin(progress * Math.PI);
  const introTime = time - firstFrame;
  const animateIntro = !staticScene && index === 0 && relative < .07 && introTime < 4500;
  const drift = animateIntro ? Math.sin(introTime / 970) * 23 * (1 - ease(introTime / 4500)) : 0;
  const direction = index % 2 === 0 ? -1 : 1;
  const get = key => mix(from[key], to[key], progress);
  const width = get(smallScreen ? 'mobileWidth' : 'width');
  const occasion = from.flap === 1 ? 1 : to.flap === 1 ? relative : 0;
  const envelopeArrival = ease(clamp((occasion - .62) / .115));
  const flapOpening = ease(clamp((occasion - .735) / .13));
  const invitationSlide = ease(clamp((occasion - .82) / .17));
  const panelOnRight = selected % 2 === 0;
  // Change the printed face during the edge-on turn so the layouts never overlap.
  const artwork = progress < .36 ? from : to;
  const flyerInk = +(artwork === scenes[1]);
  const letterInk = artwork.letter;

  css.setProperty('--x', `${get(smallScreen ? 'mobileX' : 'x')}%`);
  css.setProperty('--y', `${get(smallScreen ? 'mobileY' : 'y') - turn * (smallScreen ? 4 : 8)}%`);
  css.setProperty('--card-w', smallScreen ? `min(${width}vw,310px)` : `min(${width}vw,57vh,540px)`);
  css.setProperty('--ratio', get('ratio'));
  css.setProperty('--rx', `${get('pitch') + turn * 13}deg`);
  css.setProperty('--ry', `${get('yaw') + direction * turn * 103 + drift}deg`);
  css.setProperty('--rz', `${get('roll') + direction * turn * 15}deg`);
  css.setProperty('--light', `${clamp(get('light') + drift * 1.6, 4, 96)}%`);
  css.setProperty('--ink-reveal', artwork.ink);
  css.setProperty('--flyer-ink', flyerInk);
  css.setProperty('--sheet-reveal', letterInk);
  css.setProperty('--sat-a', get('postcard') * (1 - get('flap')) * (1 - turn * .8));
  css.setProperty('--sat-b', get('notecard') * (1 - turn * .8));
  css.setProperty('--envelope-arrival', envelopeArrival);
  css.setProperty('--invitation-slide', invitationSlide);
  css.setProperty('--flap-opening', flapOpening);
  css.setProperty('--panel-left', panelOnRight ? '50%' : '0%');
  css.setProperty('--panel-right', panelOnRight ? '0%' : '50%');
  css.setProperty('--pane-alpha', 1 - turn * .52);
  css.setProperty('--background', interpolateColour(from.colour, to.colour, progress));

  if (printRenderer) {
    const card = 1 - mix(staticScene ? +(selected !== 0) : +(index !== 0), +(next !== 0), progress);
    const reveal = staticScene ? 0 : Math.sin(Math.PI * ease(clamp((relative - .28) / .62)));
    printRenderer.draw({
      x: get(smallScreen ? 'mobileX' : 'x'),
      y: get(smallScreen ? 'mobileY' : 'y') - turn * (smallScreen ? 4 : 8),
      fraction: width,
      maxWidth: smallScreen ? 310 : Math.min(innerHeight * .57, 540),
      ratio: get('ratio'),
      pitch: get('pitch') + turn * 13,
      yaw: get('yaw') + direction * turn * 103 + drift,
      roll: get('roll') + direction * turn * 15,
      light: clamp(get('light') + drift * 1.6, 4, 96),
      card,
      flyer: flyerInk,
      letter: letterInk,
      postcard: get('postcard') * (1 - get('flap')) * (1 - turn * .70),
      note: get('notecard') * (1 - turn * .70),
      envelopeArrival,
      flapOpening,
      invitationSlide,
      smallScreen,
      flare: next === 3 ? reveal : turn,
      curl: (1 - card) * .035 + reveal * (next === 1 ? .28 : .16),
    });
  }

  if (animateIntro && scrollY < end && !document.hidden) queueRender();
}

function queueRender() {
  if (!frame) frame = requestAnimationFrame(render);
}

addEventListener('scroll', queueRender, { passive: true });
addEventListener('resize', measure);
document.addEventListener('visibilitychange', queueRender);
mobile.addEventListener('change', measure);
compactLandscape.addEventListener('change', measure);
reducedMotion.addEventListener('change', queueRender);
measure();

if ('HTMLCanvasElement' in window) {
  import('./print-renderer.js').then(async ({ createPrintRenderer }) => {
    printRenderer = await createPrintRenderer(stage);
    queueRender();
  }).catch(() => {
    // Leave the CSS product animation available if this device cannot create a renderer.
  });
}
