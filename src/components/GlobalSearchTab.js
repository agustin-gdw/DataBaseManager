import React, { useState, useRef } from 'react';
import { Search, Loader, Table2, ChevronDown, ChevronRight, AlertCircle, Database } from 'lucide-react';

export default function GlobalSearchTab({ tab }) {
  const { connId, database } = tab;
  const [term, setTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [expanded, setExpanded] = useState({});
  const inputRef = useRef(null);

  const search = async () => {
    if (!term.trim() || loading) return;
    setLoading(true);
    setResults(null);
    setExpanded({});
    const res = await window.electronAPI.dbGlobalSearch(connId, database, term.trim(), 10);
    setLoading(false);
    setResults(res);
    if (res.ok && res.data.length > 0) {
      // auto-expand first result
      setExpanded({ [res.data[0].table]: true });
    }
  };

  const handleKey = (e) => { if (e.key === 'Enter') search(); };
  const toggleTable = (t) => setExpanded(p => ({ ...p, [t]: !p[t] }));

  const highlight = (text) => {
    if (!term || text === null || text === undefined) return String(text ?? '');
    const str = String(text);
    const idx = str.toLowerCase().indexOf(term.toLowerCase());
    if (idx === -1) return str;
    return (
      <>
        {str.slice(0, idx)}
        <mark style={{ background: 'rgba(251,191,36,0.35)', color: 'var(--yellow)', borderRadius: 2, padding: '0 1px' }}>
          {str.slice(idx, idx + term.length)}
        </mark>
        {str.slice(idx + term.length)}
      </>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Search bar */}
      <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-base)', flexShrink: 0 }}>
        <div style={{ maxWidth: 600 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: 'var(--text-secondary)' }}>
            Buscar en toda la base de datos
            <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 400, color: 'var(--text-muted)', background: 'var(--bg-card)', padding: '2px 8px', borderRadius: 4 }}>{database}</span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
              <input
                ref={inputRef}
                value={term}
                onChange={e => setTerm(e.target.value)}
                onKeyDown={handleKey}
                placeholder='Ej: "juan@empresa.com", "admin", 42, "2024-01-01"…'
                autoFocus
                style={{
                  width: '100%', background: 'var(--bg-input)',
                  border: '1px solid var(--border)', borderRadius: 8,
                  padding: '9px 12px 9px 34px', color: 'var(--text-primary)',
                  fontSize: 13, fontFamily: 'JetBrains Mono, monospace',
                  transition: 'border-color 0.15s',
                }}
                onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                onBlur={e => e.target.style.borderColor = 'var(--border)'}
              />
            </div>
            <button
              onClick={search}
              disabled={loading || !term.trim()}
              style={{
                display: 'flex', alignItems: 'center', gap: 7,
                padding: '9px 18px', borderRadius: 8,
                background: loading || !term.trim() ? 'var(--bg-hover)' : 'var(--accent)',
                color: loading || !term.trim() ? 'var(--text-muted)' : '#fff',
                fontSize: 13, fontWeight: 600, cursor: loading || !term.trim() ? 'not-allowed' : 'pointer',
                transition: 'background 0.15s', flexShrink: 0,
              }}
              onMouseEnter={e => { if (!loading && term.trim()) e.currentTarget.style.background = 'var(--accent-hover)'; }}
              onMouseLeave={e => { if (!loading && term.trim()) e.currentTarget.style.background = 'var(--accent)'; }}
            >
              {loading ? <><Loader size={13} className="animate-spin" /> Buscando…</> : <><Search size={13} /> Buscar</>}
            </button>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
            Busca el valor en todas las tablas y columnas · Enter para buscar · muestra hasta 10 filas por tabla
          </div>
        </div>
      </div>

      {/* Results */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 20px' }}>
        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)', fontSize: 13 }}>
              <Loader size={16} className="animate-spin" color="var(--accent)" />
              Escaneando todas las tablas de <strong>{database}</strong>…
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Esto puede tomar unos segundos dependiendo del tamaño de la base de datos.
            </div>
          </div>
        )}

        {results && !loading && !results.ok && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderRadius: 8, background: 'var(--red-dim)', color: 'var(--red)', fontSize: 13 }}>
            <AlertCircle size={15} /> {results.error}
          </div>
        )}

        {results?.ok && (
          <>
            {/* Summary */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, padding: '8px 14px', borderRadius: 8, background: 'var(--bg-card)', border: '1px solid var(--border)', fontSize: 12 }}>
              <Database size={13} color="var(--accent)" />
              <span style={{ color: 'var(--text-secondary)' }}>
                Escaneadas <strong style={{ color: 'var(--text-primary)' }}>{results.tablesSearched}</strong> tablas ·{' '}
                {results.data.length > 0
                  ? <><strong style={{ color: 'var(--green)' }}>{results.data.length}</strong> tablas con coincidencias</>
                  : <span style={{ color: 'var(--text-muted)' }}>Sin resultados para "<strong>{term}</strong>"</span>
                }
              </span>
            </div>

            {results.data.length === 0 && (
              <div style={{ textAlign: 'center', paddingTop: 40, color: 'var(--text-muted)' }}>
                <Search size={36} style={{ margin: '0 auto 12px', opacity: 0.2, display: 'block' }} />
                <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 6 }}>Sin coincidencias</div>
                <div style={{ fontSize: 12 }}>Intenta con otro término de búsqueda</div>
              </div>
            )}

            {results.data.map(result => (
              <TableResult
                key={result.table}
                result={result}
                isOpen={!!expanded[result.table]}
                onToggle={() => toggleTable(result.table)}
                highlight={highlight}
                searchTerm={term}
              />
            ))}
          </>
        )}

        {!results && !loading && (
          <div style={{ textAlign: 'center', paddingTop: 60, color: 'var(--text-muted)' }}>
            <Search size={40} style={{ margin: '0 auto 14px', opacity: 0.15, display: 'block' }} />
            <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 6, color: 'var(--text-secondary)' }}>Buscador global</div>
            <div style={{ fontSize: 12 }}>Ingresa un valor para encontrarlo en cualquier tabla</div>
          </div>
        )}
      </div>
    </div>
  );
}

