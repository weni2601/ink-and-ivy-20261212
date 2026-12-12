// The top HUD bar and the parchment panel: the map that fills with gold ink
// as the cartographer walks, the objective, a legend, and tool buttons.

import { cellIndex, cellXY } from './maze.js';
import { COMPASS_OIL_COST, LEVELS, formatTime, objectiveText } from './state.js';
import {
  PALETTE, PANEL, TOP_BAR, drawText, fillRoundRect, roundRectPath, starPath,
} from './render-utils.js';

function hudStat(ctx, label, value, x, y) {
  drawText(ctx, label, x, y - 11, {
    font: '700 11px Georgia, serif', colour: PALETTE.mutedText, align: 'center',
  });
  drawText(ctx, value, x, y + 12, {
    font: '700 24px Georgia, serif', colour: PALETTE.creamText, align: 'center',
  });
}

function drawOilGauge(ctx, game, x, y) {
  const width = 170;
  const share = Math.max(0, game.level.oil / 100);
  drawText(ctx, 'LANTERN OIL', x + width / 2, y - 11, {
    font: '700 11px Georgia, serif', colour: PALETTE.mutedText, align: 'center',
  });
  fillRoundRect(ctx, x, y + 2, width, 15, 7, 'rgba(255,255,255,0.14)');
  const colour = share > 0.35 ? '#ffb45e' : share > 0.18 ? '#ff8f5e' : '#ff6b5e';
  if (share > 0) fillRoundRect(ctx, x + 2, y + 4, (width - 4) * share, 11, 5, colour);
  drawText(ctx, `${Math.ceil(game.level.oil)}`, x + width / 2, y + 10, {
    font: '700 12px Georgia, serif', colour: '#2a1c08', align: 'center',
  });
}

function drawKeyIcon(ctx, x, y, lit) {
  ctx.strokeStyle = lit ? PALETTE.brass : 'rgba(185,196,212,0.4)';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x - 9, y, 6.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 3, y);
  ctx.lineTo(x + 14, y);
  ctx.moveTo(x + 8, y);
  ctx.lineTo(x + 8, y + 7);
  ctx.moveTo(x + 14, y);
  ctx.lineTo(x + 14, y + 9);
  ctx.stroke();
}

export function drawTopBar(ctx, game) {
  ctx.fillStyle = 'rgba(13,20,32,0.92)';
  ctx.fillRect(TOP_BAR.x, TOP_BAR.y, TOP_BAR.width, TOP_BAR.height);
  ctx.fillStyle = 'rgba(217,164,65,0.55)';
  ctx.fillRect(0, TOP_BAR.height - 2, TOP_BAR.width, 2);

  drawText(ctx, 'INK & IVY', 26, 24, {
    font: '700 25px Georgia, serif', colour: PALETTE.creamText,
  });
  drawText(ctx, 'The Cartographer\'s Maze', 27, 49, {
    font: 'italic 600 13px Georgia, serif', colour: PALETTE.inkGold,
  });

  const level = game.level;
  const config = LEVELS[game.levelIndex];
  drawText(ctx, `LEVEL ${game.levelIndex + 1} / ${LEVELS.length}`, 330, 22, {
    font: '700 12px Georgia, serif', colour: PALETTE.mutedText, align: 'center',
  });
  drawText(ctx, config.name, 330, 46, {
    font: '700 18px Georgia, serif', colour: PALETTE.creamText, align: 'center',
  });

  const totalTime = game.totals.time + (game.screen === 'playing' || game.screen === 'paused' ? level.time : 0);
  const totalSteps = game.totals.steps +
    (game.screen === 'playing' || game.screen === 'paused' || game.screen === 'failed'
      ? level.steps
      : 0);
  hudStat(ctx, 'TIME', formatTime(totalTime), 520, 33);
  hudStat(ctx, 'STEPS', String(totalSteps), 625, 33);
  drawOilGauge(ctx, game, 700, 33);

  drawKeyIcon(ctx, 925, 30, level.keysHeld > 0);
  drawText(ctx, `x ${level.keysHeld}`, 952, 31, {
    font: '700 19px Georgia, serif', colour: PALETTE.creamText,
  });
  drawText(ctx, 'BRASS KEYS', 940, 54, {
    font: '700 10px Georgia, serif', colour: PALETTE.mutedText, align: 'center',
  });

  // Chalk sticks remaining.
  for (let i = 0; i < Math.min(5, level.chalkLeft); i++) {
    fillRoundRect(ctx, 1030 + i * 13, 20, 8, 22, 3, '#f6f1de');
  }
  drawText(ctx, `x ${level.chalkLeft}`, 1105, 31, {
    font: '700 19px Georgia, serif', colour: PALETTE.creamText,
  });
  drawText(ctx, 'CHALK', 1062, 54, {
    font: '700 10px Georgia, serif', colour: PALETTE.mutedText, align: 'center',
  });

  const inked = Math.round((level.explored.size / level.grid.cells.length) * 100);
  hudStat(ctx, 'MAP INKED', `${inked}%`, 1195, 33);
}

