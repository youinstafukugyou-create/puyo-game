import { PHASE, ACT } from './constants.js';
import {
  createField, spawnPiece, randPair, canMove, tryRotate,
  placePiece, hardDropPiece, findMatches, applyClears, applyGravity,
  calcScore, calcOjamaSent, addOjama, isGameOver,
} from './puyoLogic.js';

function makePlayer() {
  const q = [randPair(), randPair(), randPair()];
  return {
    field:         createField(),
    piece:         spawnPiece(q[0]),
    nextQueue:     [q[1], q[2]],
    score:         0,
    chain:         0,
    ojamaOut:      0,  // pending ojama to send to opponent
    ojamaIn:       0,  // pending ojama to receive
    phase:         PHASE.FALLING,
    popCells:      [], // [[r,c], ...] currently popping
    popStartTime:  0,
    dead:          false,
    chainNotif:    null, // { count, at }
  };
}

export function initState() {
  return {
    player: makePlayer(),
    cpu:    makePlayer(),
    started: false,
    winner:  null,
  };
}

// ── helpers ──────────────────────────────────────────────────────────────────

function advanceQueue(ps) {
  const newPair = randPair();
  return {
    piece:     spawnPiece(ps.nextQueue[0]),
    nextQueue: [ps.nextQueue[1], newPair],
  };
}

function popMatchResult(ps) {
  const { groups, ojama } = findMatches(ps.field);
  if (!groups.length) return null;
  const popCells = [...groups.flatMap(g => g.cells), ...ojama];
  return { groups, ojama, popCells };
}

// ── per-player reducer ────────────────────────────────────────────────────────

function reducePL(ps, action) {
  const { type } = action;

  if (ps.dead || ps.phase === PHASE.GAMEOVER) return ps;

  if (type === ACT.MOVE_LEFT) {
    if (ps.phase !== PHASE.FALLING) return ps;
    if (!canMove(ps.field, ps.piece, 0, -1)) return ps;
    return { ...ps, piece: { ...ps.piece, c: ps.piece.c - 1 } };
  }

  if (type === ACT.MOVE_RIGHT) {
    if (ps.phase !== PHASE.FALLING) return ps;
    if (!canMove(ps.field, ps.piece, 0, 1)) return ps;
    return { ...ps, piece: { ...ps.piece, c: ps.piece.c + 1 } };
  }

  if (type === ACT.ROTATE_CW) {
    if (ps.phase !== PHASE.FALLING) return ps;
    const np = tryRotate(ps.field, ps.piece, 1);
    return np ? { ...ps, piece: np } : ps;
  }

  if (type === ACT.ROTATE_CCW) {
    if (ps.phase !== PHASE.FALLING) return ps;
    const np = tryRotate(ps.field, ps.piece, -1);
    return np ? { ...ps, piece: np } : ps;
  }

  if (type === ACT.SOFT_DROP || type === ACT.TICK_FALL) {
    if (ps.phase !== PHASE.FALLING) return ps;
    if (canMove(ps.field, ps.piece, 1, 0))
      return { ...ps, piece: { ...ps.piece, r: ps.piece.r + 1 } };
    return { ...ps, phase: PHASE.LOCKING };
  }

  if (type === ACT.HARD_DROP) {
    if (ps.phase !== PHASE.FALLING) return ps;
    const dropped = hardDropPiece(ps.field, ps.piece);
    return { ...ps, piece: dropped, phase: PHASE.LOCKING };
  }

  // CPU teleport: set piece to chosen col/rot and hard-drop
  if (type === ACT.CPU_PLACE) {
    if (ps.phase !== PHASE.FALLING) return ps;
    const { col, rot } = action;
    let p = { ...ps.piece, c: col, rot };
    p = hardDropPiece(ps.field, p);
    return { ...ps, piece: p, phase: PHASE.LOCKING };
  }

  if (type === ACT.TICK_LOCK) {
    if (ps.phase !== PHASE.LOCKING) return ps;
    // If piece can still fall, return to falling
    if (canMove(ps.field, ps.piece, 1, 0))
      return { ...ps, phase: PHASE.FALLING };
    const newField = applyGravity(placePiece(ps.field, ps.piece));
    if (isGameOver(newField)) return { ...ps, field: newField, phase: PHASE.GAMEOVER, dead: true };
    return { ...ps, field: newField, phase: PHASE.MATCHING, chain: 0 };
  }

  if (type === ACT.TICK_MATCH) {
    if (ps.phase !== PHASE.MATCHING) return ps;

    // Apply received ojama before matching
    let field = ps.field;
    let ojamaIn = ps.ojamaIn;
    if (ojamaIn > 0) { field = addOjama(field, ojamaIn); ojamaIn = 0; }

    const res = popMatchResult({ ...ps, field });
    if (!res) {
      // No matches – spawn next piece
      const { piece, nextQueue } = advanceQueue(ps);
      return { ...ps, field, ojamaIn, piece, nextQueue, chain: 0, phase: PHASE.FALLING, popCells: [] };
    }

    return {
      ...ps, field, ojamaIn,
      phase:        PHASE.POPPING,
      popCells:     res.popCells,
      popStartTime: Date.now(),
      _pendingGroups: res.groups,
      _pendingOjama:  res.ojama,
    };
  }

  if (type === ACT.TICK_POP) {
    if (ps.phase !== PHASE.POPPING) return ps;
    const groups  = ps._pendingGroups || [];
    const ojCells = ps._pendingOjama  || [];
    const chain   = ps.chain + 1;
    const ojamaOut = calcOjamaSent(groups, ojCells.length, chain);
    const score    = calcScore(groups, ojCells.length, chain);
    const newField = applyGravity(applyClears(ps.field, groups, ojCells));

    return {
      ...ps,
      field:    newField,
      score:    ps.score + score,
      chain,
      ojamaOut: ps.ojamaOut + ojamaOut,
      phase:    PHASE.DROPPING,
      popCells: [],
      _pendingGroups: undefined,
      _pendingOjama:  undefined,
      chainNotif: chain >= 2 ? { count: chain, at: Date.now() } : ps.chainNotif,
    };
  }

  if (type === ACT.TICK_DROP) {
    if (ps.phase !== PHASE.DROPPING) return ps;
    return { ...ps, phase: PHASE.MATCHING };
  }

  return ps;
}

