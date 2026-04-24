import { COLS, ROWS, C, PLAYABLE, MIN_POP, SPAWN_COL,
         CHAIN_BONUS, COLOR_BONUS, GROUP_BONUS, OJAMA_RATE } from './constants.js';

export const createField = () =>
  Array.from({ length: ROWS }, () => new Array(COLS).fill(C.EMPTY));

export const cloneField = f => f.map(r => [...r]);

// rotation: 0=above, 1=right, 2=below, 3=left  (child relative to pivot)
const OFFSETS = [[-1,0],[0,1],[1,0],[0,-1]];
export const childOffset = rot => OFFSETS[rot & 3];

export function pieceCells(piece) {
  const [dr, dc] = childOffset(piece.rot);
  return [
    { r: piece.r,      c: piece.c,      color: piece.colors[0] },
    { r: piece.r + dr, c: piece.c + dc, color: piece.colors[1] },
  ];
}

function inBounds(r, c) {
  return c >= 0 && c < COLS && r < ROWS;
}

export function canMove(field, piece, dr, dc) {
  for (const cell of pieceCells(piece)) {
    const nr = cell.r + dr, nc = cell.c + dc;
    if (!inBounds(nr, nc)) return false;
    if (nr >= 0 && field[nr][nc] !== C.EMPTY) return false;
  }
  return true;
}

export function canPlace(field, piece) {
  for (const cell of pieceCells(piece)) {
    if (!inBounds(cell.r, cell.c)) return false;
    if (cell.r >= 0 && field[cell.r][cell.c] !== C.EMPTY) return false;
  }
  return true;
}

export function tryRotate(field, piece, dir) {
  const rotated = { ...piece, rot: ((piece.rot + dir) + 4) & 3 };
  if (canPlace(field, rotated)) return rotated;
  // wall kick
  for (const dc of [-1, 1]) {
    const kicked = { ...rotated, c: rotated.c + dc };
    if (canPlace(field, kicked)) return kicked;
  }
  return null;
}

export function placePiece(field, piece) {
  const next = cloneField(field);
  for (const { r, c, color } of pieceCells(piece)) {
    if (r >= 0 && r < ROWS) next[r][c] = color;
  }
  return next;
}

export function applyGravity(field) {
  const next = cloneField(field);
  for (let c = 0; c < COLS; c++) {
    let w = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (next[r][c] !== C.EMPTY) {
        next[w][c] = next[r][c];
        if (w !== r) next[r][c] = C.EMPTY;
        w--;
      }
    }
  }
  return next;
}

function bfsGroup(field, startR, startC, visited) {
  const color = field[startR][startC];
  const key = (r, c) => r * COLS + c;
  const q = [[startR, startC]];
  const group = [];
  visited.add(key(startR, startC));
  while (q.length) {
    const [r, c] = q.shift();
    group.push([r, c]);
    for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      const nr = r+dr, nc = c+dc;
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
      if (visited.has(key(nr, nc))) continue;
      if (field[nr][nc] === color) {
        visited.add(key(nr, nc));
        q.push([nr, nc]);
      }
    }
  }
  return group;
}

export function findMatches(field) {
  const visited = new Set();
  const groups = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const col = field[r][c];
      if (col === C.EMPTY || col === C.OJAMA) continue;
      const k = r * COLS + c;
      if (visited.has(k)) continue;
      const group = bfsGroup(field, r, c, visited);
      if (group.length >= MIN_POP) groups.push({ color: col, cells: group });
    }
  }
  if (!groups.length) return { groups: [], ojama: [] };

  const matchSet = new Set(groups.flatMap(g => g.cells.map(([r,c]) => r*COLS+c)));
  const ojamaSet = new Set();
  for (const g of groups) {
    for (const [r, c] of g.cells) {
      for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
        const nr=r+dr, nc=c+dc;
        if (nr>=0&&nr<ROWS&&nc>=0&&nc<COLS&&field[nr][nc]===C.OJAMA)
          ojamaSet.add(nr*COLS+nc);
      }
    }
  }
  return { groups, ojama: [...ojamaSet].map(k => [Math.floor(k/COLS), k%COLS]) };
}

export function applyClears(field, groups, ojamaCells) {
  const next = cloneField(field);
  groups.forEach(g => g.cells.forEach(([r,c]) => { next[r][c] = C.EMPTY; }));
  ojamaCells.forEach(([r,c]) => { next[r][c] = C.EMPTY; });
  return next;
}

export function calcScore(groups, ojamaCount, chain) {
  const total = groups.reduce((s, g) => s + g.cells.length, 0) + ojamaCount;
  const cb = CHAIN_BONUS[Math.min(chain, CHAIN_BONUS.length-1)];
  const colB = COLOR_BONUS[Math.min(new Set(groups.map(g=>g.color)).size, COLOR_BONUS.length-1)];
  const grpB = groups.reduce((s,g) => s + GROUP_BONUS[Math.min(g.cells.length,GROUP_BONUS.length-1)], 0);
  return 10 * total * Math.max(1, cb + colB + grpB);
}

export function calcOjamaSent(groups, ojamaCount, chain) {
  return Math.floor(calcScore(groups, ojamaCount, chain) / OJAMA_RATE);
}

export function addOjama(field, count) {
  const next = cloneField(field);
  let rem = count;
  // Fill from visible top (row 1), left-to-right; gravity settles them after
  for (let r = 1; r < ROWS && rem > 0; r++)
    for (let c = 0; c < COLS && rem > 0; c++)
      if (next[r][c] === C.EMPTY) { next[r][c] = C.OJAMA; rem--; }
  return applyGravity(next);
}

export const randColor = () => PLAYABLE[Math.floor(Math.random() * PLAYABLE.length)];
export const randPair  = () => [randColor(), randColor()];

export function spawnPiece(colors) {
  return { r: 1, c: SPAWN_COL, rot: 0, colors };
}

export function isGameOver(field) {
  return field[1][2] !== C.EMPTY || field[1][3] !== C.EMPTY;
}

// Hard drop: find lowest row piece can reach
export function hardDropPiece(field, piece) {
  let p = piece;
  while (canMove(field, p, 1, 0)) p = { ...p, r: p.r + 1 };
  return p;
}
