import React, { useState, useEffect } from 'react';
import { Database, Plus, X, Sun, Moon, LogOut, Download, RefreshCw } from 'lucide-react';
import { useTheme } from '../ThemeContext';

const COLORS = { blue:'#6c8bef', purple:'#a78bfa', cyan:'#22d3ee', green:'#4ade80', yellow:'#fbbf24', orange:'#fb923c', red:'#f87171', pink:'#f472b6' };
const getColor = (id) => COLORS[id] || '#6c8bef';

function Initials({ name, color, size = 26 }) {
  const ini = name?.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase() || '?';
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.3, background: `${color}22`, border: `1.5px solid ${color}55`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.38, fontWeight: 700, color, flexShrink: 0, letterSpacing: '-0.5px' }}>
      {ini}
    </div>
  );
}

const s = {
  bar: {
    display: 'flex', alignItems: 'center', gap: 8,
    height: 42, padding: '0 12px',
    background: 'var(--titlebar-bg)',
    borderBottom: '1px solid var(--border)',
    WebkitAppRegion: 'drag',
    userSelect: 'none',
    flexShrink: 0,
  },
  logo: { display: 'flex', alignItems: 'center', gap: 6, marginRight: 8 },
  logoText: { fontSize: 13, fontWeight: 700, color: 'var(--accent)', letterSpacing: '-0.3px' },
  tabs: { display: 'flex', gap: 4, flex: 1, overflow: 'hidden', alignItems: 'center' },
  tab: (active) => ({
    display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px',
    borderRadius: 6, fontSize: 12, fontWeight: 500,
    background: active ? 'var(--bg-active)' : 'transparent',
    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
    border: `1px solid ${active ? 'var(--border-light)' : 'transparent'}`,
    cursor: 'pointer', transition: 'all 0.15s', whiteSpace: 'nowrap',
    WebkitAppRegion: 'no-drag',
  }),
  dot: (connected) => ({
    width: 7, height: 7, borderRadius: '50%',
    background: connected ? 'var(--green)' : 'var(--red)',
    flexShrink: 0,
  }),
  closeBtn: {
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    width: 16, height: 16, borderRadius: 3,
    background: 'transparent', color: 'var(--text-muted)',
    fontSize: 10, WebkitAppRegion: 'no-drag',
    transition: 'all 0.15s',
  },
  addBtn: {
    display: 'flex', alignItems: 'center', gap: 5,
    padding: '4px 10px', borderRadius: 6,
    background: 'var(--accent-dim)', color: 'var(--accent)',
    fontSize: 12, fontWeight: 600, cursor: 'pointer',
    border: '1px solid rgba(108,139,239,0.3)',
    WebkitAppRegion: 'no-drag', transition: 'all 0.15s', flexShrink: 0,
  },
  winBtns: {
    display: 'flex', gap: 6, marginLeft: 'auto', flexShrink: 0,
    WebkitAppRegion: 'no-drag',
  },
  winBtn: (color) => ({
    width: 13, height: 13, borderRadius: '50%',
    background: color, cursor: 'pointer', border: 'none',
    transition: 'filter 0.15s',
  }),
};

