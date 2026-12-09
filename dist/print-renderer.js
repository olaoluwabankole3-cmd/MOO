const size = 1024;
const maxCanvasPixels = 4_600_000;
const radians = degrees => degrees * Math.PI / 180;

function texture(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  context.save();
  context.scale(size, size);
  draw(context);
  context.restore();
  return canvas;
}

function paperNoise(context, strength) {
  let seed = 821;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 29000; i++) {
    const x = random();
    const y = random();
    context.fillStyle = i % 2 ? `rgba(255,255,255,${strength * random()})` : `rgba(0,0,0,${strength * random()})`;
    context.fillRect(x, y, .001 + random() * .003, .0012);
  }
}

function navyCard(context, mask = false, back = false) {
  if (!mask) {
    const stock = context.createLinearGradient(0, 0, 1, 1);
    stock.addColorStop(0, '#596d8b');
    stock.addColorStop(.49, '#536784');
    stock.addColorStop(1, '#485a76');
    context.fillStyle = stock;
    context.fillRect(0, 0, 1, 1);
    paperNoise(context, .10);
  }
  context.strokeStyle = mask ? '#fff' : '#d9cfbf';
  context.lineWidth = .0048;
  context.strokeRect(.048, .067, .904, .866);
  context.textAlign = 'center';
  context.fillStyle = mask ? '#fff' : '#e0c28c';
  context.font = '0.17px Georgia';
  context.fillText('Sancerre', .5, back ? .55 : .324, .60);
  if (back) return;
  context.font = 'bold .039px Georgia';
  context.fillText('S K I N C A R E', .5, .396);

  // The curves follow the foil portrait on the handheld MOO reference.
  const portrait = new Path2D(
    'M.632 .604 C.608 .596 .612 .561 .609 .528 C.606 .501 .587 .512 .572 .517 ' +
    'C.538 .529 .544 .485 .539 .476 C.534 .447 .515 .487 .503 .476 ' +
    'C.494 .463 .522 .435 .503 .437 C.469 .448 .431 .515 .417 .58 ' +
    'C.4 .667 .44 .788 .487 .838 C.519 .874 .544 .863 .595 .799 ' +
    'M.448 .619 Q.472 .608 .486 .622 Q.466 .642 .452 .633 ' +
    'M.549 .613 Q.582 .605 .602 .619 Q.576 .644 .568 .636 ' +
    'M.494 .585 Q.512 .587 .511 .621 C.512 .676 .506 .709 .527 .71 ' +
    'M.5 .758 Q.521 .748 .522 .763 Q.544 .746 .551 .767 M.503 .775 Q.498 .795 .523 .784',
  );
  context.strokeStyle = mask ? '#fff' : '#dfbf83';
  context.lineWidth = .0065;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.stroke(portrait);
}

function stationeryArtwork(context, notecard = false) {
  context.fillStyle = '#f7f7f5';
  context.fillRect(0, 0, 1, 1);
  paperNoise(context, .10);
  if (notecard) {
    context.fillStyle = '#cbd0d1';
    for (const [x, y, radius, angle] of [[.16,.17,.16,-.2],[.68,.26,.13,1.4],[.37,.55,.15,.6],[.86,.67,.12,2.6],[.16,.91,.16,3.8]]) {
      context.save();
      context.translate(x, y);
      context.rotate(angle);
      context.beginPath();
      context.ellipse(0, 0, radius, radius * .61, 0, 0, Math.PI);
      context.quadraticCurveTo(radius * .27, radius * .17, radius, 0);
      context.fill();
      context.restore();
    }
    context.textAlign = 'center';
    context.fillStyle = '#263235';
    context.font = 'bold .185px Georgia';
    context.fillText('J O S', .5, .556);
    return;
  }
  context.fillStyle = '#263235';
  context.fillRect(.071, .084, .858, .0055);
  context.font = 'bold .076px Georgia';
  context.fillText('J O S', .071, .163);
  context.fillStyle = '#5b6264';
  context.font = '.026px Arial';
  context.fillText('J A S O N   O .   S T E V E N S', .074, .825);
  context.font = '.024px Arial';
  context.fillText('Photography & creative direction', .074, .871);
  context.fillText('Studio correspondence', .074, .909);
  context.fillStyle = '#b9bdbe';
  context.fillRect(.073, .788, .855, .002);
}

