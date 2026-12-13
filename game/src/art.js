// Jala Senja art: every pixel is drawn in code on a 2D canvas.
// Tanja sail with mega mendung batik, carved ukiran frames, a gunungan
// ornament for the album, layered archipelago silhouettes and fish shapes.

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, size, color, align = 'left', weight = 700, font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

export function shadowText(ctx, str, x, y, size, color, align = 'left', weight = 800) {
  ctx.fillStyle = 'rgba(10,10,30,0.55)';
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.fillText(str, x + 2, y + 3);
  text(ctx, str, x, y, size, color, align, weight);
}

// A dark lacquered panel with a carved ukiran double frame and corner spirals.
export function panel(ctx, x, y, w, h, fill = 'rgba(16,22,44,0.88)') {
  ctx.save();
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  rr(ctx, x + 6, y + 6, w - 12, h - 12, 10);
  ctx.strokeStyle = 'rgba(232,184,92,0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // ukiran corner spirals
  ctx.strokeStyle = '#e8b85c';
  ctx.lineWidth = 1.8;
  for (const [cx, cy, sx, sy] of [[x + 16, y + 16, 1, 1], [x + w - 16, y + 16, -1, 1], [x + 16, y + h - 16, 1, -1], [x + w - 16, y + h - 16, -1, -1]]) {
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2.6; a += 0.35) {
      const rad = 1.5 + a * 0.85;
      const px = cx + Math.cos(a) * rad * sx;
      const py = cy + Math.sin(a) * rad * sy;
      if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// Mega mendung batik: layered blue cloud bands with pale outlines, clipped by caller.
export function batikClouds(ctx, x, y, w, h, seed = 1) {
  const blues = ['#173a6e', '#1d4e8c', '#2a6db0', '#4d97cc', '#8fc3e4', '#d7ecf7'];
  ctx.save();
  ctx.fillStyle = blues[0];
  ctx.fillRect(x, y, w, h);
  let rngState = seed * 7919 + 13;
  const rnd = () => { rngState = (rngState * 16807) % 2147483647; return rngState / 2147483647; };
  for (let band = 0; band < 6; band++) {
    const by = y + (h / 6) * band;
    ctx.fillStyle = blues[Math.min(blues.length - 1, band + 1)];
    ctx.beginPath();
    ctx.moveTo(x, by + h / 6);
    for (let px = x; px <= x + w; px += 14) {
      const wave = Math.sin((px - x) / 34 + band * 1.7 + seed) * 9 + Math.sin((px - x) / 13 + band) * 3;
      ctx.lineTo(px, by + 8 + wave);
    }
    ctx.lineTo(x + w, by + h / 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,244,214,0.75)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // little batik dots along the band
    ctx.fillStyle = 'rgba(255,233,180,0.8)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x + rnd() * w, by + 12 + rnd() * (h / 6 - 14), 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// The tanja-sail perahu with fisherman. (x, y) is the waterline centre.
// bend: rod bend 0..1. Returns the rod tip position.
export function drawBoat(ctx, x, y, t, bend = 0, scale = 1) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 1.3) * 3);
  ctx.scale(scale, scale);
  // hull: long curved perahu with raised prow
  ctx.beginPath();
  ctx.moveTo(-150, -6);
  ctx.quadraticCurveTo(-120, 26, -40, 30);
  ctx.quadraticCurveTo(70, 32, 150, -18);
  ctx.quadraticCurveTo(162, -34, 150, -40);
  ctx.quadraticCurveTo(90, -12, 0, -10);
  ctx.quadraticCurveTo(-95, -10, -138, -22);
  ctx.quadraticCurveTo(-156, -18, -150, -6);
  ctx.closePath();
  const hullGrad = ctx.createLinearGradient(0, -40, 0, 34);
  hullGrad.addColorStop(0, '#7a4a26');
  hullGrad.addColorStop(0.55, '#5d3618');
  hullGrad.addColorStop(1, '#3d2310');
  ctx.fillStyle = hullGrad;
  ctx.fill();
  ctx.strokeStyle = '#2a1708';
  ctx.lineWidth = 2;
  ctx.stroke();
  // hull stripe + carved prow spiral
  ctx.beginPath();
  ctx.moveTo(-140, -12);
  ctx.quadraticCurveTo(0, 2, 146, -26);
  ctx.strokeStyle = '#e8b85c';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  for (let a = 0; a <= Math.PI * 2.4; a += 0.3) {
    const rad = 1.5 + a * 0.9;
    const px = 146 + Math.cos(a) * rad;
    const py = -44 + Math.sin(a) * rad;
    if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = '#e8b85c';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // mast and tanja sail (tilted rectangular sail) filled with batik
  const mastTop = { x: -34, y: -238 };
  ctx.strokeStyle = '#4a2c12';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-58, -8);
  ctx.lineTo(mastTop.x, mastTop.y);
  ctx.stroke();
  const sail = [[mastTop.x, mastTop.y], [86, -196], [64, -52], [-52, -86]];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(sail[0][0], sail[0][1]);
  for (let i = 1; i < 4; i++) ctx.lineTo(sail[i][0], sail[i][1]);
  ctx.closePath();
  ctx.clip();
  batikClouds(ctx, -60, -245, 160, 200, 3);
  // warm dusk light wash on the sail
  const wash = ctx.createLinearGradient(-60, -245, 100, -45);
  wash.addColorStop(0, 'rgba(255,150,70,0)');
  wash.addColorStop(1, 'rgba(255,140,60,0.35)');
  ctx.fillStyle = wash;
  ctx.fillRect(-60, -245, 160, 200);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(sail[0][0], sail[0][1]);
  for (let i = 1; i < 4; i++) ctx.lineTo(sail[i][0], sail[i][1]);
  ctx.closePath();
  ctx.strokeStyle = '#2a1708';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // rigging
  ctx.strokeStyle = 'rgba(30,20,10,0.7)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(mastTop.x, mastTop.y);
  ctx.lineTo(148, -36);
  ctx.moveTo(mastTop.x, mastTop.y);
  ctx.lineTo(-142, -18);
  ctx.stroke();
  // little red-white pennant
  ctx.beginPath();
  ctx.moveTo(mastTop.x, mastTop.y);
  ctx.quadraticCurveTo(mastTop.x + 26, mastTop.y + 4 + Math.sin(t * 5) * 3, mastTop.x + 40, mastTop.y + 10);
  ctx.lineTo(mastTop.x, mastTop.y + 13);
  ctx.closePath();
  ctx.fillStyle = '#d83a2e';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(mastTop.x, mastTop.y + 13);
  ctx.quadraticCurveTo(mastTop.x + 22, mastTop.y + 15 + Math.sin(t * 5) * 3, mastTop.x + 34, mastTop.y + 19);
  ctx.lineTo(mastTop.x, mastTop.y + 23);
  ctx.closePath();
  ctx.fillStyle = '#f6f0e2';
  ctx.fill();
  // fisherman: caping hat, sarong, leaning into the rod
  const fx = 78;
  const fy = -14;
  ctx.strokeStyle = '#3d2310';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath(); // legs in sarong
  ctx.moveTo(fx - 4, fy);
  ctx.lineTo(fx + 2, fy - 34);
  ctx.lineTo(fx + 16, fy - 2);
  ctx.stroke();
  ctx.beginPath(); // sarong cloth
  ctx.moveTo(fx - 10, fy - 2);
  ctx.lineTo(fx + 20, fy - 4);
  ctx.lineTo(fx + 12, fy - 40);
  ctx.lineTo(fx - 2, fy - 38);
  ctx.closePath();
  ctx.fillStyle = '#8c2e3d';
  ctx.fill();
  ctx.fillStyle = 'rgba(255,220,150,0.5)';
  for (let i = 0; i < 4; i++) ctx.fillRect(fx - 6 + i * 7, fy - 34, 3, 28);
  const lean = bend * 14;
  const shoulder = { x: fx + 6 + lean, y: fy - 66 };
  ctx.strokeStyle = '#8c5a33';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(fx + 4, fy - 36);
  ctx.lineTo(shoulder.x, shoulder.y);
  ctx.stroke();
  // head + caping
  ctx.beginPath();
  ctx.arc(shoulder.x + 3, shoulder.y - 14, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#a06a3a';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(shoulder.x - 20, shoulder.y - 18);
  ctx.quadraticCurveTo(shoulder.x + 3, shoulder.y - 36, shoulder.x + 27, shoulder.y - 18);
  ctx.quadraticCurveTo(shoulder.x + 3, shoulder.y - 11, shoulder.x - 20, shoulder.y - 18);
  ctx.closePath();
  ctx.fillStyle = '#d8b96a';
  ctx.fill();
  ctx.strokeStyle = '#a8842f';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // arms to rod grip
  const grip = { x: fx + 34 + lean, y: fy - 52 };
  ctx.strokeStyle = '#8c5a33';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(shoulder.x, shoulder.y + 2);
  ctx.lineTo(grip.x, grip.y);
  ctx.stroke();
  // rod: a bending quadratic, tip pulled down/right by bend
  const tip = { x: grip.x + 168 - bend * 34, y: grip.y - 118 + bend * 62 };
  const ctrl = { x: grip.x + 92, y: grip.y - 104 + bend * 26 };
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 8);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y);
  ctx.strokeStyle = '#3a2410';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 8);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y);
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // reel drum
  ctx.beginPath();
  ctx.arc(grip.x + 4, grip.y + 8, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#6e4a1f';
  ctx.fill();
  ctx.strokeStyle = '#e8b85c';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  return { x: x + tip.x * scale, y: y + Math.sin(t * 1.3) * 3 + tip.y * scale, gripX: x + grip.x * scale, gripY: y + grip.y * scale };
}