// ── root reducer ──────────────────────────────────────────────────────────────

export function reducer(state, action) {
  if (action.type === ACT.RESET) return initState();
  if (action.type === ACT.START) return { ...initState(), started: true };

  const target = action.target ?? 'player';

  let newPlayer = state.player;
  let newCpu    = state.cpu;

  if (target === 'player') newPlayer = reducePL(state.player, action);
  if (target === 'cpu')    newCpu    = reducePL(state.cpu,    action);

  // Transfer ojama after TICK_POP
  if (action.type === ACT.TICK_POP) {
    if (target === 'player' && newPlayer.ojamaOut > 0) {
      // Cancel with cpu's outgoing first
      const cancel = Math.min(newPlayer.ojamaOut, newCpu.ojamaOut);
      newPlayer = { ...newPlayer, ojamaOut: newPlayer.ojamaOut - cancel };
      newCpu    = { ...newCpu,    ojamaOut: newCpu.ojamaOut    - cancel };
      if (newPlayer.ojamaOut > 0) {
        newCpu    = { ...newCpu, ojamaIn: newCpu.ojamaIn + newPlayer.ojamaOut };
        newPlayer = { ...newPlayer, ojamaOut: 0 };
      }
    }
    if (target === 'cpu' && newCpu.ojamaOut > 0) {
      const cancel = Math.min(newCpu.ojamaOut, newPlayer.ojamaOut);
      newCpu    = { ...newCpu,    ojamaOut: newCpu.ojamaOut    - cancel };
      newPlayer = { ...newPlayer, ojamaOut: newPlayer.ojamaOut - cancel };
      if (newCpu.ojamaOut > 0) {
        newPlayer = { ...newPlayer, ojamaIn: newPlayer.ojamaIn + newCpu.ojamaOut };
        newCpu    = { ...newCpu, ojamaOut: 0 };
      }
    }
  }

  let winner = state.winner;
  if (!winner) {
    if (newPlayer.dead && newCpu.dead) winner = 'draw';
    else if (newPlayer.dead) winner = 'cpu';
    else if (newCpu.dead)    winner = 'player';
  }

  return { ...state, player: newPlayer, cpu: newCpu, winner };
}