async function loadArtwork(path) {
  const image = new Image();
  image.src = new URL(path, import.meta.url).href;
  await image.decode();
  return image;
}

function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function pose(cx, cy, width, height, pitch, yaw, roll, depth = 0) {
  const [a, b, c] = [pitch, yaw, roll].map(radians);
  const [sx, sy, sz] = [Math.sin(a), Math.sin(b), Math.sin(c)];
  const [cxr, cyr, czr] = [Math.cos(a), Math.cos(b), Math.cos(c)];
  return {
    facing: cxr * cyr,
    point(u, v, z = 0) {
      const x = (u - .5) * width;
      const y = (v - .5) * height;
      const tiltedY = y * cxr - z * sx;
      const tiltedZ = y * sx + z * cxr;
      const turnedX = x * cyr + tiltedZ * sy;
      const turnedZ = tiltedZ * cyr - x * sy;
      const perspective = 1020 / Math.max(600, 1020 - turnedZ - depth);
      return {
        x: cx + (turnedX * czr - tiltedY * sz) * perspective,
        y: cy + (turnedX * sz + tiltedY * czr) * perspective,
      };
    },
  };
}

function outlinePath(context, points) {
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) context.lineTo(point.x, point.y);
  context.closePath();
}

function polygon(context, points, fill, stroke) {
  outlinePath(context, points);
  context.fillStyle = fill;
  context.fill();
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = .75;
    context.stroke();
  }
}

function triangle(context, image, p, q, r, sx, sy, sw, sh, upper) {
  const origin = upper ? p : r;
  const xEnd = upper ? q : p;
  const yEnd = upper ? r : q;
  const a = (xEnd.x - origin.x) / sw * (upper ? 1 : -1);
  const b = (xEnd.y - origin.y) / sw * (upper ? 1 : -1);
  const c = (yEnd.x - origin.x) / sh * (upper ? 1 : -1);
  const d = (yEnd.y - origin.y) / sh * (upper ? 1 : -1);
  const ox = upper ? sx : sx + sw;
  const oy = upper ? sy : sy + sh;
  const middleX = (p.x + q.x + r.x) / 3;
  const middleY = (p.y + q.y + r.y) / 3;
  const expand = point => {
    const distance = Math.hypot(point.x - middleX, point.y - middleY) || 1;
    return [point.x + .74 * (point.x - middleX) / distance, point.y + .74 * (point.y - middleY) / distance];
  };
  context.save();
  context.beginPath();
  context.moveTo(...expand(p));
  context.lineTo(...expand(q));
  context.lineTo(...expand(r));
  context.closePath();
  context.clip();
  context.transform(a, b, c, d, origin.x - a * ox - c * oy, origin.y - b * ox - d * oy);
  context.drawImage(image, 0, 0);
  context.restore();
}

function outline(point) {
  return [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => point(u, v));
}

