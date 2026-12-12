// Title, level-complete, finish, out-of-oil and pause cards, drawn over the
// garden so the maze is never hidden from view.

import { LEVELS, formatTime } from './state.js';
import { PALETTE, drawText, fillRoundRect, starPath } from './render-utils.js';

function dimStage(ctx, alpha) {
  ctx.fillStyle = `rgba(10,16,28,${alpha})`;
  ctx.fillRect(0, 0, 1280, 720);
}

function card(ctx, width, height) {
  const x = (1280 - width) / 2;
  const y = (720 - height) / 2;
  fillRoundRect(ctx, x, y, width, height, 20, 'rgba(20,30,46,0.96)');
  ctx.strokeStyle = 'rgba(217,164,65,0.8)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  fillRoundRect(ctx, x + 10, y + 10, width - 20, height - 20, 14, 'rgba(255,247,224,0.04)');
  return { x, y, width, height, cx: x + width / 2 };
}

function bigButton(ctx, game, id, cx, y, label) {
  const width = 300;
  const x = cx - width / 2;
  const pulse = 0.5 + 0.5 * Math.sin(game.clock * 3);
  fillRoundRect(ctx, x, y, width, 56, 14, '#2c6b45');
  ctx.strokeStyle = `rgba(255,217,122,${0.45 + pulse * 0.5})`;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  drawText(ctx, label, cx, y + 29, {
    font: '700 22px Georgia, serif', colour: '#fff7e0', align: 'center',
  });
  game.buttons.push({ id, x, y, width, height: 56 });
}

function drawStars(ctx, cx, y, earned, size = 30) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * (size * 2.3);
    starPath(ctx, x, y, size, size * 0.45);
    ctx.fillStyle = i < earned ? '#ffd97a' : 'rgba(185,196,212,0.25)';
    ctx.fill();
    ctx.strokeStyle = i < earned ? '#b9821e' : 'rgba(185,196,212,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function statLine(ctx, cx, y, label, value) {
  drawText(ctx, label, cx - 16, y, {
    font: '600 17px Georgia, serif', colour: PALETTE.mutedText, align: 'right',
  });
  drawText(ctx, value, cx + 16, y, {
    font: '700 20px Georgia, serif', colour: PALETTE.creamText,
  });
}

export function drawTitleScreen(ctx, game) {
  dimStage(ctx, 0.42);
  const box = card(ctx, 680, 524);
  drawText(ctx, 'INK & IVY', box.cx, box.y + 78, {
    font: '700 72px Georgia, serif', colour: PALETTE.creamText, align: 'center',
  });
  drawText(ctx, '— The Cartographer\'s Maze —', box.cx, box.y + 128, {
    font: 'italic 600 24px Georgia, serif', colour: PALETTE.inkGold, align: 'center',
  });
  drawText(ctx, 'Chart three hedge mazes by lantern light. Gold ink fills your map', box.cx, box.y + 172, {
    font: '600 17px Georgia, serif', colour: PALETTE.mutedText, align: 'center',
  });
  drawText(ctx, 'where you walk — find brass keys, open ivy gates, reach the light.', box.cx, box.y + 196, {
    font: '600 17px Georgia, serif', colour: PALETTE.mutedText, align: 'center',
  });

  const rows = [
    ['Walk', 'WASD or arrow keys'],
    ['Compass pulse', 'SPACE — glows toward the exit, costs oil'],
    ['Chalk mark', 'C, or click a junction — mark where you have been'],
    ['Mind the lantern', 'Oil drains as you walk; thorns cost extra'],
  ];
  rows.forEach(([label, value], i) => {
    const y = box.y + 248 + i * 40;
    drawText(ctx, label, box.cx - 250, y, {
      font: '700 17px Georgia, serif', colour: PALETTE.inkGold,
    });
    drawText(ctx, value, box.cx - 40, y, {
      font: '600 16px Georgia, serif', colour: PALETTE.creamText,
    });
  });

  bigButton(ctx, game, 'start', box.cx, box.y + 416, 'Begin the survey');
  drawText(ctx, 'or press Enter · 3 mazes · timed and counted', box.cx, box.y + 496, {
    font: '600 14px Georgia, serif', colour: PALETTE.mutedText, align: 'center',
  });
}

