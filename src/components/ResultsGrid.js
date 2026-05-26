import React, { useState, useMemo, useRef } from 'react';
import { Search, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

const NULL_STYLE = { color: 'var(--text-muted)', fontStyle: 'italic', fontSize: 11 };
const PAGE_SIZE = 100;

export default function ResultsGrid({ columns, rows }) {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState(null); // { col, dir }
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(null);
  const containerRef = useRef(null);

  const colWidths = useMemo(() => {
    const widths = {};
    columns.forEach(c => {
      const maxLen = Math.min(300, Math.max(60, c.name.length * 9, ...rows.slice(0, 50).map(r => String(r[c.name] ?? '').length * 7)));
      widths[c.name] = maxLen;
    });
    return widths;
  }, [columns, rows]);

  const filtered = useMemo(() => {
    if (!search) return rows;
    const q = search.toLowerCase();
    return rows.filter(r => columns.some(c => String(r[c.name] ?? '').toLowerCase().includes(q)));
  }, [rows, search, columns]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    return [...filtered].sort((a, b) => {
      const va = a[sort.col] ?? '';
      const vb = b[sort.col] ?? '';
      const cmp = String(va).localeCompare(String(vb), undefined, { numeric: true });
      return sort.dir === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sort]);

  const paged = sorted.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);

  const toggleSort = (col) => {
    setSort(s => {
      if (!s || s.col !== col) return { col, dir: 'asc' };
      if (s.dir === 'asc') return { col, dir: 'desc' };
      return null;
    });
    setPage(0);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Filter bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', borderBottom: '1px solid var(--border)', background: 'var(--bg-base)', flexShrink: 0 }}>
        <div style={{ position: 'relative', width: 220 }}>
          <Search size={11} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(0); }}
            placeholder="Filtrar resultados…"
            style={{ width: '100%', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 5, padding: '4px 8px 4px 24px', color: 'var(--text-secondary)', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
          />
        </div>
        {search && <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{filtered.length.toLocaleString()} coincidencias</span>}
        <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)' }}>
          {sorted.length.toLocaleString()} filas · {columns.length} columnas
        </span>
      </div>

      {/* Table */}
      <div ref={containerRef} style={{ flex: 1, overflow: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', width: 'max-content', minWidth: '100%', fontSize: 12 }}>
          <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
            <tr>
              <th style={{ width: 40, minWidth: 40, padding: '7px 8px', background: '#0d0f1a', borderBottom: '2px solid var(--border)', color: 'var(--text-muted)', textAlign: 'right', fontWeight: 500, fontSize: 10, userSelect: 'none' }}>#</th>
              {columns.map(c => (
                <th
                  key={c.name}
                  onClick={() => toggleSort(c.name)}
                  style={{ padding: '7px 12px', background: '#0d0f1a', borderBottom: '2px solid var(--border)', borderRight: '1px solid var(--border)', color: 'var(--text-secondary)', fontWeight: 600, textAlign: 'left', whiteSpace: 'nowrap', cursor: 'pointer', userSelect: 'none', minWidth: colWidths[c.name], transition: 'color 0.12s' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--text-primary)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text-secondary)'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span>{c.name}</span>
                    {sort?.col === c.name
                      ? sort.dir === 'asc' ? <ArrowUp size={10} color="var(--accent)" /> : <ArrowDown size={10} color="var(--accent)" />
                      : <ArrowUpDown size={10} style={{ opacity: 0.3 }} />}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paged.map((row, i) => {
              const absIdx = page * PAGE_SIZE + i;
              const isSelected = selected === absIdx;
              return (
                <tr
                  key={i}
                  onClick={() => setSelected(isSelected ? null : absIdx)}
                  style={{ background: isSelected ? 'var(--accent-dim)' : i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.012)', cursor: 'pointer', transition: 'background 0.08s' }}
                  onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'var(--bg-hover)'; }}
                  onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.012)'; }}
                >
                  <td style={{ padding: '5px 8px', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)', textAlign: 'right', fontSize: 10, fontFamily: 'JetBrains Mono, monospace', userSelect: 'none' }}>{absIdx + 1}</td>
                  {columns.map(c => {
                    const v = row[c.name];
                    return (
                      <td key={c.name} style={{ padding: '5px 12px', borderBottom: '1px solid var(--border)', borderRight: '1px solid rgba(255,255,255,0.03)', maxWidth: 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'JetBrains Mono, monospace' }}>
                        {v === null || v === undefined
                          ? <span style={NULL_STYLE}>NULL</span>
                          : typeof v === 'number'
                            ? <span style={{ color: 'var(--purple)' }}>{v}</span>
                            : String(v).startsWith('0x')
                              ? <span style={{ color: 'var(--yellow)' }}>{String(v)}</span>
                              : <span style={{ color: 'var(--text-primary)' }}>{String(v)}</span>
                        }
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', borderTop: '1px solid var(--border)', background: 'var(--bg-base)', fontSize: 12, flexShrink: 0 }}>
          <PagBtn onClick={() => setPage(0)} disabled={page === 0}>«</PagBtn>
          <PagBtn onClick={() => setPage(p => p - 1)} disabled={page === 0}>‹</PagBtn>
          <span style={{ color: 'var(--text-secondary)' }}>Página {page + 1} / {totalPages}</span>
          <PagBtn onClick={() => setPage(p => p + 1)} disabled={page >= totalPages - 1}>›</PagBtn>
          <PagBtn onClick={() => setPage(totalPages - 1)} disabled={page >= totalPages - 1}>»</PagBtn>
          <span style={{ color: 'var(--text-muted)', marginLeft: 'auto' }}>
            {(page * PAGE_SIZE + 1).toLocaleString()}–{Math.min((page + 1) * PAGE_SIZE, sorted.length).toLocaleString()} de {sorted.length.toLocaleString()}
          </span>
        </div>
      )}
    </div>
  );
}

function PagBtn({ children, onClick, disabled }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{ padding: '3px 8px', borderRadius: 4, background: disabled ? 'transparent' : 'var(--bg-card)', border: '1px solid var(--border)', color: disabled ? 'var(--text-muted)' : 'var(--text-secondary)', cursor: disabled ? 'not-allowed' : 'pointer', fontSize: 12 }}
      onMouseEnter={e => { if (!disabled) { e.currentTarget.style.background = 'var(--bg-hover)'; e.currentTarget.style.color = 'var(--text-primary)'; } }}
      onMouseLeave={e => { if (!disabled) { e.currentTarget.style.background = 'var(--bg-card)'; e.currentTarget.style.color = 'var(--text-secondary)'; } }}
    >{children}</button>
  );
}