// A fish silhouette with tail, fin, eye and scale arcs. angle in radians.
export function drawFish(ctx, x, y, len, species, angle = 0, flip = 1, ghost = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip, 1);
  const h = len * 0.34;
  const body = ghost ? 'rgba(110,140,175,0.55)' : species.color;
  const belly = ghost ? 'rgba(170,195,220,0.45)' : species.belly;
  // tail
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.66, -h * 0.85, -len * 0.62, -h * 0.15);
  ctx.quadraticCurveTo(-len * 0.56, 0, -len * 0.62, h * 0.15);
  ctx.quadraticCurveTo(-len * 0.66, h * 0.85, -len * 0.42, 0);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  // body
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h, len * 0.34, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.52, -h * 0.1, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, h * 0.1, len * 0.34, h * 0.42);
  ctx.quadraticCurveTo(-len * 0.1, h, -len * 0.48, 0);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,16,30,0.45)';
  ctx.lineWidth = Math.max(1, len * 0.012);
  ctx.stroke();
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h * 0.78);
  ctx.quadraticCurveTo(len * 0.02, -h * 1.35, len * 0.2, -h * 0.55);
  ctx.quadraticCurveTo(0, -h * 0.7, -len * 0.18, -h * 0.78);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  // scale arcs
  if (!ghost && len > 34) {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 3; j++) {
        ctx.beginPath();
        ctx.arc(-len * 0.28 + i * len * 0.16, -h * 0.35 + j * h * 0.35, len * 0.07, -0.9, 0.9);
        ctx.stroke();
      }
    }
  }
  // gill + eye + mouth
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.52, -1.1, 1.1);
  ctx.strokeStyle = 'rgba(10,16,30,0.5)';
  ctx.lineWidth = Math.max(1, len * 0.014);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(len * 0.38, -h * 0.18, Math.max(1.6, len * 0.035), 0, Math.PI * 2);
  ctx.fillStyle = ghost ? 'rgba(90,105,120,0.5)' : '#10141f';
  ctx.fill();
  if (!ghost) {
    ctx.beginPath();
    ctx.arc(len * 0.39, -h * 0.21, Math.max(0.7, len * 0.013), 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(len * 0.52, h * 0.08);
  ctx.quadraticCurveTo(len * 0.44, h * 0.16, len * 0.38, h * 0.1);
  ctx.strokeStyle = 'rgba(10,16,30,0.6)';
  ctx.stroke();
  ctx.restore();
}

// Gunungan: the wayang tree-of-life leaf, used as the album ornament.
export function drawGunungan(ctx, x, y, h, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  const w = h * 0.62;
  ctx.beginPath();
  ctx.moveTo(0, -h / 2);
  ctx.quadraticCurveTo(w / 2, -h * 0.18, w * 0.42, h * 0.22);
  ctx.quadraticCurveTo(w * 0.3, h * 0.44, 0, h / 2);
  ctx.quadraticCurveTo(-w * 0.3, h * 0.44, -w * 0.42, h * 0.22);
  ctx.quadraticCurveTo(-w / 2, -h * 0.18, 0, -h / 2);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, '#e8b85c');
  grad.addColorStop(0.5, '#b8732e');
  grad.addColorStop(1, '#7a3d1a');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#5d2c10';
  ctx.lineWidth = 2;
  ctx.stroke();
  // inner leaf + tree branches
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.4);
  ctx.quadraticCurveTo(w * 0.34, -h * 0.1, w * 0.28, h * 0.2);
  ctx.quadraticCurveTo(w * 0.18, h * 0.38, 0, h * 0.42);
  ctx.quadraticCurveTo(-w * 0.18, h * 0.38, -w * 0.28, h * 0.2);
  ctx.quadraticCurveTo(-w * 0.34, -h * 0.1, 0, -h * 0.4);
  ctx.closePath();
  ctx.fillStyle = 'rgba(58,32,12,0.85)';
  ctx.fill();
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.42);
  ctx.lineTo(0, -h * 0.3);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const by = h * 0.3 - i * h * 0.14;
    const spread = w * (0.26 - i * 0.035);
    ctx.beginPath();
    ctx.moveTo(0, by);
    ctx.quadraticCurveTo(spread * 0.6, by - h * 0.05, spread, by - h * 0.11);
    ctx.moveTo(0, by);
    ctx.quadraticCurveTo(-spread * 0.6, by - h * 0.05, -spread, by - h * 0.11);
    ctx.stroke();
    ctx.fillStyle = '#7fd08a';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * spread, by - h * 0.12, h * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // flame tip
  ctx.beginPath();
  ctx.moveTo(0, -h / 2 - h * 0.07);
  ctx.quadraticCurveTo(h * 0.045, -h / 2, 0, -h / 2 + h * 0.03);
  ctx.quadraticCurveTo(-h * 0.045, -h / 2, 0, -h / 2 - h * 0.07);
  ctx.fillStyle = '#ff9a4d';
  ctx.fill();
  ctx.restore();
}

