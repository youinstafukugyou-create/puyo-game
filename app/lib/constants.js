export const COLS = 6;
export const ROWS = 14; // row 0 hidden, rows 1-13 visible
export const VISIBLE_ROWS = 13;
export const CELL = 44;

export const C = Object.freeze({ EMPTY: 0, RED: 1, BLUE: 2, GREEN: 3, YELLOW: 4, OJAMA: 5 });

export const PUYO_STYLE = {
  [C.RED]:    { fill: '#ff4757', hi: '#ff8fa3', dk: '#c0392b' },
  [C.BLUE]:   { fill: '#1e90ff', hi: '#74b9ff', dk: '#0652dd' },
  [C.GREEN]:  { fill: '#26de81', hi: '#a9f5d0', dk: '#20bf6b' },
  [C.YELLOW]: { fill: '#fed330', hi: '#fff18e', dk: '#f7b731' },
  [C.OJAMA]:  { fill: '#9b9baa', hi: '#ccccd9', dk: '#555566' },
};

export const PLAYABLE = [C.RED, C.BLUE, C.GREEN, C.YELLOW];

// Score tables
export const CHAIN_BONUS = [0, 0, 8, 16, 32, 64, 96, 128, 160, 192, 224, 256, 288];
export const COLOR_BONUS = [0, 0, 3, 6, 12, 24];
export const GROUP_BONUS = [0, 0, 0, 0, 0, 2, 3, 4, 5, 6, 7, 10];

export const OJAMA_RATE = 70;
export const MIN_POP    = 4;
export const SPAWN_COL  = 2;

export const PHASE = Object.freeze({
  IDLE:     'idle',
  FALLING:  'falling',
  LOCKING:  'locking',
  MATCHING: 'matching',
  POPPING:  'popping',
  DROPPING: 'dropping',
  GAMEOVER: 'gameover',
});

export const T = { FALL: 750, SOFT: 55, LOCK: 320, POP: 480, DROP: 180, MATCH: 120 };

export const ACT = Object.freeze({
  MOVE_LEFT:  'MOVE_LEFT',
  MOVE_RIGHT: 'MOVE_RIGHT',
  ROTATE_CW:  'ROTATE_CW',
  ROTATE_CCW: 'ROTATE_CCW',
  SOFT_DROP:  'SOFT_DROP',
  HARD_DROP:  'HARD_DROP',
  TICK_FALL:  'TICK_FALL',
  TICK_LOCK:  'TICK_LOCK',
  TICK_MATCH: 'TICK_MATCH',
  TICK_POP:   'TICK_POP',
  TICK_DROP:  'TICK_DROP',
  CPU_PLACE:  'CPU_PLACE',
  START:      'START',
  RESET:      'RESET',
});
