import * as THREE from 'three';

export const SANS = '"Arial Narrow", "Helvetica Neue", Arial, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvasTexture(width, height, draw, options = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = options.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  texture.anisotropy = options.anisotropy ?? 8;
  if (options.repeat) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(options.repeat[0], options.repeat[1]);
  }
  texture.needsUpdate = true;
  return texture;
}

export function makeLeatherTextures() {
  const random = rng(8241982);
  const color = canvasTexture(
    768,
    768,
    (ctx, w, h) => {
      ctx.fillStyle = '#0b0d0e';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 5600; i++) {
        const x = random() * w;
        const y = random() * h;
        const rx = 1.2 + random() * 3.8;
        const ry = 1.2 + random() * 3.2;
        const light = 9 + Math.floor(random() * 12);
        ctx.fillStyle = 'rgba(' + light + ',' + (light + 1) + ',' + (light + 2) + ',' + (0.28 + random() * 0.5) + ')';
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { repeat: [8, 3.5] }
  );

  const bump = canvasTexture(
    768,
    768,
    (ctx, w, h) => {
      ctx.fillStyle = '#4c4c4c';
      ctx.fillRect(0, 0, w, h);
      const bumpRandom = rng(1982);
      for (let i = 0; i < 6200; i++) {
        const x = bumpRandom() * w;
        const y = bumpRandom() * h;
        const r = 2 + bumpRandom() * 5;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(225,225,225,0.82)');
        g.addColorStop(0.58, 'rgba(145,145,145,0.55)');
        g.addColorStop(1, 'rgba(45,45,45,0.05)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.15, r * 0.85, bumpRandom() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { repeat: [8, 3.5], linear: true }
  );

  return { color, bump };
}

export function makeShutterDialTexture() {
  const speeds = ['4000', '2000', '1000', '500', '250', '125', '60', '30', '15', '8', '4', '2', '1', 'B'];
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const bg = ctx.createRadialGradient(cx - 90, cy - 110, 20, cx, cy, 510);
    bg.addColorStop(0, '#2b2d2f');
    bg.addColorStop(0.62, '#111314');
    bg.addColorStop(1, '#050606');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(225,225,215,0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 470, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 205, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < speeds.length; i++) {
      const angle = -Math.PI / 2 + (i / speeds.length) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle + Math.PI / 2);
      ctx.translate(0, -296);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = speeds[i] === '4000' || speeds[i] === 'B' ? '#ff8b3d' : '#f3f0e6';
      ctx.font = (speeds[i].length > 2 ? '700 54px ' : '700 64px ') + SANS;
      ctx.fillText(speeds[i], 0, 0);
      ctx.strokeStyle = 'rgba(245,242,232,0.72)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, -118);
      ctx.lineTo(0, -168);
      ctx.stroke();
      ctx.restore();

      const ma = angle + Math.PI * 2 / speeds.length / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ma);
      ctx.strokeStyle = 'rgba(245,242,232,0.48)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -438);
      ctx.lineTo(0, -462);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = '#0b0c0d';
    ctx.beginPath();
    ctx.arc(cx, cy, 188, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 150, 0, Math.PI * 2);
    ctx.stroke();
  });
}

export function makeApertureRingTexture() {
  const values = ['1.4', '2', '2.8', '4', '5.6', '8', '11', '16'];
  return canvasTexture(2048, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#202224');
    grad.addColorStop(0.28, '#0c0d0e');
    grad.addColorStop(0.78, '#080909');
    grad.addColorStop(1, '#1a1c1d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 2;
    for (let y = 28; y < h; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const center = w / 2;
    const gap = 112;
    for (let i = 0; i < values.length; i++) {
      const x = center + (i - (values.length - 1) / 2) * gap;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = i === values.length - 1 ? '#ff8a36' : '#f1efe7';
      ctx.font = '700 67px ' + SANS;
      ctx.fillText(values[i], x, h * 0.55);
      ctx.fillStyle = 'rgba(242,239,229,0.8)';
      ctx.beginPath();
      ctx.arc(x, h * 0.25, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function makeDistanceScaleTexture() {
  const meters = ['∞', '10', '5', '3', '2', '1.5', '1.2', '1', '0.8', '0.7', '0.6', '0.5', '0.45'];
  const feet = ['∞', '30', '15', '10', '7', '5', '4', '3.5', '2.5', '2', '1.8', '1.5'];
  return canvasTexture(2048, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#242628');
    grad.addColorStop(0.2, '#0d0f10');
    grad.addColorStop(0.8, '#090a0b');
    grad.addColorStop(1, '#1a1b1c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const center = w / 2;
    const gap = 106;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < meters.length; i++) {
      const x = center + (i - (meters.length - 1) / 2) * gap;
      ctx.fillStyle = i === meters.length - 1 ? '#ff8a36' : '#f4f1e8';
      ctx.font = '700 55px ' + SANS;
      ctx.fillText(meters[i], x, h * 0.38);
      if (i < meters.length - 1) {
        ctx.fillStyle = 'rgba(240,237,226,0.72)';
        ctx.beginPath();
        ctx.arc(x + gap / 2, h * 0.25, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (i < feet.length) {
        ctx.fillStyle = i === feet.length - 1 ? '#ff9a46' : '#62b8d1';
        ctx.font = '700 43px ' + SANS;
        ctx.fillText(feet[i], x, h * 0.76);
      }
    }

    ctx.strokeStyle = 'rgba(244,241,232,0.7)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(center, 12);
    ctx.lineTo(center, 45);
    ctx.stroke();
  });
}

function drawArcText(ctx, text, cx, cy, radius, centerAngle, step, direction, rotationOffset) {
  const start = centerAngle - direction * step * (text.length - 1) / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < text.length; i++) {
    const angle = start + direction * step * i;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + rotationOffset);
    ctx.fillText(text[i], 0, 0);
    ctx.restore();
  }
}

export function makeFrontRingDecal() {
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.clearRect(0, 0, w, h);

    const ringGrad = ctx.createRadialGradient(cx - 80, cy - 100, 230, cx, cy, 515);
    ringGrad.addColorStop(0.68, '#0a0b0c');
    ringGrad.addColorStop(0.86, '#17191a');
    ringGrad.addColorStop(0.97, '#080909');
    ringGrad.addColorStop(1, '#262829');
    ctx.fillStyle = ringGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 510, 0, Math.PI * 2);
    ctx.arc(cx, cy, 370, 0, Math.PI * 2, true);
    ctx.fill('evenodd');

    ctx.strokeStyle = 'rgba(230,230,220,0.38)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 500, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(cx, cy, 373, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#f3f0e7';
    ctx.font = '700 43px ' + SANS;
    drawArcText(ctx, 'NIKKOR 50mm 1:1.4', cx, cy, 437, -Math.PI / 2, 0.071, 1, Math.PI / 2);

    ctx.fillStyle = '#ff9142';
    ctx.font = '700 37px ' + SANS;
    drawArcText(ctx, 'AI-S  ·  Nº 672841', cx, cy, 437, Math.PI / 2, 0.066, -1, -Math.PI / 2);
  });
}

export function makeLensCoatingTexture() {
  return canvasTexture(768, 768, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 376, 0, Math.PI * 2);
    ctx.clip();

    const base = ctx.createRadialGradient(cx * 0.72, cy * 0.63, 20, cx, cy, 382);
    base.addColorStop(0, 'rgba(170,230,255,0.05)');
    base.addColorStop(0.22, 'rgba(38,136,174,0.28)');
    base.addColorStop(0.5, 'rgba(9,58,102,0.68)');
    base.addColorStop(0.74, 'rgba(26,72,136,0.72)');
    base.addColorStop(0.9, 'rgba(112,58,183,0.62)');
    base.addColorStop(1, 'rgba(244,89,163,0.48)');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = 'rgba(150,226,252,0.42)';
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.ellipse(cx - 155, cy - 100, 305, 238, -0.58, Math.PI * 0.92, Math.PI * 1.57);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(112,190,255,0.24)';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.ellipse(cx - 92, cy - 80, 320, 270, -0.52, Math.PI * 1.08, Math.PI * 1.7);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(196,110,240,0.28)';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.ellipse(cx + 138, cy + 82, 320, 245, 0.64, Math.PI * 1.82, Math.PI * 2.42);
    ctx.stroke();

    const glint = ctx.createRadialGradient(cx - 112, cy - 132, 4, cx - 112, cy - 132, 155);
    glint.addColorStop(0, 'rgba(232,248,255,0.28)');
    glint.addColorStop(0.45, 'rgba(124,206,238,0.12)');
    glint.addColorStop(1, 'rgba(80,160,205,0)');
    ctx.fillStyle = glint;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  });
}

export function makeLabelTexture(text, options = {}) {
  const width = options.width ?? 1024;
  const height = options.height ?? 256;
  return canvasTexture(width, height, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    if (options.background) {
      ctx.fillStyle = options.background;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.textAlign = options.align ?? 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = options.color ?? '#f2efe6';
    const weight = options.weight ?? 700;
    const size = options.fontSize ?? Math.floor(h * 0.64);
    ctx.font = weight + ' ' + size + 'px ' + (options.family ?? SANS);
    if (options.italic) ctx.font = 'italic ' + ctx.font;
    const x = options.align === 'left' ? w * 0.05 : options.align === 'right' ? w * 0.95 : w / 2;
    ctx.fillText(text, x, h * 0.53);
  });
}

export function makeCounterTexture(value = 24) {
  return canvasTexture(512, 160, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#17191a');
    grad.addColorStop(0.5, '#050606');
    grad.addColorStop(1, '#1c1e1f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3b3d3e';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#f2efe4';
    ctx.font = '700 112px ' + SANS;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(value).padStart(2, '0'), w / 2, h * 0.52);
  });
}