export default function TitleBar({ connections, activeConnId, onSelectConn, onNewConn, onDisconnect, currentUser, onLogout }) {
  const api = window.electronAPI;
  const { theme, toggle } = useTheme();
  const [update, setUpdate] = useState(null); // { state, version, percent }

  useEffect(() => {
    if (!api?.onUpdateStatus) return;
    const unsub = api.onUpdateStatus((status) => {
      if (status.state === 'available' || status.state === 'downloading' || status.state === 'ready') {
        setUpdate(status);
      } else if (status.state === 'up-to-date' || status.state === 'error') {
        setUpdate(null);
      }
    });
    return unsub;
  }, [api]);

  return (
    <div style={s.bar}>
      <div style={s.logo}>
        <Database size={16} color="var(--accent)" />
        <span style={s.logoText}>DataBase Manager</span>
      </div>

      <div style={s.tabs}>
        {connections.map(c => (
          <div
            key={c.id}
            style={s.tab(c.id === activeConnId)}
            onClick={() => onSelectConn(c.id)}
          >
            <span style={s.dot(true)} />
            <span>{c.label}</span>
            <button
              style={s.closeBtn}
              onClick={(e) => { e.stopPropagation(); onDisconnect(c.id); }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--red-dim)'; e.currentTarget.style.color = 'var(--red)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)'; }}
            >
              <X size={10} />
            </button>
          </div>
        ))}

        <button
          style={s.addBtn}
          onClick={onNewConn}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(108,139,239,0.25)'}
          onMouseLeave={e => e.currentTarget.style.background = 'var(--accent-dim)'}
        >
          <Plus size={12} /> Conectar
        </button>
      </div>

      {/* Current user avatar + logout */}
      {currentUser && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, WebkitAppRegion: 'no-drag' }}>
          <Initials name={currentUser.display_name} color={getColor(currentUser.avatar_color)} />
          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{currentUser.display_name}</span>
          <button onClick={onLogout} title="Cerrar sesión"
            style={{ background: 'none', color: 'var(--text-muted)', padding: '4px 5px', borderRadius: 6, display: 'flex', alignItems: 'center', cursor: 'pointer', transition: 'all 0.15s' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--red-dim)'; e.currentTarget.style.color = 'var(--red)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-muted)'; }}
          ><LogOut size={13} /></button>
        </div>
      )}

      {/* Update banner */}
      {update && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '4px 10px', borderRadius: 7,
          background: update.state === 'ready' ? 'rgba(74,222,128,0.12)' : 'rgba(108,139,239,0.12)',
          border: `1px solid ${update.state === 'ready' ? 'rgba(74,222,128,0.3)' : 'rgba(108,139,239,0.3)'}`,
          WebkitAppRegion: 'no-drag', flexShrink: 0,
        }}>
          {update.state === 'downloading'
            ? <RefreshCw size={12} color="var(--accent)" style={{ animation: 'spin 1s linear infinite' }} />
            : <Download size={12} color={update.state === 'ready' ? 'var(--green)' : 'var(--accent)'} />
          }
          <span style={{ fontSize: 11, fontWeight: 600, color: update.state === 'ready' ? 'var(--green)' : 'var(--accent)' }}>
            {update.state === 'available' && `v${update.version} disponible`}
            {update.state === 'downloading' && `Descargando... ${update.percent ?? 0}%`}
            {update.state === 'ready' && `v${update.version} lista`}
          </span>
          {update.state === 'ready' && (
            <button
              onClick={() => api.installUpdate()}
              style={{
                fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 5,
                background: 'var(--green)', color: '#000', cursor: 'pointer',
              }}
            >
              Instalar
            </button>
          )}
        </div>
      )}

      {/* Theme toggle */}
      <button
        onClick={toggle}
        title={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
        style={{ background: 'none', color: 'var(--text-muted)', padding: '5px', borderRadius: 6, display: 'flex', alignItems: 'center', cursor: 'pointer', transition: 'all 0.15s', WebkitAppRegion: 'no-drag', flexShrink: 0 }}
        onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-hover)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-muted)'; }}
      >
        {theme === 'dark'
          ? <Sun size={14} style={{ transition: 'transform 0.3s ease' }} />
          : <Moon size={14} style={{ transition: 'transform 0.3s ease' }} />}
      </button>

      {api && (
        <div style={s.winBtns}>
          <button style={s.winBtn('#fbbf24')} onClick={() => api.windowMinimize()} title="Minimizar" />
          <button style={s.winBtn('#4ade80')} onClick={() => api.windowMaximize()} title="Maximizar" />
          <button style={s.winBtn('#f87171')} onClick={() => api.windowClose()} title="Cerrar" />
        </div>
      )}
    </div>
  );
}
