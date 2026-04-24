'use client';
import { useRef, useEffect } from 'react';
import { PUYO_STYLE } from '../lib/constants.js';

const SIZE = 52;

function drawPuyo(ctx, cx, cy, color) {
  const s = PUYO_STYLE[color];
  if (!s) return;
  const r = SIZE / 2 - 4;
  const grad = ctx.createRadialGradient(cx - r*0.3, cy - r*0.3, r*0.05, cx, cy, r);
  grad.addColorStop(0, s.hi); grad.addColorStop(0.55, s.fill); grad.addColorStop(1, s.dk);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2); ctx.fillStyle = grad; ctx.fill();
  const er = r*0.19, ex = r*0.28, ey = cy - r*0.05;
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx-ex, ey, er, 0, Math.PI*2); ctx.arc(cx+ex, ey, er, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#1a1a2e';
  ctx.beginPath(); ctx.arc(cx-ex+er*0.35, ey+er*0.35, er*0.52, 0, Math.PI*2);
  ctx.arc(cx+ex+er*0.35, ey+er*0.35, er*0.52, 0, Math.PI*2); ctx.fill();
}

export default function NextPieceCanvas({ pair }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, SIZE, SIZE*2);
    if (!pair) return;
    drawPuyo(ctx, SIZE/2, SIZE*0.5, pair[1]);
    drawPuyo(ctx, SIZE/2, SIZE*1.5, pair[0]);
  }, [pair]);

  return (
    <canvas ref={ref} width={SIZE} height={SIZE*2}
      style={{ borderRadius: 8, background: 'rgba(255,255,255,0.06)' }} />
  );
}
