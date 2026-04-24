import { COLS, ROWS } from './constants.js';
import { canPlace, placePiece, applyGravity, findMatches, hardDropPiece } from './puyoLogic.js';

function scoreField(field) {
  let height = 0;
  let holes  = 0;
  for (let c = 0; c < COLS; c++) {
    let colHeight = 0;
    let foundFilled = false;
    for (let r = 0; r < ROWS; r++) {
      if (field[r][c]) { colHeight = ROWS - r; foundFilled = true; }
      else if (foundFilled) holes++;
    }
    height += colHeight;
  }

  const { groups } = findMatches(field);
  const matchBonus = groups.reduce((s, g) => s + g.cells.length * 10, 0);

  return matchBonus - height * 2 - holes * 8;
}

export function cpuChoose(field, piece, difficulty = 'normal') {
  if (difficulty === 'easy') {
    const col = Math.floor(Math.random() * COLS);
    const rot = Math.floor(Math.random() * 4);
    const test = { ...piece, c: col, rot };
    if (canPlace(field, test)) return { col, rot };
    return { col: COLS >> 1, rot: 0 };
  }

  let best = null;
  let bestScore = -Infinity;

  for (let rot = 0; rot < 4; rot++) {
    for (let col = 0; col < COLS; col++) {
      const candidate = { ...piece, c: col, rot };
      if (!canPlace(field, candidate)) continue;
      const dropped = hardDropPiece(field, candidate);
      if (!canPlace(field, dropped)) continue;
      const placed   = placePiece(field, dropped);
      const settled  = applyGravity(placed);
      const score    = scoreField(settled);
      if (score > bestScore) { bestScore = score; best = { col, rot }; }
    }
  }

  return best ?? { col: COLS >> 1, rot: 0 };
}