export function drawLevelCompleteScreen(ctx, game) {
  dimStage(ctx, 0.38);
  const box = card(ctx, 560, 470);
  const result = game.levelResult;
  drawText(ctx, 'The light gate opens!', box.cx, box.y + 64, {
    font: '700 38px Georgia, serif', colour: PALETTE.creamText, align: 'center',
  });
  drawText(ctx, `${LEVELS[game.levelIndex].name} — charted`, box.cx, box.y + 102, {
    font: 'italic 600 18px Georgia, serif', colour: PALETTE.inkGold, align: 'center',
  });
  drawStars(ctx, box.cx, box.y + 156, result.stars);
  statLine(ctx, box.cx, box.y + 216, 'Time', `${formatTime(result.time)}${result.underPar ? '  (under par)' : ''}`);
  statLine(ctx, box.cx, box.y + 252, 'Steps', String(result.steps));
  statLine(ctx, box.cx, box.y + 288, 'Oil remaining', `${result.oil}${result.oilKept ? '  (lantern kept bright)' : ''}`);
  bigButton(ctx, game, 'next', box.cx, box.y + 336, `On to ${LEVELS[game.levelIndex + 1].name}`);
  drawText(ctx, 'or press Enter', box.cx, box.y + 424, {
    font: '600 14px Georgia, serif', colour: PALETTE.mutedText, align: 'center',
  });
}

export function drawFinishedScreen(ctx, game) {
  dimStage(ctx, 0.38);
  const box = card(ctx, 620, 520);
  drawText(ctx, 'The garden is charted!', box.cx, box.y + 66, {
    font: '700 42px Georgia, serif', colour: PALETTE.creamText, align: 'center',
  });
  drawText(ctx, 'Every hedge inked, every gate opened. The map is yours.', box.cx, box.y + 106, {
    font: 'italic 600 17px Georgia, serif', colour: PALETTE.inkGold, align: 'center',
  });
  drawStars(ctx, box.cx, box.y + 164, Math.round(game.totals.stars / LEVELS.length), 34);
  drawText(ctx, `${game.totals.stars} of ${LEVELS.length * 3} stars across the three mazes`, box.cx, box.y + 214, {
    font: '600 15px Georgia, serif', colour: PALETTE.mutedText, align: 'center',
  });
  statLine(ctx, box.cx, box.y + 262, 'Total time', formatTime(game.totals.time));
  statLine(ctx, box.cx, box.y + 300, 'Total steps', String(game.totals.steps));
  statLine(ctx, box.cx, box.y + 338, 'Final oil', `${game.levelResult.oil} remaining`);
  bigButton(ctx, game, 'again', box.cx, box.y + 386, 'Survey a new garden');
  drawText(ctx, 'or press Enter — a fresh maze grows each run', box.cx, box.y + 478, {
    font: '600 14px Georgia, serif', colour: PALETTE.mutedText, align: 'center',
  });
}

export function drawFailedScreen(ctx, game) {
  dimStage(ctx, 0.5);
  const box = card(ctx, 560, 420);
  drawText(ctx, 'The lantern goes out…', box.cx, box.y + 72, {
    font: '700 38px Georgia, serif', colour: PALETTE.creamText, align: 'center',
  });
  drawText(ctx, 'Darkness, hedges, and a map half-inked. The garden keeps', box.cx, box.y + 118, {
    font: '600 16px Georgia, serif', colour: PALETTE.mutedText, align: 'center',
  });
  drawText(ctx, 'its secrets a little longer — but your chalk marks remember.', box.cx, box.y + 142, {
    font: '600 16px Georgia, serif', colour: PALETTE.mutedText, align: 'center',
  });
  statLine(ctx, box.cx, box.y + 196, 'Time in the maze', formatTime(game.level.time));
  statLine(ctx, box.cx, box.y + 232, 'Steps taken', String(game.level.steps));
  bigButton(ctx, game, 'retry', box.cx, box.y + 282, 'Relight and retry');
  drawText(ctx, 'or press Enter', box.cx, box.y + 372, {
    font: '600 14px Georgia, serif', colour: PALETTE.mutedText, align: 'center',
  });
}

export function drawPausedScreen(ctx, game) {
  dimStage(ctx, 0.45);
  const box = card(ctx, 440, 280);
  drawText(ctx, 'Paused', box.cx, box.y + 76, {
    font: '700 40px Georgia, serif', colour: PALETTE.creamText, align: 'center',
  });
  drawText(ctx, 'The lantern waits with you.', box.cx, box.y + 118, {
    font: 'italic 600 16px Georgia, serif', colour: PALETTE.inkGold, align: 'center',
  });
  bigButton(ctx, game, 'resume', box.cx, box.y + 160, 'Keep walking');
}

export function drawScreenOverlay(ctx, game) {
  if (game.screen === 'title') drawTitleScreen(ctx, game);
  else if (game.screen === 'levelComplete') drawLevelCompleteScreen(ctx, game);
  else if (game.screen === 'finished') drawFinishedScreen(ctx, game);
  else if (game.screen === 'failed') drawFailedScreen(ctx, game);
  else if (game.screen === 'paused') drawPausedScreen(ctx, game);
}