function sheet(context, image, transform, { curl = 0, thickness = 1, stockColour = '#193629' } = {}) {
  const front = transform.facing >= 0;
  const surface = (u, v, side = 1) => transform.point(
    u, v, side * thickness / 2 + curl * ((v - .5) ** 2 - .04 + (u - .5) * (v - .5) * .35),
  );
  const columns = curl ? 4 : 2;
  const rows = curl ? 7 : 2;
  const perimeter = [
    ...Array.from({ length: columns }, (_, i) => [i / columns, 0]),
    ...Array.from({ length: rows }, (_, i) => [1, i / rows]),
    ...Array.from({ length: columns }, (_, i) => [1 - i / columns, 1]),
    ...Array.from({ length: rows }, (_, i) => [0, 1 - i / rows]),
  ];
  const rim = perimeter.map(([u, v]) => surface(u, v));
  const base = perimeter.map(([u, v]) => surface(u, v, -1));
  rim.forEach((point, index) => {
    const next = (index + 1) % rim.length;
    const edge = [point, rim[next], base[next], base[index]];
    polygon(context, edge, index >= columns + rows ? '#af866a' : '#c8a68b');
    if (thickness > 2.2) {
      context.beginPath();
      context.moveTo((point.x + base[index].x) / 2, (point.y + base[index].y) / 2);
      context.lineTo((rim[next].x + base[next].x) / 2, (rim[next].y + base[next].y) / 2);
      context.strokeStyle = '#eed3af';
      context.lineWidth = .85;
      context.stroke();
    }
  });
  const face = front ? rim : base;
  polygon(context, face, stockColour);
  // Overlapping mesh triangles hide internal seams. Clip them to the paper perimeter.
  context.save();
  outlinePath(context, face);
  context.clip();
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const sx = column / columns;
      const sy = row / rows;
      const ex = (column + 1) / columns;
      const ey = (row + 1) / rows;
      const p = front ? sx : 1 - sx;
      const q = front ? ex : 1 - ex;
      const side = front ? 1 : -1;
      const upperLeft = surface(p, sy, side);
      const upperRight = surface(q, sy, side);
      const lowerLeft = surface(p, ey, side);
      const lowerRight = surface(q, ey, side);
      const textureX = image.width * sx;
      const textureY = image.height * sy;
      const textureWidth = image.width / columns;
      const textureHeight = image.height / rows;
      triangle(context, image, upperLeft, upperRight, lowerLeft, textureX, textureY, textureWidth, textureHeight, true);
      triangle(context, image, lowerLeft, upperRight, lowerRight, textureX, textureY, textureWidth, textureHeight, false);
    }
  }
  context.restore();
}

function shadow(context, x, y, width, height, opacity, roll) {
  context.save();
  context.translate(x, y);
  context.rotate(radians(roll));
  context.scale(width, height);
  const gradient = context.createRadialGradient(0, 0, .16, 0, 0, 1);
  gradient.addColorStop(0, `rgba(12,34,23,${opacity})`);
  gradient.addColorStop(.48, `rgba(25,48,35,${opacity * .48})`);
  gradient.addColorStop(1, '#19302300');
  context.fillStyle = gradient;
  context.fillRect(-1, -1, 2, 2);
  context.restore();
}

const envelopeWidthRatio = 1.075;
const envelopeHeightRatio = 1.055;

function drawEnvelope(context, transform, open, height, layer) {
  const point = transform.point;
  const top = point(0, 0);
  const bottom = point(1, 1);
  const paper = context.createLinearGradient(top.x, top.y, bottom.x, bottom.y);
  const hinge = radians(168 * open);
  const flap = [point(0, 0), point(1, 0), point(.5, .64 * Math.cos(hinge), .64 * height * Math.sin(hinge))];
  if (layer === 'back') {
    paper.addColorStop(0, '#ecc5af');
    paper.addColorStop(1, '#c99177');
    polygon(context, outline(point), paper, '#b9856d');
    if (open > .5) polygon(context, flap, '#f1c9b7', '#c99b85');
  } else {
    paper.addColorStop(0, '#f7d5c4');
    paper.addColorStop(.48, '#edbfa9');
    paper.addColorStop(1, '#dca990');
    polygon(context, [point(0, .09), point(.5, .49), point(1, .09), point(1, 1), point(0, 1)], paper, '#c78f77');
    if (open <= .5) polygon(context, flap, '#f5d0be', '#c99b85');
    for (const edge of [0, 1]) {
      context.beginPath();
      const bottomCorner = point(edge, 1);
      const seam = point(.5, .49);
      context.moveTo(bottomCorner.x, bottomCorner.y);
      context.lineTo(seam.x, seam.y);
      context.strokeStyle = '#a2685145';
      context.lineWidth = .7;
      context.stroke();
    }
  }
}

