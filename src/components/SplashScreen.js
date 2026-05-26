import React, { useEffect, useState } from 'react';

// Logo SVG inline — estilo moderno con "DB" y acento de color
function RythonLogo({ size = 64 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Fondo redondeado */}
      <rect width="64" height="64" rx="16" fill="url(#grad)" />
      {/* Cilindro superior */}
      <ellipse cx="32" cy="20" rx="14" ry="5" fill="white" fillOpacity="0.9" />
      <rect x="18" y="20" width="28" height="10" fill="white" fillOpacity="0.75" />
      <ellipse cx="32" cy="30" rx="14" ry="5" fill="white" fillOpacity="0.85" />
      {/* Cilindro inferior */}
      <rect x="18" y="30" width="28" height="10" fill="white" fillOpacity="0.6" />
      <ellipse cx="32" cy="40" rx="14" ry="5" fill="white" fillOpacity="0.75" />
      {/* Líneas decorativas */}
      <line x1="26" y1="20" x2="26" y2="40" stroke="rgba(108,139,239,0.4)" strokeWidth="1" />
      <line x1="38" y1="20" x2="38" y2="40" stroke="rgba(108,139,239,0.4)" strokeWidth="1" />
      <defs>
        <linearGradient id="grad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#6c8bef" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export default function SplashScreen({ onDone }) {
  const [phase, setPhase] = useState('enter'); // 'enter' | 'visible' | 'exit'

  useEffect(() => {
    // enter → visible después de la animación de entrada
    const t1 = setTimeout(() => setPhase('visible'), 100);
    // visible → exit después de 2.2s
    const t2 = setTimeout(() => setPhase('exit'), 2300);
    // exit → onDone después de la transición de salida (400ms)
    const t3 = setTimeout(() => onDone(), 2700);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onDone]);

  const opacity   = phase === 'enter' ? 0 : phase === 'exit' ? 0 : 1;
  const translateY = phase === 'enter' ? 24 : phase === 'exit' ? -16 : 0;
  const scale      = phase === 'enter' ? 0.92 : phase === 'exit' ? 1.03 : 1;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'var(--bg-base)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      gap: 0,
    }}>
      {/* Glow de fondo */}
      <div style={{
        position: 'absolute',
        width: 320, height: 320,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(108,139,239,0.12) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      {/* Contenido animado */}
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24,
        opacity,
        transform: `translateY(${translateY}px) scale(${scale})`,
        transition: phase === 'enter'
          ? 'opacity 0.5s ease, transform 0.5s cubic-bezier(0.34,1.56,0.64,1)'
          : 'opacity 0.4s ease, transform 0.4s ease',
      }}>
        {/* Logo */}
        <div style={{
          filter: 'drop-shadow(0 8px 24px rgba(108,139,239,0.45))',
        }}>
          <RythonLogo size={80} />
        </div>

        {/* Nombre de la app */}
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{
            fontSize: 32, fontWeight: 800,
            color: 'var(--text-primary)',
            letterSpacing: '-1px',
            lineHeight: 1,
          }}>
            DataBase{' '}
            <span style={{
              background: 'linear-gradient(135deg, #6c8bef, #a78bfa)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              Manager
            </span>
          </div>
          <div style={{
            fontSize: 12, fontWeight: 500,
            color: 'var(--text-muted)',
            letterSpacing: '3px',
            textTransform: 'uppercase',
          }}>
            by Rython Technologies
          </div>
        </div>

        {/* Barra de carga */}
        <div style={{
          width: 160, height: 3,
          background: 'var(--border)',
          borderRadius: 99,
          overflow: 'hidden',
          marginTop: 8,
        }}>
          <div style={{
            height: '100%',
            background: 'linear-gradient(90deg, #6c8bef, #a78bfa)',
            borderRadius: 99,
            animation: 'splash-bar 2s ease forwards',
          }} />
        </div>
      </div>

      {/* Versión */}
      <div style={{
        position: 'absolute', bottom: 24,
        fontSize: 11, color: 'var(--text-muted)',
        opacity: opacity,
        transition: 'opacity 0.5s ease',
        letterSpacing: '0.5px',
      }}>
        v1.0.0 · © 2026 Rython Technologies
      </div>

      <style>{`
        @keyframes splash-bar {
          0%   { width: 0%; }
          30%  { width: 35%; }
          70%  { width: 75%; }
          100% { width: 100%; }
        }
      `}</style>
    </div>
  );
}