export function makeMemoTexture() {
  return canvasTexture(768, 512, (ctx, w, h) => {
    ctx.fillStyle = '#151719';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d4d0c5';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#6e241c';
    ctx.fillRect(28, 28, w - 56, 94);
    ctx.fillStyle = '#efe8da';
    ctx.font = '700 54px ' + SANS;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('FILM', 56, 76);
    ctx.textAlign = 'right';
    ctx.fillText('36 EXP', w - 58, 76);

    ctx.strokeStyle = 'rgba(235,229,214,0.35)';
    ctx.lineWidth = 3;
    for (let y = 174; y < h - 30; y += 62) {
      ctx.beginPath();
      ctx.moveTo(48, y);
      ctx.lineTo(w - 48, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#f1ebde';
    ctx.textAlign = 'center';
    ctx.font = 'italic 700 62px ' + SERIF;
    ctx.fillText('Nikon FM2  ·  ISO 100', w / 2, h * 0.69);
  });
}

export function makeHotShoeTexture() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(8,9,10,0.92)';
    ctx.beginPath();
    ctx.roundRect(w * 0.22, h * 0.15, w * 0.56, h * 0.7, 24);
    ctx.fill();
    ctx.strokeStyle = '#c9c8c1';
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(w * 0.22, h * 0.22);
    ctx.lineTo(w * 0.22, h * 0.69);
    ctx.lineTo(w * 0.35, h * 0.69);
    ctx.moveTo(w * 0.78, h * 0.22);
    ctx.lineTo(w * 0.78, h * 0.69);
    ctx.lineTo(w * 0.65, h * 0.69);
    ctx.stroke();
    ctx.fillStyle = '#b9b8b2';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111314';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 19, 0, Math.PI * 2);
    ctx.fill();
  });
}
