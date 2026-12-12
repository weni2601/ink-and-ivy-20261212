// Shared layout and small drawing helpers for the dusk-garden scene.
// The game is drawn on a fixed 1280x720 stage and scaled to the window.

export const VIEW = { width: 1280, height: 720 };
export const TOP_BAR = { x: 0, y: 0, width: 1280, height: 66 };
export const MAZE_AREA = { x: 22, y: 82, width: 852, height: 616 };
export const PANEL = { x: 892, y: 82, width: 366, height: 616 };

export const PALETTE = {
  duskDeep: '#16202e',
  duskMid: '#22344a',
  duskGlow: '#3d4a63',
  hedgeDark: '#1d4630',
  hedgeMid: '#2c6b45',
  hedgeLight: '#4c9a63',
  hedgeSpeckle: '#79c98c',
  stoneCream: '#e9dcbc',
  stoneShade: '#d8c69c',
  stoneLine: '#b8a276',
  inkGold: '#d9a441',
  inkDark: '#4a3418',
  parchment: '#f2e3bd',
  parchmentShade: '#e2cd97',
  exitGlow: '#7df2e2',
  exitCore: '#eafffb',
  brass: '#e8b64c',
  creamText: '#f6ecd2',
  mutedText: '#b9c4d4',
  danger: '#ff9a7a',
};

export function roundRectPath(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.arcTo(x + width, y, x + width, y + r, r);
  ctx.lineTo(x + width, y + height - r);
  ctx.arcTo(x + width, y + height, x + width - r, y + height, r);
  ctx.lineTo(x + r, y + height);
  ctx.arcTo(x, y + height, x, y + height - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

export function fillRoundRect(ctx, x, y, width, height, radius, colour) {
  roundRectPath(ctx, x, y, width, height, radius);
  ctx.fillStyle = colour;
  ctx.fill();
}

export function drawText(ctx, text, x, y, options = {}) {
  ctx.font = options.font ?? '600 16px Georgia, "Times New Roman", serif';
  ctx.fillStyle = options.colour ?? PALETTE.creamText;
  ctx.textAlign = options.align ?? 'left';
  ctx.textBaseline = options.baseline ?? 'middle';
  ctx.fillText(text, x, y);
}

export function starPath(ctx, cx, cy, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(angle) * radius;
    const py = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

// Geometry of the hedge maze on stage: cell size and the pixel origin of
// cell (0,0), centred inside the maze area.
export function mazeGeometry(grid) {
  const pad = 14;
  const cell = Math.floor(
    Math.min((MAZE_AREA.width - pad * 2) / grid.width, (MAZE_AREA.height - pad * 2) / grid.height),
  );
  const width = cell * grid.width;
  const height = cell * grid.height;
  return {
    cell,
    originX: MAZE_AREA.x + (MAZE_AREA.width - width) / 2,
    originY: MAZE_AREA.y + (MAZE_AREA.height - height) / 2,
    width,
    height,
  };
}

export function cellCentre(geo, x, y) {
  return {
    px: geo.originX + (x + 0.5) * geo.cell,
    py: geo.originY + (y + 0.5) * geo.cell,
  };
}
