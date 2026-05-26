import React, { useState, useCallback, useRef } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { sql } from '@codemirror/lang-sql';
import { oneDark } from '@codemirror/theme-one-dark';
import { keymap } from '@codemirror/view';
import { Prec } from '@codemirror/state';
import {
  Play, Download, Copy, Clock, CheckCircle, AlertCircle,
  Columns, History, Database, Wand2
} from 'lucide-react';
import ResultsGrid from './ResultsGrid';
import HistoryPanel from './HistoryPanel';
import { useQueryHistory } from '../hooks/useQueryHistory';
import { useTheme } from '../ThemeContext';

const DEFAULT_SQL = '-- Escribe tu consulta SQL aquí\nSELECT 1;';

function Pane({ paneId, connections, defaultDb, onHistoryEntry }) {
  const [code, setCode] = useState(DEFAULT_SQL);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedDb, setSelectedDb] = useState(defaultDb || '');
  const [ranSelection, setRanSelection] = useState(false); // indicator
  const { theme } = useTheme();

  // Ref to the CodeMirror EditorView — lets us read the current selection
  const editorViewRef = useRef(null);

  const conn = connections[0];

  // Returns selected text if any, otherwise full editor content
  const getSqlToRun = useCallback(() => {
    const view = editorViewRef.current;
    if (view) {
      const sel = view.state.selection.main;
      if (!sel.empty) {
        const selected = view.state.sliceDoc(sel.from, sel.to).trim();
        if (selected) return { sql: selected, isSelection: true };
      }
    }
    return { sql: code.trim(), isSelection: false };
  }, [code]);

  const run = useCallback(async () => {
    if (!conn || loading) return;
    const { sql: sqlToRun, isSelection } = getSqlToRun();
    if (!sqlToRun) return;
    setLoading(true);
    setResult(null);
    setRanSelection(isSelection);
    const res = await window.electronAPI.dbQuery(conn.id, sqlToRun, selectedDb || undefined);
    setLoading(false);
    setResult(res);
    onHistoryEntry({
      sql: sqlToRun,
      database: selectedDb || null,
      ok: res.ok,
      elapsed: res.elapsed,
      rowCount: res.rowCount ?? null,
      error: res.error ?? null,
    });
  }, [conn, getSqlToRun, selectedDb, loading, onHistoryEntry]);

  // Ctrl+Enter from the wrapper div (catches events outside CodeMirror too)
  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
  };

  // CodeMirror keymap extension so Enter works even when editor is focused
  const runExtension = React.useMemo(() => {
    return Prec.highest(keymap.of([{
      key: 'Ctrl-Enter',
      mac: 'Cmd-Enter',
      run: () => { run(); return true; },
    }]));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  const exportCSV = () => {
    if (!result?.rows) return;
    const cols = result.columns.map(c => c.name);
    const rows = result.rows.map(r => cols.map(c => {
      const v = r[c]; if (v === null || v === undefined) return '';
      const s = String(v);
      return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(','));
    const csv = [cols.join(','), ...rows].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'resultado.csv'; a.click();
  };

  const copyResults = () => {
    if (!result?.rows) return;
    const cols = result.columns.map(c => c.name);
    navigator.clipboard.writeText([cols.join('\t'), ...result.rows.map(r => cols.map(c => r[c] ?? '').join('\t'))].join('\n'));
  };

  const formatSQL = () => {
    // Basic formatter: uppercase keywords, newlines after clauses
    const keywords = ['SELECT','FROM','WHERE','JOIN','LEFT JOIN','RIGHT JOIN','INNER JOIN','OUTER JOIN','ON','GROUP BY','ORDER BY','HAVING','LIMIT','OFFSET','INSERT INTO','VALUES','UPDATE','SET','DELETE FROM','CREATE TABLE','ALTER TABLE','DROP TABLE','UNION','UNION ALL','AND','OR'];
    let out = code.trim();
    keywords.forEach(k => {
      out = out.replace(new RegExp(`\\b${k}\\b`, 'gi'), `\n${k}`);
    });
    out = out.split('\n').map(l => l.trim()).filter(Boolean).join('\n');
    setCode(out);
  };

  return (
    <div onKeyDown={handleKeyDown} style={{ display: 'flex', flexDirection: 'column', height: '100%', flex: 1, minWidth: 0, overflow: 'hidden' }}>
      {/* Toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 10px', borderBottom: '1px solid var(--border)', background: 'var(--bg-base)', flexShrink: 0 }}>
        <button
          onClick={run}
          disabled={loading || !conn}
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 13px', borderRadius: 6, background: loading || !conn ? 'var(--bg-hover)' : 'var(--accent)', color: loading || !conn ? 'var(--text-muted)' : '#fff', fontSize: 12, fontWeight: 600, cursor: loading || !conn ? 'not-allowed' : 'pointer', transition: 'all 0.15s', flexShrink: 0 }}
          onMouseEnter={e => { if (conn && !loading) e.currentTarget.style.background = 'var(--accent-hover)'; }}
          onMouseLeave={e => { if (conn && !loading) e.currentTarget.style.background = 'var(--accent)'; }}
        >
          {loading
            ? <><Spinner /> Ejecutando…</>
            : <><Play size={12} /> Ejecutar</>}
        </button>
        <span style={{ fontSize: 10, color: 'var(--text-muted)', background: 'var(--bg-card)', borderRadius: 4, padding: '2px 6px', border: '1px solid var(--border)' }}>Ctrl+↵</span>

        <ToolBtn icon={<Wand2 size={11} />} label="Formatear" onClick={formatSQL} />

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 6, padding: '4px 9px' }}>
            <Database size={11} color="var(--text-muted)" />
            <input value={selectedDb} onChange={e => setSelectedDb(e.target.value)} placeholder="base_de_datos"
              style={{ background: 'none', color: 'var(--text-secondary)', fontSize: 11, width: 110 }} />
          </div>
          {result?.ok && result.type === 'select' && (
            <>
              <ToolBtn icon={<Copy size={11} />} label="Copiar" onClick={copyResults} />
              <ToolBtn icon={<Download size={11} />} label="CSV" onClick={exportCSV} />
            </>
          )}
        </div>
      </div>

      {/* Editor */}
      <div style={{ flexShrink: 0, borderBottom: '1px solid var(--border)' }}>
        <CodeMirror
          value={code}
          height="160px"
          theme={oneDark}
          extensions={[sql(), runExtension]}
          onChange={setCode}
          onCreateEditor={(view) => { editorViewRef.current = view; }}
          style={{ fontSize: 12 }}
          basicSetup={{ lineNumbers: true, foldGutter: true, highlightActiveLine: true, autocompletion: true }}
        />
      </div>

      {/* Results */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {!result && !loading && (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 12, gap: 8 }}>
            <Play size={13} style={{ opacity: 0.3 }} /> Ctrl+Enter para ejecutar
          </div>
        )}
        {loading && (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: 'var(--text-muted)' }}>
            <Spinner size={16} /> Ejecutando consulta…
          </div>
        )}
        {result && !loading && (
          <div className="animate-result" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {/* Status bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 12px', borderBottom: '1px solid var(--border)', background: 'var(--bg-base)', fontSize: 11, flexShrink: 0 }}>
              {result.ok
                ? <CheckCircle size={12} color="var(--green)" />
                : <AlertCircle size={12} color="var(--red)" />}
              {ranSelection && (
                <span style={{ fontSize: 10, background: 'var(--yellow-dim)', color: 'var(--yellow)', padding: '1px 7px', borderRadius: 8, fontWeight: 600 }}>
                  selección
                </span>
              )}
              {result.ok ? (
                result.type === 'select' ? (
                  <>
                    <span style={{ color: 'var(--green)', fontWeight: 600 }}>{result.rowCount?.toLocaleString()} filas</span>
                    <span style={{ color: 'var(--text-muted)' }}>·</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-muted)' }}><Clock size={10} /> {result.elapsed}ms</span>
                  </>
                ) : (
                  <>
                    <span style={{ color: 'var(--green)', fontWeight: 600 }}>{result.affectedRows} filas afectadas</span>
                    {result.insertId > 0 && <span style={{ color: 'var(--text-muted)' }}>· ID: {result.insertId}</span>}
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-muted)' }}><Clock size={10} /> {result.elapsed}ms</span>
                  </>
                )
              ) : (
                <span style={{ color: 'var(--red)' }}>{result.error}</span>
              )}
            </div>
            {result.ok && result.type === 'select' && <ResultsGrid columns={result.columns} rows={result.rows} />}
            {result.ok && result.type === 'mutation' && (
              <div style={{ padding: 20 }}>
                <div className="animate-fade" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderRadius: 8, background: 'var(--green-dim)', border: '1px solid rgba(74,222,128,0.2)' }}>
                  <CheckCircle size={16} color="var(--green)" />
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--green)', fontSize: 13 }}>Ejecutado exitosamente</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: 11, marginTop: 2 }}>{result.affectedRows} filas · {result.elapsed}ms{result.insertId > 0 ? ` · ID: ${result.insertId}` : ''}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function QueryTab({ tab, connections, currentUser }) {
  const [splitMode, setSplitMode] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const { history, addEntry, clearHistory, removeEntry } = useQueryHistory(currentUser?.id);

  const handleUseQuery = (entry) => {
    // When user clicks "Usar" from history, we just show the SQL —
    // The Pane component is self-contained so we signal via a shared ref trick
    // For simplicity we reload the tab with the SQL in initialSql
    // (a full implementation would use a ref/callback per pane)
  };

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      {/* Main editor area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Tab-level toolbar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 10px', borderBottom: '1px solid var(--border)', background: 'var(--titlebar-bg)', flexShrink: 0 }}>
          <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>
            {tab.database ? <><span style={{ color: 'var(--accent)' }}>{tab.database}</span></> : 'Sin DB seleccionada'}
          </span>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 5 }}>
            <IconToggleBtn
              active={splitMode}
              onClick={() => setSplitMode(s => !s)}
              title={splitMode ? 'Vista simple' : 'Split editor'}
              icon={<Columns size={13} />}
              label={splitMode ? 'Un panel' : 'Split'}
            />
            <IconToggleBtn
              active={showHistory}
              onClick={() => setShowHistory(s => !s)}
              title="Historial de consultas"
              icon={<History size={13} />}
              label={`Historial${history.length > 0 ? ` (${history.length})` : ''}`}
            />
          </div>
        </div>

        {/* Panes */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden', gap: 0 }}>
          <Pane
            paneId="a"
            connections={connections}
            defaultDb={tab.database}
            onHistoryEntry={addEntry}
          />
          {splitMode && (
            <>
              <div style={{ width: 1, background: 'var(--border)', flexShrink: 0 }} />
              <div className="animate-slide-right" style={{ flex: 1, minWidth: 0, overflow: 'hidden', display: 'flex' }}>
                <Pane
                  paneId="b"
                  connections={connections}
                  defaultDb={tab.database}
                  onHistoryEntry={addEntry}
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* History panel */}
      {showHistory && (
        <HistoryPanel
          history={history}
          onClose={() => setShowHistory(false)}
          onUseQuery={handleUseQuery}
          onClear={clearHistory}
          onRemove={removeEntry}
        />
      )}
    </div>
  );
}

// ── Small helpers ──────────────────────────────────────────────────────────────
function Spinner({ size = 12 }) {
  return (
    <span style={{
      display: 'inline-block', width: size, height: size,
      border: `2px solid rgba(255,255,255,0.2)`,
      borderTopColor: 'currentColor',
      borderRadius: '50%',
      animation: 'spin 0.8s linear infinite',
      flexShrink: 0,
    }} />
  );
}

function ToolBtn({ icon, label, onClick }) {
  return (
    <button onClick={onClick}
      style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 9px', borderRadius: 6, background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-secondary)', fontSize: 11, cursor: 'pointer', transition: 'all 0.15s' }}
      onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-hover)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
      onMouseLeave={e => { e.currentTarget.style.background = 'var(--bg-card)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
    >{icon} {label}</button>
  );
}

function IconToggleBtn({ icon, label, active, onClick, title }) {
  return (
    <button onClick={onClick} title={title}
      style={{
        display: 'flex', alignItems: 'center', gap: 5, padding: '4px 9px', borderRadius: 6,
        background: active ? 'var(--accent-dim)' : 'var(--bg-card)',
        border: `1px solid ${active ? 'rgba(108,139,239,0.3)' : 'var(--border)'}`,
        color: active ? 'var(--accent)' : 'var(--text-secondary)',
        fontSize: 11, fontWeight: active ? 600 : 400, cursor: 'pointer', transition: 'all 0.15s',
      }}
      onMouseEnter={e => { if (!active) { e.currentTarget.style.background = 'var(--bg-hover)'; e.currentTarget.style.color = 'var(--text-primary)'; } }}
      onMouseLeave={e => { if (!active) { e.currentTarget.style.background = 'var(--bg-card)'; e.currentTarget.style.color = 'var(--text-secondary)'; } }}
    >{icon} {label}</button>
  );
}
