import React, { useState } from 'react';
import { X, Clock, Trash2, Search, CheckCircle, AlertCircle, ChevronRight, Copy, Play } from 'lucide-react';

export default function HistoryPanel({ history, onClose, onUseQuery, onClear, onRemove }) {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(null);

  const filtered = history.filter(e =>
    e.sql?.toLowerCase().includes(search.toLowerCase()) ||
    e.database?.toLowerCase().includes(search.toLowerCase())
  );

  const fmt = (iso) => {
    const d = new Date(iso);
    const now = new Date();
    const diff = now - d;
    if (diff < 60000) return 'Hace un momento';
    if (diff < 3600000) return `Hace ${Math.floor(diff / 60000)}m`;
    if (diff < 86400000) return `Hace ${Math.floor(diff / 3600000)}h`;
    return d.toLocaleDateString('es', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  const preview = (sql) => {
    const s = sql?.trim().replace(/\s+/g, ' ') || '';
    return s.length > 80 ? s.slice(0, 80) + '…' : s;
  };

  return (
    <div
      className="animate-slide-right"
      style={{
        width: 340, height: '100%', display: 'flex', flexDirection: 'column',
        background: 'var(--bg-sidebar)', borderLeft: '1px solid var(--border)',
        flexShrink: 0,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 14px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <Clock size={14} color="var(--accent)" />
        <span style={{ fontWeight: 600, fontSize: 13, flex: 1 }}>Historial</span>
        <span style={{ fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-card)', padding: '2px 7px', borderRadius: 10, border: '1px solid var(--border)' }}>
          {history.length}
        </span>
        {history.length > 0 && (
          <button onClick={onClear} title="Limpiar todo"
            style={{ background: 'none', color: 'var(--text-muted)', padding: 4, borderRadius: 5, display: 'flex', cursor: 'pointer', transition: 'color 0.15s' }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
          >
            <Trash2 size={13} />
          </button>
        )}
        <button onClick={onClose}
          style={{ background: 'none', color: 'var(--text-muted)', padding: 4, borderRadius: 5, display: 'flex', cursor: 'pointer', transition: 'color 0.15s' }}
          onMouseEnter={e => e.currentTarget.style.color = 'var(--text-primary)'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
        >
          <X size={14} />
        </button>
      </div>

      {/* Search */}
      <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <div style={{ position: 'relative' }}>
          <Search size={11} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar en historial…"
            style={{ width: '100%', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 6, padding: '5px 8px 5px 24px', color: 'var(--text-secondary)', fontSize: 11, fontFamily: 'Inter, sans-serif', transition: 'border-color 0.15s' }}
            onFocus={e => e.target.style.borderColor = 'var(--accent)'}
            onBlur={e => e.target.style.borderColor = 'var(--border)'}
          />
        </div>
      </div>

      {/* List */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {filtered.length === 0 ? (
          <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
            <Clock size={28} style={{ margin: '0 auto 10px', opacity: 0.2, display: 'block' }} />
            {history.length === 0 ? 'Sin consultas ejecutadas aún' : 'Sin coincidencias'}
          </div>
        ) : filtered.map((entry, i) => {
          const isOpen = expanded === entry.id;
          return (
            <div
              key={entry.id}
              className="animate-slide-up"
              style={{ borderBottom: '1px solid var(--border)', animationDelay: `${Math.min(i, 10) * 0.02}s` }}
            >
              {/* Row */}
              <div
                style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '9px 12px', cursor: 'pointer', transition: 'background 0.12s', background: isOpen ? 'var(--bg-active)' : 'transparent' }}
                onClick={() => setExpanded(isOpen ? null : entry.id)}
                onMouseEnter={e => { if (!isOpen) e.currentTarget.style.background = 'var(--bg-hover)'; }}
                onMouseLeave={e => { if (!isOpen) e.currentTarget.style.background = 'transparent'; }}
              >
                {/* Status icon */}
                <div style={{ marginTop: 1, flexShrink: 0 }}>
                  {entry.ok
                    ? <CheckCircle size={12} color="var(--green)" />
                    : <AlertCircle size={12} color="var(--red)" />}
                </div>

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: 'var(--text-primary)', lineHeight: 1.5, wordBreak: 'break-all' }}>
                    {preview(entry.sql)}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                    {entry.database && (
                      <span style={{ fontSize: 10, color: 'var(--accent)', background: 'var(--accent-dim)', padding: '1px 6px', borderRadius: 8 }}>{entry.database}</span>
                    )}
                    {entry.elapsed != null && (
                      <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{entry.elapsed}ms</span>
                    )}
                    {entry.rowCount != null && (
                      <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{entry.rowCount} filas</span>
                    )}
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', marginLeft: 'auto' }}>{fmt(entry.ts)}</span>
                  </div>
                  {!entry.ok && entry.error && (
                    <div style={{ fontSize: 10, color: 'var(--red)', marginTop: 3, lineHeight: 1.4 }}>{entry.error.slice(0, 80)}</div>
                  )}
                </div>

                <ChevronRight size={12} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: 2, transform: isOpen ? 'rotate(90deg)' : 'rotate(0)', transition: 'transform 0.2s ease' }} />
              </div>

              {/* Expanded */}
              {isOpen && (
                <div className="animate-slide-up" style={{ padding: '0 12px 10px', borderTop: '1px solid var(--border)' }}>
                  <pre style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: 'var(--text-secondary)', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 6, padding: '8px 10px', overflowX: 'auto', margin: '8px 0', lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                    {entry.sql}
                  </pre>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <ActionBtn icon={<Play size={11} />} label="Usar" accent onClick={() => { onUseQuery(entry); onClose(); }} />
                    <ActionBtn icon={<Copy size={11} />} label="Copiar" onClick={() => navigator.clipboard.writeText(entry.sql)} />
                    <ActionBtn icon={<Trash2 size={11} />} label="Eliminar" danger onClick={() => { onRemove(entry.id); setExpanded(null); }} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ActionBtn({ icon, label, onClick, accent, danger }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: 5,
        padding: '5px 10px', borderRadius: 6, fontSize: 11, fontWeight: 500, cursor: 'pointer',
        background: accent ? 'var(--accent-dim)' : danger ? 'var(--red-dim)' : 'var(--bg-hover)',
        color: accent ? 'var(--accent)' : danger ? 'var(--red)' : 'var(--text-secondary)',
        border: `1px solid ${accent ? 'rgba(108,139,239,0.25)' : danger ? 'rgba(248,113,113,0.2)' : 'var(--border)'}`,
        transition: 'all 0.15s',
      }}
      onMouseEnter={e => e.currentTarget.style.filter = 'brightness(1.15)'}
      onMouseLeave={e => e.currentTarget.style.filter = 'brightness(1)'}
    >
      {icon} {label}
    </button>
  );
}
