'use client';
import { useReducer } from 'react';
import { ACT } from '../lib/constants.js';
import { reducer, initState } from '../lib/gameState.js';
import { useGameLoop } from '../lib/useGameLoop.js';
import GameCanvas from './GameCanvas.js';
import NextPieceCanvas from './NextPieceCanvas.js';

const btn = {
  padding: '12px 32px',
  fontSize: 18,
  fontWeight: 800,
  borderRadius: 50,
  border: 'none',
  cursor: 'pointer',
  letterSpacing: 1,
  background: 'linear-gradient(135deg,#a855f7,#ec4899)',
  color: '#fff',
  boxShadow: '0 4px 20px rgba(168,85,247,0.5)',
  transition: 'transform 0.1s, box-shadow 0.1s',
};

function ScorePanel({ ps, side }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', gap: 8,
      color: '#fff', minWidth: 90,
      alignItems: side === 'left' ? 'flex-end' : 'flex-start',
    }}>
      <div style={{ fontSize: 11, opacity: 0.6, letterSpacing: 1 }}>SCORE</div>
      <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1 }}>{ps.score.toLocaleString()}</div>
      {ps.chain > 0 && (
        <div style={{ fontSize: 13, color: '#ffd32a', fontWeight: 700 }}>{ps.chain}連鎖</div>
      )}
      {ps.ojamaIn > 0 && (
        <div style={{ fontSize: 12, color: '#ff6b6b' }}>⚠ {ps.ojamaIn}個</div>
      )}
    </div>
  );
}

function OjamaIndicator({ count, label }) {
  if (!count) return null;
  const rocks = Math.min(count, 30);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', letterSpacing: 1 }}>{label}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', width: 54, gap: 2, justifyContent: 'center' }}>
        {Array.from({ length: rocks }).map((_, i) => (
          <div key={i} style={{
            width: 10, height: 10, borderRadius: '50%',
            background: 'radial-gradient(circle at 35% 35%, #ccc, #666)',
          }} />
        ))}
      </div>
      <div style={{ fontSize: 12, fontWeight: 700, color: '#ccc' }}>{count}</div>
    </div>
  );
}

function NextPanel({ pair }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
      padding: '10px 8px',
      background: 'rgba(255,255,255,0.05)',
      borderRadius: 12,
      border: '1px solid rgba(255,255,255,0.08)',
      marginTop: 32,
    }}>
      <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', letterSpacing: 2, fontWeight: 700 }}>NEXT</span>
      <NextPieceCanvas pair={pair} />
    </div>
  );
}

export default function PuyoGame() {
  const [state, dispatch] = useReducer(reducer, null, initState);
  useGameLoop(state, dispatch);

  const { player, cpu, started, winner } = state;

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      gap: 24, userSelect: 'none',
    }}>
      {/* Title */}
      <h1 style={{
        fontSize: 'clamp(28px, 5vw, 48px)',
        fontWeight: 900, letterSpacing: 3,
        background: 'linear-gradient(135deg,#f8cdda,#a855f7,#60a5fa)',
        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        margin: 0,
      }}>
        💖 ぷよぷよ
      </h1>

      {/* Game area */}
      <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
        {/* Player side */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <ScorePanel ps={player} side="left" />
          <GameCanvas ps={player} label="YOU" />
          <NextPanel pair={player.nextQueue[0]} />
        </div>

        {/* Center: ojama counters */}
        <div style={{
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          gap: 24, minHeight: 400, paddingTop: 60,
        }}>
          <OjamaIndicator count={cpu.ojamaIn}    label="→ CPU" />
          <div style={{ width: 2, height: 60, background: 'rgba(255,255,255,0.1)', borderRadius: 1 }} />
          <OjamaIndicator count={player.ojamaIn} label="→ YOU" />
        </div>

        {/* CPU side */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <NextPanel pair={cpu.nextQueue[0]} />
          <GameCanvas ps={cpu} label="CPU" />
          <ScorePanel ps={cpu} side="right" />
        </div>
      </div>

      {/* Controls */}
      <div style={{
        fontSize: 12, color: 'rgba(255,255,255,0.4)',
        display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center',
      }}>
        <span>← → 移動</span><span>↑ / Z 回転</span>
        <span>X 逆回転</span><span>↓ 加速</span><span>Space 落下</span>
      </div>

      {/* Start / Result overlay */}
      {(!started || winner) && (
        <div style={{
          position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          background: 'rgba(5,3,18,0.8)', backdropFilter: 'blur(8px)',
          gap: 24, zIndex: 10,
        }}>
          {winner && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 'clamp(32px,6vw,64px)', fontWeight: 900, marginBottom: 8 }}>
                {winner === 'player' ? '🎉 YOU WIN!' : winner === 'cpu' ? '😢 CPU WIN...' : '🤝 DRAW'}
              </div>
              <div style={{
                fontSize: 20,
                background: 'linear-gradient(135deg,#f8cdda,#a855f7)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                fontWeight: 700,
              }}>
                YOU {player.score.toLocaleString()} pts
                &nbsp;/&nbsp;
                CPU {cpu.score.toLocaleString()} pts
              </div>
            </div>
          )}
          {!started && !winner && (
            <div style={{ fontSize: 'clamp(24px,4vw,40px)', fontWeight: 900, color: '#fff' }}>
              💖 ぷよぷよ
            </div>
          )}
          <button
            style={btn}
            onMouseEnter={e => { e.target.style.transform='scale(1.05)'; e.target.style.boxShadow='0 6px 28px rgba(168,85,247,0.7)'; }}
            onMouseLeave={e => { e.target.style.transform='scale(1)'; e.target.style.boxShadow='0 4px 20px rgba(168,85,247,0.5)'; }}
            onClick={() => dispatch({ type: ACT.START })}
          >
            {winner ? 'もう一度' : 'スタート'}
          </button>
          {!started && !winner && (
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', textAlign: 'center', lineHeight: 2 }}>
              ← → 移動 &nbsp;|&nbsp; ↑/Z 回転 &nbsp;|&nbsp; X 逆回転 &nbsp;|&nbsp; ↓ 加速 &nbsp;|&nbsp; Space 即落下
            </div>
          )}
        </div>
      )}

      {/* Reset button during game */}
      {started && !winner && (
        <button
          style={{ ...btn, padding: '8px 20px', fontSize: 13, opacity: 0.7 }}
          onClick={() => dispatch({ type: ACT.RESET })}
        >
          リセット
        </button>
      )}
    </div>
  );
}