// Layered island / volcano silhouettes along the horizon.
export function drawIslands(ctx, horizonY, t, dark) {
  const layers = [
    { color: dark ? 'rgba(24,32,64,0.75)' : 'rgba(90,80,120,0.55)', base: horizonY, peaks: [[60, 70], [300, 120], [560, 60], [820, 95]] },
    { color: dark ? 'rgba(14,22,48,0.92)' : 'rgba(52,52,92,0.8)', base: horizonY + 6, peaks: [[-40, 46], [210, 84], [470, 40], [700, 70], [900, 38]] },
  ];
  for (const layer of layers) {
    ctx.beginPath();
    ctx.moveTo(-20, layer.base);
    for (const [px, ph] of layer.peaks) {
      ctx.quadraticCurveTo(px + 40, layer.base - ph, px + 95, layer.base - ph * 0.92);
      ctx.quadraticCurveTo(px + 150, layer.base - ph * 0.55, px + 215, layer.base);
    }
    ctx.lineTo(1300, layer.base);
    ctx.closePath();
    ctx.fillStyle = layer.color;
    ctx.fill();
  }
  // volcano smoke wisp
  ctx.strokeStyle = 'rgba(240,230,220,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 10; i++) {
    const px = 395 + i * 7 + Math.sin(t * 0.7 + i) * 4;
    const py = horizonY - 118 - i * 6;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

export function drawWaves(ctx, y0, y1, t, tint) {
  for (let row = 0; row < 5; row++) {
    const y = y0 + ((y1 - y0) / 5) * row + 12;
    ctx.strokeStyle = tint;
    ctx.globalAlpha = 0.16 + row * 0.05;
    ctx.lineWidth = 2 + row * 0.4;
    ctx.beginPath();
    for (let x = -10; x <= 1290; x += 18) {
      const yy = y + Math.sin(x / 55 + t * 1.6 + row * 1.3) * (2.5 + row * 0.5);
      if (x === -10) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawSplash(ctx, x, y, t, scale = 1) {
  ctx.save();
  ctx.strokeStyle = 'rgba(235,248,255,0.9)';
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI - Math.PI;
    const len = (16 + ((i * 37) % 22)) * scale * (0.8 + 0.2 * Math.sin(t * 9 + i));
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 6 * scale, y);
    ctx.quadraticCurveTo(
      x + Math.cos(a) * len * 0.7, y - Math.abs(Math.sin(a)) * len - 6 * scale,
      x + Math.cos(a) * len, y + 2,
    );
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * len, y - Math.abs(Math.sin(a)) * len * 0.4, 2.2 * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(235,248,255,0.95)';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 42 * scale, 7 * scale, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(235,248,255,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}
