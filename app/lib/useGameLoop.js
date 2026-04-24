'use client';
import { useEffect, useRef, useCallback } from 'react';
import { PHASE, ACT, T } from './constants.js';
import { cpuChoose } from './cpu.js';

function makeSideTimer() {
  return { phase: null, start: 0, fallLast: 0, didDispatch: false, cpuTarget: null, cpuThinkAt: 0 };
}

export function useGameLoop(state, dispatch) {
  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);

  const keysRef = useRef(new Set());
  const timers  = useRef({ player: makeSideTimer(), cpu: makeSideTimer() });
  const rafRef  = useRef(null);

  // Keyboard
  useEffect(() => {
    const onDown = e => {
      keysRef.current.add(e.code);
      const s = stateRef.current;
      if (!s.started || s.winner) return;
      switch (e.code) {
        case 'ArrowLeft':  dispatch({ type: ACT.MOVE_LEFT  }); break;
        case 'ArrowRight': dispatch({ type: ACT.MOVE_RIGHT }); break;
        case 'KeyZ': case 'ArrowUp': dispatch({ type: ACT.ROTATE_CW  }); break;
        case 'KeyX':  dispatch({ type: ACT.ROTATE_CCW }); break;
        case 'Space': e.preventDefault(); dispatch({ type: ACT.HARD_DROP }); break;
      }
    };
    const onUp = e => keysRef.current.delete(e.code);
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup',   onUp);
    return () => { window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); };
  }, [dispatch]);

  const tickSide = useCallback((ps, target, now) => {
    const t = timers.current[target];

    // Phase changed → reset timers
    if (ps.phase !== t.phase) {
      t.phase       = ps.phase;
      t.start       = now;
      t.fallLast    = now;
      t.didDispatch = false;
      t.cpuTarget   = null;
    }

    if (ps.dead || ps.phase === PHASE.GAMEOVER || ps.phase === PHASE.IDLE) return;

    const elapsed = now - t.start;

    switch (ps.phase) {
      case PHASE.FALLING: {
        const soft  = target === 'player' && keysRef.current.has('ArrowDown');
        const delay = soft ? T.SOFT : T.FALL;
        if (now - t.fallLast >= delay) {
          dispatch({ type: ACT.TICK_FALL, target });
          t.fallLast = now;
        }
        if (target === 'cpu') {
          // Calculate placement once per FALLING entry
          if (!t.cpuTarget) {
            t.cpuTarget   = cpuChoose(ps.field, ps.piece);
            t.cpuThinkAt  = now + 300 + Math.random() * 400;
          }
          // Dispatch CPU placement exactly once (guard with didDispatch)
          if (!t.didDispatch && now >= t.cpuThinkAt) {
            dispatch({ type: ACT.CPU_PLACE, target: 'cpu', col: t.cpuTarget.col, rot: t.cpuTarget.rot });
            t.didDispatch = true;
          }
        }
        break;
      }
      // One-shot transitions – use didDispatch to fire exactly once per phase entry
      case PHASE.LOCKING:
        if (!t.didDispatch && elapsed >= T.LOCK) {
          dispatch({ type: ACT.TICK_LOCK, target });
          t.didDispatch = true;
        }
        break;
      case PHASE.MATCHING:
        if (!t.didDispatch && elapsed >= T.MATCH) {
          dispatch({ type: ACT.TICK_MATCH, target });
          t.didDispatch = true;
        }
        break;
      case PHASE.POPPING:
        if (!t.didDispatch && elapsed >= T.POP) {
          dispatch({ type: ACT.TICK_POP, target });
          t.didDispatch = true;
        }
        break;
      case PHASE.DROPPING:
        if (!t.didDispatch && elapsed >= T.DROP) {
          dispatch({ type: ACT.TICK_DROP, target });
          t.didDispatch = true;
        }
        break;
    }
  }, [dispatch]);

  const loop = useCallback(() => {
    const s = stateRef.current;
    if (!s.started || s.winner) { rafRef.current = null; return; }
    const now = Date.now();
    tickSide(s.player, 'player', now);
    tickSide(s.cpu,    'cpu',    now);
    rafRef.current = requestAnimationFrame(loop);
  }, [tickSide]);

  useEffect(() => {
    if (state.started && !state.winner) {
      if (!rafRef.current) rafRef.current = requestAnimationFrame(loop);
    } else {
      if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    }
  }, [state.started, state.winner, loop]);

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);
}
