'use client';
import { useRef, useEffect } from 'react';
import { CW, CH, drawFrame } from '../lib/renderer.js';

export default function GameCanvas({ ps, label }) {
  const canvasRef = useRef(null);
  const rafRef    = useRef(null);
  const psRef     = useRef(ps);
  useEffect(() => { psRef.current = ps; }, [ps]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const render = () => {
      drawFrame(ctx, psRef.current, Date.now());
      rafRef.current = requestAnimationFrame(render);
    };
    rafRef.current = requestAnimationFrame(render);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <span style={{
        fontSize: 13, fontWeight: 700, letterSpacing: 2,
        color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase',
      }}>{label}</span>
      <canvas
        ref={canvasRef}
        width={CW}
        height={CH}
        style={{ borderRadius: 12, boxShadow: '0 0 24px rgba(138,43,226,0.5)' }}
      />
    </div>
  );
}
