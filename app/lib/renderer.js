import { COLS, VISIBLE_ROWS, CELL, C, PUYO_STYLE } from './constants.js';
import { pieceCells, hardDropPiece, childOffset } from './puyoLogic.js';

export const CW = COLS * CELL;
export const CH = VISIBLE_ROWS * CELL;

// row index in field → canvas y  (row 0 is hidden above canvas)
const fy = r => (r - 1) * CELL;

// ── draw one puyo ─────────────────────────────────────────────────────────────
function drawPuyo(ctx, cx, cy, color, alpha = 1, scale = 1) {
  const style = PUYO_STYLE[color];
  if (!style) return;
  const r = (CELL / 2 - 2) * scale;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);

  // Body
  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.05, 0, 0, r);
  grad.addColorStop(0, style.hi);
  grad.addColorStop(0.55, style.fill);
  grad.addColorStop(1, style.dk);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  if (color !== C.OJAMA) {
    // White eyes
    const er = r * 0.19, ex = r * 0.28, ey = -r * 0.05;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-ex, ey, er, 0, Math.PI * 2);
    ctx.arc( ex, ey, er, 0, Math.PI * 2);
    ctx.fill();
    // Pupils
    ctx.fillStyle = '#1a1a2e';
    ctx.beginPath();
    ctx.arc(-ex + er * 0.35, ey + er * 0.35, er * 0.52, 0, Math.PI * 2);
    ctx.arc( ex + er * 0.35, ey + er * 0.35, er * 0.52, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ojama X eyes
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = r * 0.12;
    ctx.lineCap = 'round';
    const ex = r * 0.28, ey = -r * 0.05, s = r * 0.18;
    for (const ox of [-ex, ex]) {
      ctx.beginPath(); ctx.moveTo(ox-s, ey-s); ctx.lineTo(ox+s, ey+s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ox+s, ey-s); ctx.lineTo(ox-s, ey+s); ctx.stroke();
    }
  }

  // Shine
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.arc(-r * 0.28, -r * 0.28, r * 0.13, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ── draw connections between adjacent same-color puyos ───────────────────────
function drawConnections(ctx, field) {
  for (let row = 1; row < field.length; row++) {
    for (let col = 0; col < COLS; col++) {
      const color = field[row][col];
      if (!color || color === C.OJAMA) continue;
      const cx = col * CELL + CELL / 2;
      const cy = fy(row) + CELL / 2;
      const r  = CELL / 2 - 2;
      const style = PUYO_STYLE[color];
      ctx.fillStyle = style.fill;
      // Right
      if (col + 1 < COLS && field[row][col+1] === color) {
        ctx.beginPath();
        ctx.rect(cx, cy - r * 0.55, CELL * 0.5, r * 1.1);
        ctx.fill();
      }
      // Down
      if (row + 1 < field.length && field[row+1][col] === color) {
        ctx.beginPath();
        ctx.rect(cx - r * 0.55, cy, r * 1.1, CELL * 0.5);
        ctx.fill();
      }
    }
  }
}

// ── board background ──────────────────────────────────────────────────────────
export function drawBackground(ctx) {
  ctx.fillStyle = 'rgba(10,8,28,0.95)';
  ctx.beginPath();
  ctx.roundRect(0, 0, CW, CH, 12);
  ctx.fill();

  // Grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath(); ctx.moveTo(c*CELL,0); ctx.lineTo(c*CELL,CH); ctx.stroke();
  }
  for (let r = 1; r < VISIBLE_ROWS; r++) {
    ctx.beginPath(); ctx.moveTo(0,r*CELL); ctx.lineTo(CW,r*CELL); ctx.stroke();
  }
}

// ── main draw ─────────────────────────────────────────────────────────────────
export function drawFrame(ctx, ps, now) {
  drawBackground(ctx);
  drawConnections(ctx, ps.field);

  // Placed puyos
  for (let row = 1; row < ps.field.length; row++) {
    for (let col = 0; col < COLS; col++) {
      const color = ps.field[row][col];
      if (!color) continue;
      const isPopping = ps.popCells.some(([r,c]) => r===row && c===col);
      if (isPopping) {
        const elapsed = now - ps.popStartTime;
        const t = Math.min(elapsed / 480, 1);
        const scale = t < 0.5 ? 1 + 0.3 * (t / 0.5) : 1.3 - 1.3 * ((t - 0.5) / 0.5);
        drawPuyo(ctx, col*CELL+CELL/2, fy(row)+CELL/2, color, 1 - t, Math.max(0.01, scale));
      } else {
        drawPuyo(ctx, col*CELL+CELL/2, fy(row)+CELL/2, color);
      }
    }
  }

  // Ghost + current piece: only while actively falling/locking
  const showPiece = ps.piece && (ps.phase === 'falling' || ps.phase === 'locking');
  if (showPiece) {
    const ghost = hardDropPiece(ps.field, ps.piece);
    for (const { r, c, color } of pieceCells(ghost)) {
      if (r < 1) continue;
      drawPuyo(ctx, c*CELL+CELL/2, fy(r)+CELL/2, color, 0.25);
    }
    for (const { r, c, color } of pieceCells(ps.piece)) {
      if (r < 1) continue;
      drawPuyo(ctx, c*CELL+CELL/2, fy(r)+CELL/2, color);
    }
  }

  // Chain notification
  if (ps.chainNotif) {
    const elapsed = now - ps.chainNotif.at;
    if (elapsed < 1200) {
      const alpha = elapsed < 600 ? 1 : 1 - (elapsed - 600) / 600;
      const scale = 1 + 0.3 * Math.sin(elapsed / 80);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(CW / 2, CH / 2 - 20);
      ctx.scale(scale, scale);
      ctx.font = `bold ${CELL * 0.85}px Nunito, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd32a';
      ctx.strokeStyle = '#5f27cd';
      ctx.lineWidth = 5;
      ctx.strokeText(`${ps.chainNotif.count}連鎖！`, 0, 0);
      ctx.fillText(`${ps.chainNotif.count}連鎖！`, 0, 0);
      ctx.restore();
    }
  }
}

// ── NEXT piece preview (offscreen) ───────────────────────────────────────────
export function drawNext(ctx, pair) {
  const size = 40;
  ctx.clearRect(0, 0, size * 2, size * 3);
  if (!pair) return;
  drawPuyo(ctx, size / 2, size / 2 + size * 0.5, pair[1]);
  drawPuyo(ctx, size / 2, size / 2 + size * 1.5, pair[0]);
}
