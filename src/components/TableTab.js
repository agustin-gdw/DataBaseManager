import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, ChevronLeft, ChevronRight, Info, Key, List, Table2 } from 'lucide-react';
import ResultsGrid from './ResultsGrid';

const LIMIT = 200;
const TABS = ['Datos', 'Columnas', 'Índices', 'Info'];

export default function TableTab({ tab }) {
  const { connId, database, table } = tab;
  const [activeTab, setActiveTab] = useState('Datos');
  const [dataState, setDataState] = useState({ rows: [], columns: [], total: 0 });
  const [columns, setColumns] = useState([]);
  const [indexes, setIndexes] = useState([]);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async (off = 0) => {
    setLoading(true);
    const res = await window.electronAPI.dbTableData(connId, database, table, LIMIT, off);
    setLoading(false);
    if (res.ok) setDataState({ rows: res.rows, columns: res.columns, total: res.total });
    setOffset(off);
  }, [connId, database, table]);

  const loadColumns = useCallback(async () => {
    const res = await window.electronAPI.dbGetColumns(connId, database, table);
    if (res.ok) setColumns(res.data);
  }, [connId, database, table]);

  const loadIndexes = useCallback(async () => {
    const res = await window.electronAPI.dbGetIndexes(connId, database, table);
    if (res.ok) setIndexes(res.data);
  }, [connId, database, table]);

  useEffect(() => { loadData(0); loadColumns(); loadIndexes(); }, [loadData, loadColumns, loadIndexes]);

  const page = Math.floor(offset / LIMIT) + 1;
  const totalPages = Math.ceil(dataState.total / LIMIT);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Sub-tabs */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 0, borderBottom: '1px solid var(--border)', background: 'var(--bg-base)', paddingLeft: 12, flexShrink: 0 }}>
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            style={{ padding: '8px 14px', fontSize: 12, background: 'none', color: activeTab === t ? 'var(--accent)' : 'var(--text-muted)', borderBottom: `2px solid ${activeTab === t ? 'var(--accent)' : 'transparent'}`, cursor: 'pointer', fontWeight: activeTab === t ? 600 : 400, transition: 'all 0.12s' }}
          >{t}</button>
        ))}

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, paddingRight: 12 }}>
          {activeTab === 'Datos' && (
            <>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{dataState.total.toLocaleString()} filas totales</span>
              <button onClick={() => loadData(offset)} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 8px', borderRadius: 5, background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-secondary)', fontSize: 11, cursor: 'pointer' }}>
                <RefreshCw size={11} className={loading ? 'animate-spin' : ''} /> Actualizar
              </button>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {activeTab === 'Datos' && (
          loading && dataState.rows.length === 0
            ? <LoadingState />
            : <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <ResultsGrid columns={dataState.columns} rows={dataState.rows} />
                </div>
                {totalPages > 1 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', borderTop: '1px solid var(--border)', background: 'var(--bg-base)', fontSize: 12, flexShrink: 0 }}>
                    <button onClick={() => loadData(Math.max(0, offset - LIMIT))} disabled={offset === 0} style={pagBtnStyle(offset === 0)}><ChevronLeft size={12} /> Anterior</button>
                    <span style={{ color: 'var(--text-secondary)' }}>Página {page} / {totalPages}</span>
                    <button onClick={() => loadData(offset + LIMIT)} disabled={page >= totalPages} style={pagBtnStyle(page >= totalPages)}>Siguiente <ChevronRight size={12} /></button>
                  </div>
                )}
              </div>
        )}

        {activeTab === 'Columnas' && (
          <div style={{ overflow: 'auto', height: '100%' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#0d0f1a' }}>
                  {['Columna', 'Tipo', 'Nulo', 'Clave', 'Default', 'Extra', 'Comentario'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', borderBottom: '2px solid var(--border)', color: 'var(--text-muted)', fontWeight: 600, textAlign: 'left', whiteSpace: 'nowrap', fontSize: 11 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {columns.map((col, i) => (
                  <tr key={i} style={{ background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.012)' }}>
                    <td style={cellStyle}><span style={{ color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace', fontWeight: 500 }}>{col.Field}</span></td>
                    <td style={cellStyle}><span style={{ color: 'var(--cyan)', fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}>{col.Type}</span></td>
                    <td style={cellStyle}><Badge ok={col.Null === 'YES'}>{col.Null}</Badge></td>
                    <td style={cellStyle}>{col.Key ? <KeyBadge k={col.Key} /> : null}</td>
                    <td style={cellStyle}><span style={{ color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}>{col.Default ?? <span style={{ opacity: 0.4 }}>NULL</span>}</span></td>
                    <td style={cellStyle}><span style={{ color: 'var(--yellow)', fontSize: 11 }}>{col.Extra}</span></td>
                    <td style={cellStyle}><span style={{ color: 'var(--text-muted)' }}>{col.Comment}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'Índices' && (
          <div style={{ overflow: 'auto', height: '100%' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#0d0f1a' }}>
                  {['Nombre', 'Columna', 'Único', 'Tipo', 'Cardinalidad', 'Collation'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', borderBottom: '2px solid var(--border)', color: 'var(--text-muted)', fontWeight: 600, textAlign: 'left', fontSize: 11 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {indexes.map((idx, i) => (
                  <tr key={i} style={{ background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.012)' }}>
                    <td style={cellStyle}><span style={{ color: idx.Key_name === 'PRIMARY' ? 'var(--yellow)' : 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace', fontWeight: 500 }}>{idx.Key_name}</span></td>
                    <td style={cellStyle}><span style={{ fontFamily: 'JetBrains Mono, monospace' }}>{idx.Column_name}</span></td>
                    <td style={cellStyle}><Badge ok={idx.Non_unique === 0}>{idx.Non_unique === 0 ? 'SÍ' : 'NO'}</Badge></td>
                    <td style={cellStyle}><span style={{ color: 'var(--cyan)', fontSize: 11 }}>{idx.Index_type}</span></td>
                    <td style={cellStyle}><span style={{ color: 'var(--purple)', fontFamily: 'JetBrains Mono, monospace' }}>{idx.Cardinality}</span></td>
                    <td style={cellStyle}><span style={{ color: 'var(--text-muted)', fontSize: 11 }}>{idx.Collation}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'Info' && (
          <div style={{ padding: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
            <InfoCard label="Tabla" value={table} />
            <InfoCard label="Base de datos" value={database} />
            <InfoCard label="Total de columnas" value={columns.length} />
            <InfoCard label="Total de filas (aprox.)" value={dataState.total.toLocaleString()} />
            <InfoCard label="Claves primarias" value={columns.filter(c => c.Key === 'PRI').map(c => c.Field).join(', ') || 'Ninguna'} />
            <InfoCard label="Auto Increment" value={columns.filter(c => c.Extra.includes('auto_increment')).map(c => c.Field).join(', ') || 'Ninguna'} />
            <InfoCard label="Índices" value={[...new Set(indexes.map(i => i.Key_name))].length} />
          </div>
        )}
      </div>
    </div>
  );
}

const cellStyle = { padding: '6px 12px', borderBottom: '1px solid var(--border)' };

const pagBtnStyle = (disabled) => ({
  display: 'flex', alignItems: 'center', gap: 5,
  padding: '4px 10px', borderRadius: 5, background: disabled ? 'transparent' : 'var(--bg-card)',
  border: '1px solid var(--border)', color: disabled ? 'var(--text-muted)' : 'var(--text-secondary)',
  fontSize: 11, cursor: disabled ? 'not-allowed' : 'pointer',
});

function Badge({ ok, children }) {
  return <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 6px', borderRadius: 4, background: ok ? 'var(--green-dim)' : 'var(--red-dim)', color: ok ? 'var(--green)' : 'var(--red)' }}>{children}</span>;
}

function KeyBadge({ k }) {
  const map = { PRI: ['var(--yellow)', 'PRIMARY'], UNI: ['var(--purple)', 'UNIQUE'], MUL: ['var(--cyan)', 'INDEX'] };
  const [color, label] = map[k] || ['var(--text-muted)', k];
  return <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 6px', borderRadius: 4, background: 'rgba(255,255,255,0.07)', color }}>{label}</span>;
}

function InfoCard({ label, value }) {
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '12px 14px' }}>
      <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace' }}>{value}</div>
    </div>
  );
}

function LoadingState() {
  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: 'var(--text-muted)' }}>
      <span style={{ display: 'inline-block', width: 16, height: 16, border: '2px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      Cargando datos…
    </div>
  );
}