export async function createPrintRenderer(stage) {
  const [flyer, cardStack] = await Promise.all([
    loadArtwork('./artwork/ananda-spa.webp'),
    loadArtwork('./artwork/jos-card.svg'),
  ]);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { alpha: true });
  if (!context) throw new Error('Canvas rendering unavailable');
  canvas.className = 'print-canvas';
  stage.append(canvas);

  const invitation = texture(context => {
    context.fillStyle = '#fffcf8';
    context.fillRect(0, 0, 1, 1);
    paperNoise(context, .10);
    context.textAlign = 'center';
    context.fillStyle = '#252525';
    context.font = 'bold .041px Arial';
    context.fillText('WEDDING INVITATION', .5, .212);
    context.font = '0.112px Georgia';
    context.fillText('Amelia', .5, .337);
    context.font = 'italic .075px Georgia';
    context.fillText('&', .5, .431);
    context.font = '0.112px Georgia';
    context.fillText('Oliver', .5, .552);
    context.font = 'bold .052px Georgia';
    context.fillText('19 June 2027', .5, .677);
    context.font = '.036px Arial';
    context.fillText('The Glasshouse, London', .5, .739);
  });
  const design = texture(c => navyCard(c));
  const reverse = texture(c => navyCard(c, false, true));
  const noteDesign = texture(c => stationeryArtwork(c, true));
  const letter = texture(c => stationeryArtwork(c));
  const foilMask = texture(c => navyCard(c, true));
  const foilBuffer = texture(() => {});
  const faceBuffer = texture(() => {});
  const foilContext = foilBuffer.getContext('2d');
  const faceContext = faceBuffer.getContext('2d');
  let width = 0;
  let height = 0;
  let scale = 1;

  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    const pixelLimit = Math.sqrt(maxCanvasPixels / Math.max(1, width * height));
    scale = Math.max(1, Math.min(Math.max(devicePixelRatio || 1, 1.25), 2.5, pixelLimit));
    const pixelWidth = Math.ceil(width * scale);
    const pixelHeight = Math.ceil(height * scale);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    context.imageSmoothingQuality = 'high';
  }

  function lightInk(light, yaw, pitch, isBack, flyerAmount, letterAmount, invitationAmount, highlight) {
    faceContext.clearRect(0, 0, size, size);
    faceContext.drawImage(isBack ? reverse : design, 0, 0);
    if (!isBack && flyerAmount + letterAmount + invitationAmount < .99) {
      const strip = clamp(.53 + yaw / 183 + (light - 50) / 130, .01, .99);
      const gradient = foilContext.createLinearGradient((strip - .34) * size, 0, (strip + .29) * size, size * .19);
      gradient.addColorStop(0, '#bd896800');
      gradient.addColorStop(.31, '#e1bb8f14');
      gradient.addColorStop(.44, '#f3d3a868');
      gradient.addColorStop(.55, '#fff8e8fa');
      gradient.addColorStop(.61, '#fbe5b6ec');
      gradient.addColorStop(.71, '#dbb77a55');
      gradient.addColorStop(.84, '#e1bb8f1f');
      gradient.addColorStop(1, '#ae775800');
      foilContext.clearRect(0, 0, size, size);
      foilContext.drawImage(foilMask, 0, 0);
      foilContext.globalCompositeOperation = 'source-in';
      foilContext.fillStyle = gradient;
      foilContext.fillRect(0, 0, size, size);
      foilContext.globalCompositeOperation = 'source-over';
      faceContext.globalAlpha = highlight * (.58 + .42 * Math.abs(Math.cos(radians(yaw - 18))));
      faceContext.drawImage(foilBuffer, 0, 0);
    }
    if (flyerAmount) {
      faceContext.globalAlpha = flyerAmount;
      faceContext.drawImage(flyer, 0, 0, size, size);
    }
    if (letterAmount) {
      faceContext.globalAlpha = letterAmount;
      faceContext.drawImage(letter, 0, 0);
    }
    if (invitationAmount) {
      faceContext.globalAlpha = invitationAmount;
      faceContext.drawImage(invitation, 0, 0, size, size);
    }
    faceContext.globalAlpha = 1;
    const glow = faceContext.createLinearGradient(0, 0, size, size * (1 + pitch / 90));
    glow.addColorStop(0, '#fffaf019');
    glow.addColorStop(.43, '#ffffff00');
    glow.addColorStop(1, '#09181027');
    faceContext.fillStyle = glow;
    faceContext.fillRect(0, 0, size, size);
    return faceBuffer;
  }

  function draw(state) {
    if (!width || !height) return;
    const { x, y, fraction, maxWidth, ratio, pitch, yaw, roll, light, card, note, flare, curl, postcard } = state;
    const { envelopeArrival, flapOpening, invitationSlide } = state;
    const pieceWidth = Math.min(width * fraction / 100, maxWidth);
    const pieceHeight = pieceWidth / ratio;
    const px = width * x / 100;
    const py = height * y / 100;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, width, height);

    if (envelopeArrival < 1) {
      context.globalAlpha = 1 - envelopeArrival;
      shadow(context, px + pieceWidth * .06, py + pieceHeight * (.31 + flare * .08),
        pieceWidth * .7, pieceHeight * .59, .24 - flare * .095, roll * .54);
      if (postcard > .03) {
        const behind = pose(px + pieceWidth * postcard * .26, py + pieceHeight * postcard * .15,
          pieceWidth * postcard * .92, pieceHeight * postcard * .70, pitch * .6, yaw * .48, roll + 25);
        sheet(context, flyer, behind, { stockColour: '#fff' });
      }
      if (note > .03) {
        const behind = pose(px - pieceWidth * note * .32, py + pieceHeight * note * .24,
          pieceWidth * note * .76, pieceHeight * note * .40, pitch * .65, yaw * .43, roll - 20);
        sheet(context, noteDesign, behind, { stockColour: '#f7f7f5' });
      }
      const printPose = pose(px, py, pieceWidth, pieceHeight, pitch, yaw, roll, 24);
      const illuminated = lightInk(light, yaw, pitch, printPose.facing < 0, state.flyer, state.letter, 0, .54 + card * .35);
      sheet(context, illuminated, printPose, {
        curl: curl * pieceWidth,
        thickness: (1.1 + card * 3.9) * Math.min(1, pieceWidth / 330),
        stockColour: state.letter > .5 || state.flyer > .5 ? '#f7f7f5' : '#536784',
      });
      if (note > .08) {
        const stackWidth = pieceWidth * note * .56;
        const stackX = px + pieceWidth * note * .46;
        const stackY = py + pieceHeight * note * .31;
        const stackHeight = stackWidth / 1.527;
        const stacking = pose(stackX, stackY, stackWidth, stackHeight, 37, -10, -15, 32);
        shadow(context, stackX + stackWidth * .06, stackY + stackHeight * .45,
          stackWidth * .68, stackHeight * .47, .26, -14);
        for (let layer = 6; layer >= 0; layer--) {
          const stackLayer = {
            facing: stacking.facing,
            point(u, v, depth = 0) {
              const point = stacking.point(u, v, depth);
              return { x: point.x + layer * stackWidth * .003, y: point.y + layer * stackWidth * .012 };
            },
          };
          if (layer) polygon(context, outline(stackLayer.point), layer % 2 ? '#777e83' : '#a8afb4');
          else sheet(context, cardStack, stackLayer, { thickness: 1.15, stockColour: '#f4f5f8' });
        }
      }
    }
    if (envelopeArrival > 0) {
      context.globalAlpha = envelopeArrival;
      const inviteHeight = Math.min(pieceHeight, height * .39);
      const inviteWidth = inviteHeight * ratio;
      const envelopeHeight = inviteHeight * envelopeHeightRatio;
      const envelopeY = py + inviteHeight * .34;
      const envelopePose = pose(px, envelopeY, inviteWidth * envelopeWidthRatio, envelopeHeight,
        pitch * .64, yaw * .62, roll * .57);
      shadow(context, px + inviteWidth * .08, envelopeY + envelopeHeight * .40,
        inviteWidth * .83, envelopeHeight * .49, .19, roll * .55);
      drawEnvelope(context, envelopePose, flapOpening, envelopeHeight, 'back');
      if (flapOpening > 0) {
        const invitationPose = {
          facing: envelopePose.facing,
          point(u, v, z = 0) {
            return envelopePose.point(
              .5 + (u - .5) / envelopeWidthRatio,
              .5 + (v - .5 - .81 * invitationSlide) / envelopeHeightRatio,
              z + .6,
            );
          },
        };
        const illuminated = lightInk(light, yaw * .62, pitch * .64, false, 0, 0, 1, 0);
        sheet(context, illuminated, invitationPose, { thickness: 1.15, stockColour: '#faf4e6' });
      }
      drawEnvelope(context, envelopePose, flapOpening, envelopeHeight, 'front');
    }
    context.globalAlpha = 1;
    stage.classList.add('rendered-print');
  }

  resize();
  return { resize, draw };
}
