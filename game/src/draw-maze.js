// Drawing the hedge garden itself: stone corridors, ivy walls, the light
// gate beacon, pickups, the little cartographer and her lantern.

import { cellXY } from './maze.js';
import { cellNoise } from './rng.js';
import {
  MAZE_AREA, PALETTE, cellCentre, drawText, fillRoundRect, mazeGeometry,
} from './render-utils.js';

export function drawBackdrop(ctx, game) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 720);
  gradient.addColorStop(0, '#2a3550');
  gradient.addColorStop(0.45, PALETTE.duskMid);
  gradient.addColorStop(1, PALETTE.duskDeep);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1280, 720);

  // Early stars and drifting fireflies over the garden.
  for (let i = 0; i < 70; i++) {
    const x = cellNoise(i, 7, 11) * 1280;
    const y = cellNoise(i, 13, 17) * 300;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(game.clock * 0.7 + i));
    ctx.fillStyle = `rgba(240,244,255,${0.5 * twinkle})`;
    ctx.fillRect(x, y, 2, 2);
  }
  for (let i = 0; i < 26; i++) {
    const baseX = cellNoise(i, 29, 3) * 1280;
    const baseY = 120 + cellNoise(i, 31, 5) * 560;
    const x = baseX + Math.sin(game.clock * 0.4 + i * 1.7) * 16;
    const y = baseY + Math.cos(game.clock * 0.55 + i * 2.3) * 10;
    const glow = 0.25 + 0.55 * Math.abs(Math.sin(game.clock * 1.3 + i * 2.1));
    ctx.fillStyle = `rgba(255,214,120,${glow})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStoneFloor(ctx, game, geo) {
  const { grid } = game.level;
  fillRoundRect(ctx, geo.originX - 12, geo.originY - 12, geo.width + 24, geo.height + 24, 16, '#101c28');
  for (const cell of grid.cells) {
    const px = geo.originX + cell.x * geo.cell;
    const py = geo.originY + cell.y * geo.cell;
    const checker = (cell.x + cell.y) % 2 === 0;
    ctx.fillStyle = checker ? PALETTE.stoneCream : PALETTE.stoneShade;
    ctx.fillRect(px, py, geo.cell, geo.cell);
    // A crack or pebble or two, fixed per cell so the stone sits still.
    const n = cellNoise(cell.x, cell.y, 41);
    if (n > 0.74) {
      ctx.strokeStyle = 'rgba(150,128,86,0.32)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const cx = px + geo.cell * (0.3 + n * 0.3);
      const cy = py + geo.cell * 0.34;
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + geo.cell * 0.1, cy + geo.cell * 0.13);
      ctx.lineTo(cx + geo.cell * 0.03, cy + geo.cell * 0.26);
      ctx.stroke();
    }
  }
}

// Gold wash on corridors already walked, drawn over the cached stonework.
function drawExploredWash(ctx, game, geo) {
  const { grid } = game.level;
  const inset = geo.cell * 0.17;
  const size = geo.cell - inset * 2;
  for (const index of game.level.revealed) {
    if (game.level.explored.has(index)) continue;
    const cell = grid.cells[index];
    ctx.fillStyle = 'rgba(217,164,65,0.08)';
    ctx.fillRect(geo.originX + cell.x * geo.cell + inset, geo.originY + cell.y * geo.cell + inset, size, size);
  }
  for (const index of game.level.explored) {
    const cell = grid.cells[index];
    ctx.fillStyle = 'rgba(217,164,65,0.22)';
    ctx.fillRect(geo.originX + cell.x * geo.cell + inset, geo.originY + cell.y * geo.cell + inset, size, size);
  }
}

function hedgeSegment(ctx, x1, y1, x2, y2, thickness, seedX, seedY) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = PALETTE.hedgeDark;
  ctx.lineWidth = thickness * 1.25;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.hedgeMid;
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.hedgeLight;
  ctx.lineWidth = thickness * 0.45;
  ctx.beginPath();
  ctx.moveTo(x1, y1 - thickness * 0.14);
  ctx.lineTo(x2, y2 - thickness * 0.14);
  ctx.stroke();
  // Leaf speckles along the hedge top.
  const length = Math.hypot(x2 - x1, y2 - y1);
  const dots = Math.max(2, Math.floor(length / 9));
  for (let i = 0; i < dots; i++) {
    const t = (i + 0.5) / dots;
    const jitter = (cellNoise(seedX * 3 + i, seedY * 5 + i, 23) - 0.5) * thickness * 0.7;
    const horizontal = Math.abs(x2 - x1) > Math.abs(y2 - y1);
    const px = x1 + (x2 - x1) * t + (horizontal ? 0 : jitter);
    const py = y1 + (y2 - y1) * t + (horizontal ? jitter : 0) - thickness * 0.12;
    ctx.fillStyle = i % 3 === 0 ? PALETTE.hedgeSpeckle : 'rgba(121,201,140,0.5)';
    ctx.beginPath();
    ctx.arc(px, py, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHedges(ctx, game, geo) {
  const { grid } = game.level;
  const thickness = Math.max(9, geo.cell * 0.3);
  for (const cell of grid.cells) {
    const px = geo.originX + cell.x * geo.cell;
    const py = geo.originY + cell.y * geo.cell;
    if (cell.walls.n) hedgeSegment(ctx, px, py, px + geo.cell, py, thickness, cell.x, cell.y * 2);
    if (cell.walls.w) hedgeSegment(ctx, px, py, px, py + geo.cell, thickness, cell.x * 2, cell.y);
    if (cell.x === grid.width - 1 && cell.walls.e) {
      hedgeSegment(ctx, px + geo.cell, py, px + geo.cell, py + geo.cell, thickness, cell.x, cell.y);
    }
    if (cell.y === grid.height - 1 && cell.walls.s) {
      hedgeSegment(ctx, px, py + geo.cell, px + geo.cell, py + geo.cell, thickness, cell.x, cell.y);
    }
  }
}

function drawDuskDim(ctx, game, geo) {
  // Corridors far from the lantern sink into blue dusk, but stay readable:
  // the whole maze is visible, the lantern just tells you where you are.
  const { grid } = game.level;
  for (const cell of grid.cells) {
    const dist = Math.hypot(cell.x - game.player.drawX, cell.y - game.player.drawY);
    const alpha = Math.min(0.42, Math.max(0, (dist - 3.2) / 9) * 0.42);
    if (alpha <= 0.01) continue;
    ctx.fillStyle = `rgba(18,30,58,${alpha})`;
    ctx.fillRect(
      geo.originX + cell.x * geo.cell - 2,
      geo.originY + cell.y * geo.cell - 2,
      geo.cell + 4,
      geo.cell + 4,
    );
  }
}

function drawIvyGate(ctx, game, geo, gate) {
  const a = cellXY(game.level.grid, gate.a);
  const b = cellXY(game.level.grid, gate.b);
  const ca = cellCentre(geo, a.x, a.y);
  const cb = cellCentre(geo, b.x, b.y);
  const mx = (ca.px + cb.px) / 2;
  const my = (ca.py + cb.py) / 2;
  const vertical = a.x !== b.x; // gate spans a vertical edge
  const span = geo.cell * 0.92;
  const openAmount = gate.open ? Math.min(1, gate.openAnim) : 0;

  // Two stone posts with ivy climbing them.
  const post = (offset) => {
    const px = vertical ? mx : mx + offset;
    const py = vertical ? my + offset : my;
    fillRoundRect(ctx, px - 6, py - 6, 12, 12, 4, '#8d99a8');
    ctx.fillStyle = PALETTE.hedgeLight;
    for (let i = 0; i < 5; i++) {
      const angle = i * 1.35 + offset;
      ctx.beginPath();
      ctx.arc(px + Math.cos(angle) * 7, py + Math.sin(angle) * 7, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  post(-span / 2);
  post(span / 2);

  if (openAmount < 1) {
    // Woven ivy bars that part as the gate opens.
    const bars = 5;
    for (let i = 0; i < bars; i++) {
      const t = (i + 0.5) / bars - 0.5;
      const parted = Math.sign(t || 1) * openAmount * span * 0.42;
      const along = t * span + parted;
      const px = vertical ? mx : mx + along;
      const py = vertical ? my + along : my;
      ctx.strokeStyle = i % 2 ? PALETTE.hedgeMid : '#35784d';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (vertical) {
        ctx.moveTo(px - 3, py - geo.cell * 0.3);
        ctx.quadraticCurveTo(px + 5, py, px - 3, py + geo.cell * 0.3);
      } else {
        ctx.moveTo(px - geo.cell * 0.3, py - 3);
        ctx.quadraticCurveTo(px, py + 5, px + geo.cell * 0.3, py - 3);
      }
      ctx.stroke();
      ctx.fillStyle = PALETTE.hedgeSpeckle;
      ctx.beginPath();
      ctx.arc(px + 3, py - 4, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (!gate.open) {
    // The brass padlock, big enough to read at a glance.
    const bob = Math.sin(game.clock * 2.4 + mx) * 1.2;
    ctx.fillStyle = 'rgba(255,217,122,0.28)';
    ctx.beginPath();
    ctx.arc(mx, my + bob, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6414';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(mx, my - 5 + bob, 7, Math.PI, 0);
    ctx.stroke();
    fillRoundRect(ctx, mx - 10, my - 5 + bob, 20, 17, 4, PALETTE.brass);
    ctx.fillStyle = '#6d4d0d';
    ctx.beginPath();
    ctx.arc(mx, my + 2 + bob, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(mx - 1.6, my + 2 + bob, 3.2, 6);
  }
}

function drawExitGate(ctx, game, geo) {
  const exitCell = game.level.grid.cells[game.level.exit];
  const { px, py } = cellCentre(geo, exitCell.x, exitCell.y);
  const pulse = 0.5 + 0.5 * Math.sin(game.clock * 2.6);

  // Beacon of light so the way out is always worth finding — and findable.
  const beam = ctx.createLinearGradient(px, py - geo.cell * 3.4, px, py);
  beam.addColorStop(0, 'rgba(125,242,226,0)');
  beam.addColorStop(1, `rgba(125,242,226,${0.32 + pulse * 0.18})`);
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(px - geo.cell * 0.16, py);
  ctx.lineTo(px - geo.cell * 0.5, py - geo.cell * 3.4);
  ctx.lineTo(px + geo.cell * 0.5, py - geo.cell * 3.4);
  ctx.lineTo(px + geo.cell * 0.16, py);
  ctx.closePath();
  ctx.fill();

  const halo = ctx.createRadialGradient(px, py, 2, px, py, geo.cell * 1.15);
  halo.addColorStop(0, `rgba(234,255,251,${0.75 + pulse * 0.2})`);
  halo.addColorStop(0.45, 'rgba(125,242,226,0.4)');
  halo.addColorStop(1, 'rgba(125,242,226,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(px, py, geo.cell * 1.15, 0, Math.PI * 2);
  ctx.fill();

  // Stone arch with a glowing doorway.
  const w = geo.cell * 0.72;
  const h = geo.cell * 0.92;
  ctx.fillStyle = '#93a5b5';
  ctx.beginPath();
  ctx.moveTo(px - w / 2, py + h / 2);
  ctx.lineTo(px - w / 2, py - h * 0.08);
  ctx.arc(px, py - h * 0.08, w / 2, Math.PI, 0);
  ctx.lineTo(px + w / 2, py + h / 2);
  ctx.closePath();
  ctx.fill();
  const iw = w * 0.66;
  const ih = h * 0.86;
  const doorGlow = ctx.createLinearGradient(px, py - ih / 2, px, py + ih / 2);
  doorGlow.addColorStop(0, PALETTE.exitCore);
  doorGlow.addColorStop(1, PALETTE.exitGlow);
  ctx.fillStyle = doorGlow;
  ctx.beginPath();
  ctx.moveTo(px - iw / 2, py + ih / 2);
  ctx.lineTo(px - iw / 2, py - ih * 0.08);
  ctx.arc(px, py - ih * 0.08, iw / 2, Math.PI, 0);
  ctx.lineTo(px + iw / 2, py + ih / 2);
  ctx.closePath();
  ctx.fill();

  // Expanding rings on the stones.
  for (let i = 0; i < 2; i++) {
    const phase = (game.clock * 0.55 + i * 0.5) % 1;
    ctx.strokeStyle = `rgba(125,242,226,${0.65 * (1 - phase)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(px, py + geo.cell * 0.34, geo.cell * (0.3 + phase * 0.75), geo.cell * (0.12 + phase * 0.3), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawText(ctx, 'EXIT', px, py - geo.cell * 0.78, {
    font: '700 15px Georgia, serif',
    colour: PALETTE.exitCore,
    align: 'center',
  });
}

function drawBrassKey(ctx, game, px, py, size) {
  const bob = Math.sin(game.clock * 3 + px * 0.05) * 2.5;
  ctx.fillStyle = 'rgba(255,217,122,0.3)';
  ctx.beginPath();
  ctx.arc(px, py + bob, size * 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = Math.max(3, size * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(px - size * 0.34, py + bob, size * 0.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(px - size * 0.08, py + bob);
  ctx.lineTo(px + size * 0.52, py + bob);
  ctx.moveTo(px + size * 0.34, py + bob);
  ctx.lineTo(px + size * 0.34, py + bob + size * 0.3);
  ctx.moveTo(px + size * 0.52, py + bob);
  ctx.lineTo(px + size * 0.52, py + bob + size * 0.38);
  ctx.stroke();
}

function drawOilFlask(ctx, game, px, py, size) {
  const bob = Math.sin(game.clock * 2.6 + py * 0.07) * 2;
  ctx.fillStyle = 'rgba(255,180,94,0.28)';
  ctx.beginPath();
  ctx.arc(px, py + bob, size * 0.8, 0, Math.PI * 2);
  ctx.fill();
  fillRoundRect(ctx, px - size * 0.13, py - size * 0.52 + bob, size * 0.26, size * 0.24, 3, '#7a4a21');
  ctx.fillStyle = '#e08a3c';
  ctx.beginPath();
  ctx.moveTo(px - size * 0.14, py - size * 0.3 + bob);
  ctx.quadraticCurveTo(px - size * 0.42, py + bob, px - size * 0.34, py + size * 0.34 + bob);
  ctx.quadraticCurveTo(px, py + size * 0.52 + bob, px + size * 0.34, py + size * 0.34 + bob);
  ctx.quadraticCurveTo(px + size * 0.42, py + bob, px + size * 0.14, py - size * 0.3 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,236,190,0.85)';
  ctx.beginPath();
  ctx.ellipse(px - size * 0.13, py + size * 0.08 + bob, size * 0.09, size * 0.2, 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawThorns(ctx, px, py, size, seed) {
  ctx.strokeStyle = '#3d2b33';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const spread = (cellNoise(seed, i, 61) - 0.5) * size;
    ctx.beginPath();
    ctx.moveTo(px - size * 0.42, py + size * 0.36);
    ctx.quadraticCurveTo(px + spread, py - size * 0.5, px + size * 0.42, py + size * 0.3);
    ctx.stroke();
  }
  ctx.fillStyle = '#c94f6d';
  for (let i = 0; i < 6; i++) {
    const bx = px + (cellNoise(seed, i, 67) - 0.5) * size * 0.9;
    const by = py + (cellNoise(seed, i, 71) - 0.5) * size * 0.7;
    ctx.beginPath();
    ctx.arc(bx, by, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawChalkMark(ctx, px, py, size) {
  ctx.strokeStyle = 'rgba(255,252,240,0.92)';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  const r = size * 0.26;
  ctx.beginPath();
  ctx.moveTo(px - r, py - r);
  ctx.lineTo(px + r, py + r);
  ctx.moveTo(px + r, py - r);
  ctx.lineTo(px - r, py + r);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,252,240,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, size * 0.42, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPickups(ctx, game, geo) {
  const level = game.level;
  for (const index of level.thorns) {
    const { x, y } = cellXY(level.grid, index);
    const { px, py } = cellCentre(geo, x, y);
    drawThorns(ctx, px, py, geo.cell * 0.8, index);
  }
  for (const index of level.flasks) {
    const { x, y } = cellXY(level.grid, index);
    const { px, py } = cellCentre(geo, x, y);
    drawOilFlask(ctx, game, px, py, geo.cell * 0.62);
  }
  for (const index of level.keys) {
    const { x, y } = cellXY(level.grid, index);
    const { px, py } = cellCentre(geo, x, y);
    drawBrassKey(ctx, game, px, py, geo.cell * 0.66);
  }
  for (const index of level.chalkMarks) {
    const { x, y } = cellXY(level.grid, index);
    const { px, py } = cellCentre(geo, x, y);
    drawChalkMark(ctx, px, py, geo.cell * 0.8);
  }
  // The start stone, so the way in is remembered too.
  const start = cellXY(level.grid, level.start);
  const sc = cellCentre(geo, start.x, start.y);
  ctx.strokeStyle = 'rgba(90,70,40,0.65)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sc.px, sc.py, geo.cell * 0.3, 0, Math.PI * 2);
  ctx.stroke();
  drawText(ctx, 'IN', sc.px, sc.py, {
    font: '700 11px Georgia, serif', colour: 'rgba(90,70,40,0.8)', align: 'center',
  });
}

function drawCompassPulse(ctx, game, geo) {
  if (game.clock >= game.compassUntil) return;
  const exitCell = game.level.grid.cells[game.level.exit];
  const from = cellCentre(geo, game.player.drawX, game.player.drawY);
  const to = cellCentre(geo, exitCell.x, exitCell.y);
  const fade = Math.min(1, (game.compassUntil - game.clock) / 0.7);
  const angle = Math.atan2(to.py - from.py, to.px - from.px);
  const reach = geo.cell * 2.6;

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.strokeStyle = '#ffd97a';
  ctx.lineWidth = 4;
  ctx.setLineDash([2, 11]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(from.px, from.py);
  ctx.lineTo(from.px + Math.cos(angle) * reach, from.py + Math.sin(angle) * reach);
  ctx.stroke();
  ctx.setLineDash([]);
  const tipX = from.px + Math.cos(angle) * (reach + 14);
  const tipY = from.py + Math.sin(angle) * (reach + 14);
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX - Math.cos(angle - 0.45) * 20, tipY - Math.sin(angle - 0.45) * 20);
  ctx.lineTo(tipX - Math.cos(angle + 0.45) * 20, tipY - Math.sin(angle + 0.45) * 20);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.7)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(from.px, from.py, geo.cell * (0.55 + 0.1 * Math.sin(game.clock * 6)), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawCartographer(ctx, game, geo) {
  const { px, py } = cellCentre(geo, game.player.drawX, game.player.drawY);
  const s = geo.cell;
  const moving = Boolean(game.move);
  const bob = moving ? Math.abs(Math.sin(game.clock * 16)) * s * 0.05 : Math.sin(game.clock * 2.2) * 1.2;
  const facingOffset = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[game.player.facing];

  // Lantern light pooling on the stones.
  const oilShare = Math.max(0.15, game.level.oil / 100);
  const lightRadius = s * (2.1 + oilShare * 1.5) * (1 + Math.sin(game.clock * 7) * 0.02);
  const light = ctx.createRadialGradient(px, py, 4, px, py, lightRadius);
  light.addColorStop(0, 'rgba(255,196,96,0.42)');
  light.addColorStop(0.55, 'rgba(255,170,80,0.16)');
  light.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(px, py, lightRadius, 0, Math.PI * 2);
  ctx.fill();

  // Shadow, cloak, head, hat, scarf — a small figure read from above.
  ctx.fillStyle = 'rgba(20,26,40,0.35)';
  ctx.beginPath();
  ctx.ellipse(px, py + s * 0.34, s * 0.3, s * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();

  const bodyY = py - bob;
  ctx.fillStyle = '#2e5f6e';
  ctx.beginPath();
  ctx.moveTo(px - s * 0.3, py + s * 0.36);
  ctx.quadraticCurveTo(px - s * 0.34, bodyY - s * 0.08, px, bodyY - s * 0.2);
  ctx.quadraticCurveTo(px + s * 0.34, bodyY - s * 0.08, px + s * 0.3, py + s * 0.36);
  ctx.quadraticCurveTo(px, py + s * 0.46, px - s * 0.3, py + s * 0.36);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1d4049';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Rolled map tube across the back.
  ctx.strokeStyle = PALETTE.parchment;
  ctx.lineWidth = s * 0.11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px - s * 0.22, bodyY + s * 0.02);
  ctx.lineTo(px + s * 0.2, bodyY + s * 0.24);
  ctx.stroke();

  const headX = px + facingOffset[0] * s * 0.06;
  const headY = bodyY - s * 0.26 + facingOffset[1] * s * 0.04;
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(headX, headY, s * 0.17, 0, Math.PI * 2);
  ctx.fill();
  // Wide cartographer's hat.
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.ellipse(headX, headY - s * 0.05, s * 0.3, s * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#96602e';
  ctx.beginPath();
  ctx.arc(headX, headY - s * 0.1, s * 0.16, Math.PI, 0);
  ctx.fill();
  // Gold scarf.
  ctx.strokeStyle = PALETTE.inkGold;
  ctx.lineWidth = s * 0.09;
  ctx.beginPath();
  ctx.arc(px, bodyY - s * 0.1, s * 0.17, 0.25, Math.PI - 0.25);
  ctx.stroke();

  // The lantern, held out toward the facing side.
  const lx = px + (facingOffset[0] * 0.42 + 0.3) * s;
  const ly = bodyY + s * 0.14 + facingOffset[1] * s * 0.2;
  ctx.strokeStyle = '#5a3d16';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(px + s * 0.2, bodyY + s * 0.06);
  ctx.lineTo(lx, ly - s * 0.14);
  ctx.stroke();
  const flame = 0.75 + 0.25 * Math.sin(game.clock * 11);
  ctx.fillStyle = `rgba(255,205,110,${0.55 * flame})`;
  ctx.beginPath();
  ctx.arc(lx, ly, s * 0.24, 0, Math.PI * 2);
  ctx.fill();
  fillRoundRect(ctx, lx - s * 0.1, ly - s * 0.14, s * 0.2, s * 0.28, 3, '#4a3418');
  ctx.fillStyle = '#ffce6e';
  ctx.beginPath();
  ctx.ellipse(lx, ly, s * 0.055, s * 0.09 * flame, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticlesAndFloaters(ctx, game, geo) {
  for (const p of game.particles) {
    const age = game.clock - p.born;
    const alpha = Math.max(0, 1 - age / p.life);
    const { px, py } = cellCentre(geo, p.cellX, p.cellY);
    ctx.fillStyle = p.colour;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(px + p.vx * age * geo.cell * 0.6, py + p.vy * age * geo.cell * 0.6, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of game.floaters) {
    const age = game.clock - f.born;
    const alpha = Math.max(0, 1 - age / 1.5);
    const { px, py } = cellCentre(geo, f.cellX, f.cellY);
    ctx.globalAlpha = alpha;
    drawText(ctx, f.text, px, py - geo.cell * 0.55 - age * 26, {
      font: '700 17px Georgia, serif', colour: f.colour, align: 'center',
    });
  }
  ctx.globalAlpha = 1;
}

function drawMessage(ctx, game) {
  if (!game.message || game.clock >= game.messageUntil) return;
  const fade = Math.min(1, (game.messageUntil - game.clock) / 0.4);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.font = '600 18px Georgia, serif';
  const width = ctx.measureText(game.message).width + 44;
  const x = MAZE_AREA.x + (MAZE_AREA.width - width) / 2;
  const y = MAZE_AREA.y + MAZE_AREA.height - 46;
  fillRoundRect(ctx, x, y, width, 38, 19, 'rgba(16,24,38,0.88)');
  ctx.strokeStyle = 'rgba(217,164,65,0.65)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  drawText(ctx, game.message, x + width / 2, y + 20, {
    font: '600 18px Georgia, serif', colour: PALETTE.creamText, align: 'center',
  });
  ctx.restore();
}

// Stone floor and hedges never change during a level, so they are painted
// once onto an offscreen layer; each frame only the living parts redraw.
let cachedLevel = null;
let cachedLayer = null;

function staticGardenLayer(game, geo) {
  if (cachedLevel === game.level && cachedLayer) return cachedLayer;
  const layer = document.createElement('canvas');
  layer.width = 1280;
  layer.height = 720;
  const layerCtx = layer.getContext('2d');
  drawStoneFloor(layerCtx, game, geo);
  drawHedges(layerCtx, game, geo);
  cachedLevel = game.level;
  cachedLayer = layer;
  return layer;
}

// The whole garden scene for the current level (or the title preview maze).
export function drawMazeScene(ctx, game) {
  const geo = mazeGeometry(game.level.grid);
  ctx.drawImage(staticGardenLayer(game, geo), 0, 0);
  drawExploredWash(ctx, game, geo);
  drawDuskDim(ctx, game, geo);
  for (const gate of game.level.gates) drawIvyGate(ctx, game, geo, gate);
  drawPickups(ctx, game, geo);
  drawExitGate(ctx, game, geo);
  drawCompassPulse(ctx, game, geo);
  drawCartographer(ctx, game, geo);
  drawParticlesAndFloaters(ctx, game, geo);
  drawMessage(ctx, game);
  return geo;
}