function parchmentPanel(ctx) {
  fillRoundRect(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 14, PALETTE.parchment);
  const shade = ctx.createLinearGradient(PANEL.x, PANEL.y, PANEL.x, PANEL.y + PANEL.height);
  shade.addColorStop(0, 'rgba(255,252,238,0.5)');
  shade.addColorStop(1, 'rgba(190,155,90,0.35)');
  roundRectPath(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 14);
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.strokeStyle = '#a8843f';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  roundRectPath(ctx, PANEL.x + 9, PANEL.y + 9, PANEL.width - 18, PANEL.height - 18, 10);
  ctx.strokeStyle = 'rgba(140,105,50,0.5)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

// The map itself: blank parchment where she has not walked, gold ink where
// she has. Walls are drawn only around inked or glimpsed cells.
function drawInkMap(ctx, game, area) {
  const level = game.level;
  const { grid } = level;
  const cell = Math.min(area.width / grid.width, area.height / grid.height);
  const originX = area.x + (area.width - cell * grid.width) / 2;
  const originY = area.y + (area.height - cell * grid.height) / 2;

  fillRoundRect(ctx, originX - 6, originY - 6, cell * grid.width + 12, cell * grid.height + 12, 8, 'rgba(120,90,45,0.16)');

  for (const c of grid.cells) {
    const index = cellIndex(grid, c.x, c.y);
    const px = originX + c.x * cell;
    const py = originY + c.y * cell;
    if (level.explored.has(index)) {
      ctx.fillStyle = '#e7b95c';
      ctx.fillRect(px, py, cell, cell);
    } else if (level.revealed.has(index)) {
      ctx.fillStyle = 'rgba(231,185,92,0.4)';
      ctx.fillRect(px, py, cell, cell);
    } else {
      ctx.fillStyle = 'rgba(140,110,60,0.13)';
      ctx.fillRect(px + cell * 0.42, py + cell * 0.42, 2.4, 2.4);
    }
  }

  // Ink walls around known cells.
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = Math.max(1.8, cell * 0.16);
  ctx.lineCap = 'round';
  for (const c of grid.cells) {
    const index = cellIndex(grid, c.x, c.y);
    if (!level.explored.has(index) && !level.revealed.has(index)) continue;
    const px = originX + c.x * cell;
    const py = originY + c.y * cell;
    ctx.beginPath();
    if (c.walls.n) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
    if (c.walls.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
    if (c.walls.e) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
    if (c.walls.s) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
    ctx.stroke();
  }

  // Ivy gates she has seen, as green strokes; open ones fade.
  for (const gate of level.gates) {
    if (!level.explored.has(gate.a) && !level.explored.has(gate.b) &&
        !level.revealed.has(gate.a) && !level.revealed.has(gate.b)) continue;
    const a = cellXY(grid, gate.a);
    const b = cellXY(grid, gate.b);
    const mx = originX + ((a.x + b.x) / 2 + 0.5) * cell;
    const my = originY + ((a.y + b.y) / 2 + 0.5) * cell;
    ctx.strokeStyle = gate.open ? 'rgba(76,154,99,0.35)' : '#2c6b45';
    ctx.lineWidth = Math.max(3, cell * 0.3);
    ctx.beginPath();
    if (a.x !== b.x) { ctx.moveTo(mx, my - cell / 2); ctx.lineTo(mx, my + cell / 2); }
    else { ctx.moveTo(mx - cell / 2, my); ctx.lineTo(mx + cell / 2, my); }
    ctx.stroke();
  }

  // Brass keys glimpsed, chalk marks, thorn beds she has felt.
  for (const index of level.keys) {
    if (!level.revealed.has(index) && !level.explored.has(index)) continue;
    const { x, y } = cellXY(grid, index);
    ctx.fillStyle = '#b9821e';
    ctx.beginPath();
    ctx.arc(originX + (x + 0.5) * cell, originY + (y + 0.5) * cell, Math.max(3, cell * 0.2), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#7a5a20';
  ctx.lineWidth = 2;
  for (const index of level.chalkMarks) {
    const { x, y } = cellXY(grid, index);
    const px = originX + (x + 0.5) * cell;
    const py = originY + (y + 0.5) * cell;
    const r = cell * 0.24;
    ctx.beginPath();
    ctx.moveTo(px - r, py - r); ctx.lineTo(px + r, py + r);
    ctx.moveTo(px + r, py - r); ctx.lineTo(px - r, py + r);
    ctx.stroke();
  }

  // The light gate: a cyan star once glimpsed, otherwise a beacon arrow on
  // the map's edge pointing the way, so the goal is never a secret.
  const exit = cellXY(grid, level.exit);
  const exitKnown = level.revealed.has(level.exit) || level.explored.has(level.exit);
  if (exitKnown) {
    const px = originX + (exit.x + 0.5) * cell;
    const py = originY + (exit.y + 0.5) * cell;
    starPath(ctx, px, py, cell * 0.42, cell * 0.18);
    ctx.fillStyle = '#0e8f80';
    ctx.fill();
    ctx.strokeStyle = '#eafffb';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else {
    const playerPx = originX + (game.player.drawX + 0.5) * cell;
    const playerPy = originY + (game.player.drawY + 0.5) * cell;
    const exitPx = originX + (exit.x + 0.5) * cell;
    const exitPy = originY + (exit.y + 0.5) * cell;
    const angle = Math.atan2(exitPy - playerPy, exitPx - playerPx);
    const edgeX = Math.max(originX + 12, Math.min(originX + cell * grid.width - 12,
      playerPx + Math.cos(angle) * cell * grid.width));
    const edgeY = Math.max(originY + 12, Math.min(originY + cell * grid.height - 12,
      playerPy + Math.sin(angle) * cell * grid.height));
    const pulse = 0.6 + 0.4 * Math.sin(game.clock * 3);
    ctx.save();
    ctx.translate(edgeX, edgeY);
    ctx.rotate(angle);
    ctx.fillStyle = `rgba(14,143,128,${pulse})`;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-7, -7);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // The cartographer herself: a gold dot with a dark ring.
  const px = originX + (game.player.drawX + 0.5) * cell;
  const py = originY + (game.player.drawY + 0.5) * cell;
  ctx.fillStyle = '#fff7e0';
  ctx.beginPath();
  ctx.arc(px, py, Math.max(4.5, cell * 0.3), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a2f2f';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.fillStyle = '#8a2f2f';
  ctx.beginPath();
  ctx.arc(px, py, Math.max(2, cell * 0.13), 0, Math.PI * 2);
  ctx.fill();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, options) {
  const words = text.split(' ');
  let line = '';
  let cursorY = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    ctx.font = options.font;
    if (ctx.measureText(trial).width > maxWidth && line) {
      drawText(ctx, line, x, cursorY, options);
      line = word;
      cursorY += lineHeight;
    } else {
      line = trial;
    }
  }
  if (line) drawText(ctx, line, x, cursorY, options);
  return cursorY + lineHeight;
}

function legendRow(ctx, x, y, drawIcon, label) {
  drawIcon(x + 11, y);
  drawText(ctx, label, x + 30, y + 1, {
    font: '600 14.5px Georgia, serif', colour: '#4a3418',
  });
}

function toolButton(ctx, game, id, x, y, width, label, hint, enabled) {
  fillRoundRect(ctx, x, y, width, 44, 10, enabled ? '#2c6b45' : 'rgba(90,70,40,0.35)');
  ctx.strokeStyle = enabled ? '#1d4630' : 'rgba(90,70,40,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawText(ctx, label, x + width / 2, y + 15, {
    font: '700 16px Georgia, serif', colour: '#fff7e0', align: 'center',
  });
  drawText(ctx, hint, x + width / 2, y + 33, {
    font: '600 11.5px Georgia, serif', colour: 'rgba(255,247,224,0.85)', align: 'center',
  });
  game.buttons.push({ id, x, y, width, height: 44 });
}

export function drawPanel(ctx, game) {
  parchmentPanel(ctx);
  const cx = PANEL.x + PANEL.width / 2;
  drawText(ctx, 'CARTOGRAPHER\'S MAP', cx, PANEL.y + 34, {
    font: '700 19px Georgia, serif', colour: '#4a3418', align: 'center',
  });
  const inked = Math.round((game.level.explored.size / game.level.grid.cells.length) * 100);
  drawText(ctx, `inked ${inked}% — gold where you have walked`, cx, PANEL.y + 58, {
    font: 'italic 600 13px Georgia, serif', colour: '#7a5a20', align: 'center',
  });

  drawInkMap(ctx, game, { x: PANEL.x + 24, y: PANEL.y + 74, width: PANEL.width - 48, height: 238 });

  let y = PANEL.y + 340;
  drawText(ctx, 'OBJECTIVE', PANEL.x + 26, y, {
    font: '700 12px Georgia, serif', colour: '#7a5a20',
  });
  y = wrapText(ctx, objectiveText(game), PANEL.x + 26, y + 22, PANEL.width - 52, 21, {
    font: '700 17px Georgia, serif', colour: '#3c2a10',
  });

  y += 6;
  legendRow(ctx, PANEL.x + 26, y, (x, yy) => drawKeyIcon(ctx, x, yy, true),
    'Brass key opens an ivy gate');
  legendRow(ctx, PANEL.x + 26, y + 26, (x, yy) => {
    ctx.strokeStyle = '#2c6b45';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, yy - 9); ctx.lineTo(x, yy + 9); ctx.stroke();
  }, 'Ivy gate — locked without a key');
  legendRow(ctx, PANEL.x + 26, y + 52, (x, yy) => {
    ctx.fillStyle = '#c94f6d';
    ctx.beginPath(); ctx.arc(x - 4, yy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 5, yy + 3, 3.4, 0, Math.PI * 2); ctx.fill();
  }, 'Thorn dead end — costs lantern oil');
  legendRow(ctx, PANEL.x + 26, y + 78, (x, yy) => {
    ctx.fillStyle = '#e08a3c';
    ctx.beginPath(); ctx.arc(x, yy + 2, 7, 0, Math.PI * 2); ctx.fill();
    fillRoundRect(ctx, x - 3, yy - 10, 6, 6, 2, '#7a4a21');
  }, 'Oil flask — refills the lantern');

  const buttonY = PANEL.y + PANEL.height - 66;
  const compassReady = game.clock >= game.compassReadyAt;
  toolButton(ctx, game, 'compass', PANEL.x + 22, buttonY, 156,
    'Compass pulse', `SPACE · -${COMPASS_OIL_COST} oil`, compassReady);
  toolButton(ctx, game, 'chalk', PANEL.x + PANEL.width - 178, buttonY, 156,
    'Chalk mark', 'C or click a junction', game.level.chalkLeft > 0);

  drawText(ctx, 'WASD / arrows to walk · P pause', cx, buttonY - 18, {
    font: '600 13px Georgia, serif', colour: '#7a5a20', align: 'center',
  });
}
