import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Loader, AlertCircle, ZoomIn, ZoomOut, Maximize2, Info,
  Pencil, Eraser, Trash2, MousePointer, Minus, Square, Circle,
  Type, Undo2
} from 'lucide-react';

const TABLE_W = 220;
const ROW_H = 24;
const HEADER_H = 34;
const TABLE_PAD = 16;
const COL_LIMIT = 20;

const DRAW_COLORS = [
  '#ffffff', '#f87171', '#fbbf24', '#4ade80',
  '#22d3ee', '#a78bfa', '#6c8bef', '#fb923c',
];

function tableHeight(cols) {
  return HEADER_H + Math.min(cols.length, COL_LIMIT) * ROW_H + 8;
}

function layoutTables(tables) {
  const COLS = Math.min(4, Math.ceil(Math.sqrt(tables.length)));
  const GAP_X = 80;
  const GAP_Y = 60;
  const positions = {};
  tables.forEach((t, i) => {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    positions[t.name] = {
      x: TABLE_PAD + col * (TABLE_W + GAP_X),
      y: TABLE_PAD + row * (360 + GAP_Y),
    };
  });
  return positions;
}

export default function ErdTab({ tab }) {
  const { connId, database } = tab;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [positions, setPositions] = useState({});
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(null);
  const [hoverTable, setHoverTable] = useState(null);

  // Drawing state — UI controls use React state, actual drawing uses refs
  const [drawMode, setDrawMode] = useState(false);
  const [drawTool, setDrawTool] = useState('pencil');
  const [drawColor, setDrawColor] = useState('#ffffff');
  const [drawSize, setDrawSize] = useState(3);
  const [strokeCount, setStrokeCount] = useState(0); // just for UI counter + undo trigger

  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  // All committed strokes live in a ref so drawing handlers never go stale
  const strokesRef = useRef([]);
  const isDrawingRef = useRef(false);
  const currentStrokeRef = useRef(null);
  // Keep latest tool/color/size accessible inside event handlers without re-creating them
  const toolRef = useRef({ tool: 'pencil', color: '#ffffff', size: 3 });
  useEffect(() => { toolRef.current = { tool: drawTool, color: drawColor, size: drawSize }; }, [drawTool, drawColor, drawSize]);

  // ── Helpers ────────────────────────────────────────────────────────────────
  const getCtx = () => canvasRef.current?.getContext('2d');
  const getPos = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const redrawAll = useCallback((extraStroke = null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    [...strokesRef.current, extraStroke].filter(Boolean).forEach(s => drawStroke(ctx, s));
  }, []);

  // ── Load ERD data ──────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      setLoading(true);
      const res = await window.electronAPI.dbGetErd(connId, database);
      setLoading(false);
      if (!res.ok) { setError(res.error); return; }
      setData(res);
      const pos = layoutTables(res.tables);
      setPositions(pos);
      const COLS = Math.min(4, Math.ceil(Math.sqrt(res.tables.length)));
      const totalW = COLS * (TABLE_W + 80) + 32;
      const svgW = containerRef.current?.clientWidth || 900;
      const fitZoom = Math.min(0.9, svgW / totalW);
      setZoom(Math.max(0.3, fitZoom));
    })();
  }, [connId, database]);

  // ── Resize canvas ──────────────────────────────────────────────────────────
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (!canvasRef.current) return;
      canvasRef.current.width = el.clientWidth;
      canvasRef.current.height = el.clientHeight;
      redrawAll();
    });
    ro.observe(el);
    if (canvasRef.current) {
      canvasRef.current.width = el.clientWidth;
      canvasRef.current.height = el.clientHeight;
    }
    return () => ro.disconnect();
  }, [redrawAll]);

  // ── ERD pan/drag ───────────────────────────────────────────────────────────
  const onErdMouseDown = useCallback((e) => {
    if (drawMode || e.button !== 0) return;
    if (e.target.dataset.table) {
      const name = e.target.dataset.table;
      const pos = positions[name];
      setDragging({ type: 'table', name, startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y });
    } else {
      setDragging({ type: 'pan', startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y });
    }
    e.preventDefault();
  }, [drawMode, positions, pan]);

  const onErdMouseMove = useCallback((e) => {
    if (!dragging) return;
    const dx = (e.clientX - dragging.startX) / zoom;
    const dy = (e.clientY - dragging.startY) / zoom;
    if (dragging.type === 'pan') {
      setPan({ x: dragging.origX + dx * zoom, y: dragging.origY + dy * zoom });
    } else {
      setPositions(p => ({ ...p, [dragging.name]: { x: dragging.origX + dx, y: dragging.origY + dy } }));
    }
  }, [dragging, zoom]);

  const onErdMouseUp = useCallback(() => setDragging(null), []);

  const onWheel = useCallback((e) => {
    e.preventDefault();
    setZoom(z => Math.max(0.2, Math.min(2.5, z * (e.deltaY < 0 ? 1.1 : 0.9))));
  }, []);

  // ── Drawing handlers — fully imperative, no state updates during draw ──────
  const onDrawStart = useCallback((e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const pos = getPos(e);
    const { tool, color, size } = toolRef.current;
    isDrawingRef.current = true;
    currentStrokeRef.current = {
      tool,
      color: tool === 'eraser' ? null : color,
      size: tool === 'eraser' ? size * 6 : size,
      points: [pos],
      x1: pos.x, y1: pos.y, x2: pos.x, y2: pos.y,
    };
    // For pencil/eraser start the path immediately
    if (tool === 'pencil' || tool === 'eraser') {
      const ctx = getCtx();
      if (!ctx) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = size > 4 ? 4 : 0;
      }
      ctx.lineWidth = currentStrokeRef.current.size;
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.restore();
    }
  }, []);

  const onDrawMove = useCallback((e) => {
    if (!isDrawingRef.current || !currentStrokeRef.current) return;
    const pos = getPos(e);
    const s = currentStrokeRef.current;
    s.x2 = pos.x;
    s.y2 = pos.y;
    const ctx = getCtx();
    if (!ctx) return;

    if (s.tool === 'pencil' || s.tool === 'eraser') {
      // Incremental draw — just extend the path
      const prev = s.points[s.points.length - 1];
      s.points.push(pos);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = s.size;
      if (s.tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = s.size > 4 ? 4 : 0;
      }
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      ctx.restore();
    } else {
      // For shapes, redraw all committed + current preview
      redrawAll(s);
    }
  }, [redrawAll]);

  const onDrawEnd = useCallback((e) => {
    if (!isDrawingRef.current || !currentStrokeRef.current) return;
    isDrawingRef.current = false;
    const s = { ...currentStrokeRef.current };
    currentStrokeRef.current = null;

    if (s.tool === 'text') {
      const text = window.prompt('Texto:');
      if (text) {
        const stroke = { ...s, text };
        strokesRef.current = [...strokesRef.current, stroke];
        redrawAll();
        setStrokeCount(strokesRef.current.length);
      }
    } else {
      strokesRef.current = [...strokesRef.current, s];
      // For shapes, do a final clean redraw; pencil/eraser are already on canvas
      if (s.tool !== 'pencil' && s.tool !== 'eraser') redrawAll();
      setStrokeCount(strokesRef.current.length);
    }
  }, [redrawAll]);

  const undo = () => {
    strokesRef.current = strokesRef.current.slice(0, -1);
    redrawAll();
    setStrokeCount(strokesRef.current.length);
  };

  const clearCanvas = () => {
    strokesRef.current = [];
    redrawAll();
    setStrokeCount(0);
  };

  const resetView = () => {
    if (!data) return;
    const pos = layoutTables(data.tables);
    setPositions(pos);
    const COLS = Math.min(4, Math.ceil(Math.sqrt(data.tables.length)));
    const totalW = COLS * (TABLE_W + 80) + 32;
    const svgW = containerRef.current?.clientWidth || 900;
    const fitZoom = Math.min(0.9, svgW / totalW);
    setZoom(Math.max(0.3, fitZoom));
    setPan({ x: 0, y: 0 });
  };

  if (loading) return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, color: 'var(--text-muted)' }}>
      <Loader size={18} className="animate-spin" color="var(--accent)" />
      <span>Generando diagrama ERD para <strong style={{ color: 'var(--text-secondary)' }}>{database}</strong>…</span>
    </div>
  );

  if (error) return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderRadius: 8, background: 'var(--red-dim)', color: 'var(--red)', fontSize: 13 }}>
        <AlertCircle size={15} /> {error}
      </div>
    </div>
  );

  if (!data) return null;

  const { tables, fks } = data;

  const fkMap = {};
  fks.forEach(fk => {
    if (!fkMap[fk.fromTable]) fkMap[fk.fromTable] = {};
    fkMap[fk.fromTable][fk.fromCol] = { toTable: fk.toTable, toCol: fk.toCol };
  });

  const relatedTables = hoverTable
    ? new Set([hoverTable, ...fks.filter(f => f.fromTable === hoverTable || f.toTable === hoverTable).flatMap(f => [f.fromTable, f.toTable])])
    : null;

  const canvasCursor =
    drawTool === 'eraser' ? 'cell' :
    drawTool === 'text' ? 'text' : 'crosshair';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* ── Toolbar ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 14px', borderBottom: '1px solid var(--border)', background: 'var(--bg-base)', flexShrink: 0, flexWrap: 'wrap' }}>
        {/* Title */}
        <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>
          ERD · <span style={{ color: 'var(--accent)' }}>{database}</span>
        </span>
        <span style={{ fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-card)', padding: '2px 8px', borderRadius: 10, border: '1px solid var(--border)' }}>
          {tables.length} tablas · {fks.length} relaciones
        </span>

        <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 4px' }} />

        {/* Mode toggle */}
        <ModeBtn active={!drawMode} onClick={() => setDrawMode(false)} title="Modo navegación">
          <MousePointer size={13} />
        </ModeBtn>
        <ModeBtn active={drawMode} onClick={() => setDrawMode(true)} title="Modo pizarra" accent>
          <Pencil size={13} />
          {drawMode && <span style={{ fontSize: 11, marginLeft: 4, fontWeight: 600 }}>Pizarra</span>}
        </ModeBtn>

        {/* Drawing tools — only when drawMode */}
        {drawMode && (
          <>
            <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 2px' }} />

            {[
              { id: 'pencil', icon: <Pencil size={13} />, title: 'Lápiz' },
              { id: 'eraser', icon: <Eraser size={13} />, title: 'Borrador' },
              { id: 'line',   icon: <Minus size={13} />,  title: 'Línea recta' },
              { id: 'rect',   icon: <Square size={13} />, title: 'Rectángulo' },
              { id: 'circle', icon: <Circle size={13} />, title: 'Círculo/Elipse' },
              { id: 'text',   icon: <Type size={13} />,   title: 'Texto' },
            ].map(t => (
              <ModeBtn key={t.id} active={drawTool === t.id} onClick={() => setDrawTool(t.id)} title={t.title}>
                {t.icon}
              </ModeBtn>
            ))}

            <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 2px' }} />

            {/* Color palette */}
            {DRAW_COLORS.map(c => (
              <button
                key={c}
                onClick={() => { setDrawColor(c); setDrawTool(t => t === 'eraser' ? 'pencil' : t); }}
                title={c}
                style={{
                  width: 18, height: 18, borderRadius: '50%', background: c, border: 'none', cursor: 'pointer',
                  outline: drawColor === c && drawTool !== 'eraser' ? `2px solid #fff` : '2px solid transparent',
                  outlineOffset: 1, transition: 'outline 0.1s', flexShrink: 0,
                }}
              />
            ))}

            <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 2px' }} />

            {/* Size slider */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Grosor</span>
              <input type="range" min={1} max={12} value={drawSize} onChange={e => setDrawSize(+e.target.value)}
                style={{ width: 70, accentColor: 'var(--accent)', cursor: 'pointer' }} />
              <span style={{ fontSize: 11, color: 'var(--text-muted)', width: 14 }}>{drawSize}</span>
            </div>

            <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 2px' }} />

            {/* Undo / Clear */}
            <ModeBtn onClick={undo} title="Deshacer (último trazo)" disabled={strokeCount === 0}>
              <Undo2 size={13} />
            </ModeBtn>
            <ModeBtn onClick={clearCanvas} title="Limpiar pizarra" disabled={strokeCount === 0}>
              <Trash2 size={13} />
            </ModeBtn>

            {strokeCount > 0 && (
              <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{strokeCount} trazos</span>
            )}
          </>
        )}

        {/* Zoom controls — right side */}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
          {!drawMode && <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{Math.round(zoom * 100)}%</span>}
          <ZoomBtn onClick={() => setZoom(z => Math.min(2.5, z + 0.1))}><ZoomIn size={13} /></ZoomBtn>
          <ZoomBtn onClick={() => setZoom(z => Math.max(0.2, z - 0.1))}><ZoomOut size={13} /></ZoomBtn>
          <ZoomBtn onClick={resetView} title="Restablecer vista"><Maximize2 size={13} /></ZoomBtn>
        </div>

        {!drawMode && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--text-muted)', marginLeft: 4 }}>
            <Info size={11} /> Arrastra tablas · Scroll zoom · Hover relaciones
          </div>
        )}
      </div>

      {/* ── Canvas area ── */}
      <div
        ref={containerRef}
        style={{ flex: 1, overflow: 'hidden', background: 'var(--bg-base)', position: 'relative',
          cursor: drawMode ? canvasCursor : (dragging?.type === 'pan' ? 'grabbing' : 'grab'),
        }}
        onWheel={onWheel}
      >
        {/* Dot grid */}
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          <defs>
            <pattern id="dots" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="1" fill="rgba(255,255,255,0.04)" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dots)" />
        </svg>

        {/* ERD SVG */}
        <svg
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: drawMode ? 'none' : 'auto' }}
          onMouseDown={onErdMouseDown}
          onMouseMove={onErdMouseMove}
          onMouseUp={onErdMouseUp}
          onMouseLeave={onErdMouseUp}
        >
          <g transform={`translate(${pan.x},${pan.y}) scale(${zoom})`}>
            {/* FK lines */}
            {fks.map((fk, i) => {
              const from = positions[fk.fromTable];
              const to = positions[fk.toTable];
              if (!from || !to || fk.fromTable === fk.toTable) return null;
              const fromColIdx = tables.find(t => t.name === fk.fromTable)?.columns.findIndex(c => c.COLUMN_NAME === fk.fromCol) ?? 0;
              const toColIdx = tables.find(t => t.name === fk.toTable)?.columns.findIndex(c => c.COLUMN_NAME === fk.toCol) ?? 0;
              const x1 = from.x + TABLE_W;
              const y1 = from.y + HEADER_H + Math.min(fromColIdx, COL_LIMIT - 1) * ROW_H + ROW_H / 2;
              const x2 = to.x;
              const y2 = to.y + HEADER_H + Math.min(toColIdx, COL_LIMIT - 1) * ROW_H + ROW_H / 2;
              const isHighlighted = hoverTable && (fk.fromTable === hoverTable || fk.toTable === hoverTable);
              const isDimmed = hoverTable && !isHighlighted;
              const mx = (x1 + x2) / 2;
              return (
                <g key={i} style={{ opacity: isDimmed ? 0.08 : isHighlighted ? 1 : 0.35, transition: 'opacity 0.2s' }}>
                  <path d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`} fill="none"
                    stroke={isHighlighted ? 'var(--accent)' : 'var(--border-light)'}
                    strokeWidth={isHighlighted ? 2 : 1.5} strokeDasharray={isHighlighted ? 'none' : '4,3'} />
                  <polygon points={`${x2},${y2} ${x2 - 8},${y2 - 4} ${x2 - 8},${y2 + 4}`} fill={isHighlighted ? 'var(--accent)' : 'var(--border-light)'} />
                  <circle cx={x1} cy={y1} r={3} fill={isHighlighted ? 'var(--accent)' : 'var(--border-light)'} />
                </g>
              );
            })}

            {/* Tables */}
            {tables.map(table => {
              const pos = positions[table.name];
              if (!pos) return null;
              const h = tableHeight(table.columns);
              const isHover = hoverTable === table.name;
              const isDimmed = hoverTable && relatedTables && !relatedTables.has(table.name);
              const hasFk = fks.some(f => f.fromTable === table.name || f.toTable === table.name);
              return (
                <g key={table.name} transform={`translate(${pos.x},${pos.y})`}
                  style={{ opacity: isDimmed ? 0.2 : 1, transition: 'opacity 0.2s', cursor: 'move' }}
                  onMouseEnter={() => !drawMode && setHoverTable(table.name)}
                  onMouseLeave={() => setHoverTable(null)}
                  data-table={table.name}>
                  <rect x={3} y={3} width={TABLE_W} height={h} rx={8} fill="rgba(0,0,0,0.4)" />
                  <rect x={0} y={0} width={TABLE_W} height={h} rx={8} fill={isHover ? '#1e2235' : '#161920'}
                    stroke={isHover ? 'var(--accent)' : hasFk ? 'var(--border-light)' : 'var(--border)'}
                    strokeWidth={isHover ? 1.5 : 1} data-table={table.name} />
                  <rect x={0} y={0} width={TABLE_W} height={HEADER_H} rx={8} fill={isHover ? '#252a3d' : '#1c1f2e'} data-table={table.name} />
                  <rect x={0} y={HEADER_H - 8} width={TABLE_W} height={8} fill={isHover ? '#252a3d' : '#1c1f2e'} data-table={table.name} />
                  <text x={12} y={22} fontFamily="JetBrains Mono, monospace" fontSize={12} fontWeight="700" fill={isHover ? 'var(--accent)' : 'var(--text-primary)'} data-table={table.name}>
                    {table.name.length > 22 ? table.name.slice(0, 21) + '…' : table.name}
                  </text>
                  <text x={12} y={31} fontFamily="Inter, sans-serif" fontSize={9} fill="var(--text-muted)" data-table={table.name}>
                    {table.columns.length} columnas{fks.filter(f => f.fromTable === table.name).length > 0 ? ` · ${fks.filter(f => f.fromTable === table.name).length} FK` : ''}
                  </text>
                  <line x1={0} y1={HEADER_H} x2={TABLE_W} y2={HEADER_H} stroke="var(--border)" strokeWidth={1} />
                  {table.columns.slice(0, COL_LIMIT).map((col, i) => {
                    const y = HEADER_H + i * ROW_H + 4;
                    const isPK = col.COLUMN_KEY === 'PRI';
                    const isFK = fkMap[table.name]?.[col.COLUMN_NAME];
                    const colColor = isPK ? 'var(--yellow)' : isFK ? 'var(--accent)' : 'var(--text-secondary)';
                    return (
                      <g key={col.COLUMN_NAME}>
                        {isPK && <text x={8} y={y + 13} fontSize={10} fill="var(--yellow)">🔑</text>}
                        {isFK && !isPK && <text x={8} y={y + 13} fontSize={10} fill="var(--accent)">🔗</text>}
                        <text x={isPK || isFK ? 24 : 12} y={y + 13} fontFamily="JetBrains Mono, monospace" fontSize={11} fontWeight={isPK ? '600' : '400'} fill={colColor}>
                          {col.COLUMN_NAME.length > 18 ? col.COLUMN_NAME.slice(0, 17) + '…' : col.COLUMN_NAME}
                        </text>
                        <text x={TABLE_W - 6} y={y + 13} textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize={9} fill="var(--text-muted)">
                          {col.DATA_TYPE}{col.IS_NULLABLE === 'YES' ? '?' : ''}
                        </text>
                        {i < table.columns.slice(0, COL_LIMIT).length - 1 && (
                          <line x1={0} y1={HEADER_H + (i + 1) * ROW_H} x2={TABLE_W} y2={HEADER_H + (i + 1) * ROW_H} stroke="rgba(255,255,255,0.04)" strokeWidth={1} />
                        )}
                      </g>
                    );
                  })}
                  {table.columns.length > COL_LIMIT && (
                    <text x={12} y={HEADER_H + COL_LIMIT * ROW_H + 2} fontFamily="Inter, sans-serif" fontSize={10} fill="var(--text-muted)" fontStyle="italic">
                      +{table.columns.length - COL_LIMIT} más…
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Drawing canvas — on top */}
        <canvas
          ref={canvasRef}
          style={{
            position: 'absolute', inset: 0,
            pointerEvents: drawMode ? 'auto' : 'none',
            cursor: drawMode ? canvasCursor : 'default',
            opacity: 1,
          }}
          onMouseDown={onDrawStart}
          onMouseMove={onDrawMove}
          onMouseUp={onDrawEnd}
          onMouseLeave={onDrawEnd}
        />

        {/* Draw mode hint */}
        {drawMode && (
          <div style={{
            position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)',
            background: 'rgba(15,17,23,0.85)', border: '1px solid var(--border-light)',
            borderRadius: 20, padding: '5px 14px', fontSize: 11, color: 'var(--text-muted)',
            backdropFilter: 'blur(6px)', pointerEvents: 'none',
          }}>
            🖊 Modo pizarra activo · cambia a <strong style={{ color: 'var(--text-secondary)' }}>Navegación</strong> para mover tablas
          </div>
        )}
      </div>
    </div>
  );
}

// ── Canvas drawing logic ───────────────────────────────────────────────────────
function drawStroke(ctx, s) {
  if (!s || s.points.length === 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (s.tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.lineWidth = s.size;
    ctx.beginPath();
    s.points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.stroke();
  } else if (s.tool === 'pencil') {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.size;
    ctx.shadowColor = s.color;
    ctx.shadowBlur = s.size > 4 ? 4 : 0;
    ctx.beginPath();
    s.points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.stroke();
  } else if (s.tool === 'line') {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.size;
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
    // Arrow head
    const angle = Math.atan2(s.y2 - s.y1, s.x2 - s.x1);
    const aLen = 12;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(s.x2, s.y2);
    ctx.lineTo(s.x2 - aLen * Math.cos(angle - 0.4), s.y2 - aLen * Math.sin(angle - 0.4));
    ctx.lineTo(s.x2 - aLen * Math.cos(angle + 0.4), s.y2 - aLen * Math.sin(angle + 0.4));
    ctx.closePath();
    ctx.fill();
  } else if (s.tool === 'rect') {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.size;
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 4;
    ctx.strokeRect(s.x1, s.y1, s.x2 - s.x1, s.y2 - s.y1);
    ctx.fillStyle = s.color.replace(')', ',0.07)').replace('rgb', 'rgba').replace('##', '#');
    // simple transparent fill
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x1, s.y1, s.x2 - s.x1, s.y2 - s.y1);
    ctx.restore();
  } else if (s.tool === 'circle') {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.size;
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 4;
    const rx = Math.abs(s.x2 - s.x1) / 2;
    const ry = Math.abs(s.y2 - s.y1) / 2;
    const cx = (s.x1 + s.x2) / 2;
    const cy = (s.y1 + s.y2) / 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = s.color;
    ctx.fill();
    ctx.restore();
  } else if (s.tool === 'text' && s.text) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = s.color;
    ctx.font = `${Math.max(14, s.size * 3)}px Inter, sans-serif`;
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 6;
    ctx.fillText(s.text, s.x1, s.y1);
  }
  ctx.restore();
}

// ── Small reusable buttons ─────────────────────────────────────────────────────
function ModeBtn({ children, active, onClick, title, accent, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      style={{
        display: 'flex', alignItems: 'center', padding: '4px 8px', borderRadius: 6,
        background: active ? (accent ? 'rgba(108,139,239,0.2)' : 'var(--bg-active)') : 'transparent',
        border: `1px solid ${active ? (accent ? 'rgba(108,139,239,0.4)' : 'var(--border-light)') : 'transparent'}`,
        color: active ? (accent ? 'var(--accent)' : 'var(--text-primary)') : disabled ? 'var(--text-muted)' : 'var(--text-secondary)',
        cursor: disabled ? 'not-allowed' : 'pointer', transition: 'all 0.12s', opacity: disabled ? 0.4 : 1,
      }}
      onMouseEnter={e => { if (!disabled && !active) { e.currentTarget.style.background = 'var(--bg-hover)'; e.currentTarget.style.color = 'var(--text-primary)'; } }}
      onMouseLeave={e => { if (!disabled && !active) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-secondary)'; } }}
    >{children}</button>
  );
}

function ZoomBtn({ children, onClick, title }) {
  return (
    <button onClick={onClick} title={title}
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 6, background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-secondary)', cursor: 'pointer', transition: 'all 0.15s' }}
      onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-hover)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
      onMouseLeave={e => { e.currentTarget.style.background = 'var(--bg-card)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
    >{children}</button>
  );
}