function TableResult({ result, isOpen, onToggle, highlight, searchTerm }) {
  // Find which columns have the match to highlight them
  const matchCols = new Set();
  result.rows.forEach(row => {
    result.columns.forEach(col => {
      const v = String(row[col] ?? '');
      if (v.toLowerCase().includes(searchTerm.toLowerCase())) matchCols.add(col);
    });
  });

  return (
    <div style={{ marginBottom: 12, border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden', background: 'var(--bg-card)' }}>
      {/* Table header */}
      <div
        onClick={onToggle}
        style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', cursor: 'pointer', background: 'var(--bg-card)', transition: 'background 0.12s', userSelect: 'none' }}
        onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
        onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-card)'}
      >
        {isOpen ? <ChevronDown size={14} color="var(--text-muted)" /> : <ChevronRight size={14} color="var(--text-muted)" />}
        <Table2 size={14} color="var(--cyan)" />
        <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace' }}>{result.table}</span>
        <span style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10, background: 'var(--green-dim)', color: 'var(--green)' }}>
          {result.total > 10 ? `${result.total.toLocaleString()} coincidencias` : `${result.total} ${result.total === 1 ? 'coincidencia' : 'coincidencias'}`}
        </span>
        {result.total > 10 && (
          <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>mostrando 10</span>
        )}
      </div>

      {/* Rows */}
      {isOpen && (
        <div style={{ overflowX: 'auto', borderTop: '1px solid var(--border)' }}>
          <table style={{ borderCollapse: 'collapse', width: 'max-content', minWidth: '100%', fontSize: 12 }}>
            <thead>
              <tr style={{ background: '#0d0f1a' }}>
                {result.columns.map(col => (
                  <th key={col} style={{
                    padding: '7px 12px', borderBottom: '1px solid var(--border)', borderRight: '1px solid var(--border)',
                    color: matchCols.has(col) ? 'var(--yellow)' : 'var(--text-muted)',
                    fontWeight: 600, textAlign: 'left', whiteSpace: 'nowrap', fontSize: 11,
                  }}>
                    {matchCols.has(col) ? '⚡ ' : ''}{col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row, i) => (
                <tr key={i} style={{ background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.012)' }}>
                  {result.columns.map(col => {
                    const v = row[col];
                    const str = String(v ?? '');
                    const isMatch = str.toLowerCase().includes(searchTerm.toLowerCase());
                    return (
                      <td key={col} style={{
                        padding: '6px 12px', borderBottom: '1px solid var(--border)', borderRight: '1px solid rgba(255,255,255,0.03)',
                        maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        fontFamily: 'JetBrains Mono, monospace',
                        background: isMatch ? 'rgba(251,191,36,0.04)' : 'transparent',
                      }}>
                        {v === null || v === undefined
                          ? <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: 11 }}>NULL</span>
                          : isMatch ? highlight(str) : <span style={{ color: 'var(--text-secondary)' }}>{str}</span>
                        }
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
