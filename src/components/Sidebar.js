import React, { useState, useEffect, useCallback } from 'react';
import {
  Database, Table2, ChevronRight, ChevronDown, RefreshCw,
  Play, Eye, Key, List, Plus, Search, GitBranch, SearchCode
} from 'lucide-react';

const api = () => window.electronAPI;

export default function Sidebar({ connection, selectedDb, onSelectDb, onOpenTab, onNewQuery, onOpenSearch, onOpenErd }) {
  const [databases, setDatabases] = useState([]);
  const [tables, setTables] = useState({});
  const [expanded, setExpanded] = useState({});
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const loadDatabases = useCallback(async () => {
    if (!connection) return;
    setLoading(true);
    const res = await api().dbGetDatabases(connection.id);
    setLoading(false);
    if (res.ok) setDatabases(res.data);
  }, [connection]);

  useEffect(() => { setDatabases([]); setTables({}); setExpanded({}); loadDatabases(); }, [loadDatabases]);

  const toggleDb = async (db) => {
    const isOpen = expanded[db];
    setExpanded(p => ({ ...p, [db]: !isOpen }));
    onSelectDb(db);
    if (!isOpen && !tables[db]) {
      const res = await api().dbGetTables(connection.id, db);
      if (res.ok) setTables(p => ({ ...p, [db]: res.data }));
    }
  };

  const filteredDbs = databases.filter(db =>
    db.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ width: 240, background: 'var(--bg-sidebar)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0 }}>
      {/* Header */}
      <div style={{ padding: '10px 10px 6px', borderBottom: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Explorador</span>
          <div style={{ display: 'flex', gap: 4 }}>
            <IconBtn icon={<Plus size={12} />} title="Nueva consulta" onClick={onNewQuery} />
            <IconBtn icon={<SearchCode size={12} />} title="Buscar en DB" onClick={onOpenSearch} disabled={!connection || !selectedDb} />
            <IconBtn icon={<GitBranch size={12} />} title="Diagrama ERD" onClick={onOpenErd} disabled={!connection || !selectedDb} />
            <IconBtn icon={<RefreshCw size={12} className={loading ? 'animate-spin' : ''} />} title="Actualizar" onClick={loadDatabases} disabled={!connection} />
          </div>
        </div>
        {connection && (
          <div style={{ position: 'relative' }}>
            <Search size={11} style={{ position: 'absolute', left: 7, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Filtrar bases de datos…"
              style={{ width: '100%', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 5, padding: '4px 8px 4px 22px', color: 'var(--text-secondary)', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
            />
          </div>
        )}
      </div>

      {/* Tree */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '4px 0' }}>
        {!connection ? (
          <div style={{ padding: '20px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
            <Database size={28} style={{ margin: '0 auto 8px', opacity: 0.3, display: 'block' }} />
            Sin conexión activa
          </div>
        ) : loading && databases.length === 0 ? (
          <div style={{ padding: 16, color: 'var(--text-muted)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <RefreshCw size={12} className="animate-spin" /> Cargando…
          </div>
        ) : filteredDbs.map(db => (
          <DbNode
            key={db}
            db={db}
            isOpen={!!expanded[db]}
            isSelected={selectedDb === db}
            tables={tables[db] || []}
            onToggle={() => toggleDb(db)}
            onOpenTab={onOpenTab}
            connId={connection.id}
          />
        ))}
      </div>
    </div>
  );
}

function DbNode({ db, isOpen, isSelected, tables, onToggle, onOpenTab, connId }) {
  const sysDb = ['information_schema', 'performance_schema', 'mysql', 'sys'].includes(db);

  return (
    <div>
      <div
        onClick={onToggle}
        style={{
          display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px',
          cursor: 'pointer', borderLeft: `2px solid ${isSelected ? 'var(--accent)' : 'transparent'}`,
          background: isSelected ? 'var(--bg-active)' : 'transparent',
          transition: 'all 0.12s',
        }}
        onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'var(--bg-hover)'; }}
        onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
      >
        {isOpen ? <ChevronDown size={12} color="var(--text-muted)" /> : <ChevronRight size={12} color="var(--text-muted)" />}
        <Database size={12} color={sysDb ? 'var(--text-muted)' : 'var(--accent)'} />
        <span style={{ fontSize: 12, fontWeight: 500, color: isSelected ? 'var(--text-primary)' : sysDb ? 'var(--text-muted)' : 'var(--text-secondary)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{db}</span>
        {tables.length > 0 && (
          <span style={{ fontSize: 9, color: 'var(--text-muted)', background: 'var(--bg-hover)', borderRadius: 8, padding: '1px 5px' }}>{tables.length}</span>
        )}
      </div>

      {isOpen && (
        <div style={{ marginLeft: 0 }}>
          {tables.length === 0 ? (
            <div style={{ padding: '4px 12px 4px 28px', fontSize: 11, color: 'var(--text-muted)' }}>Sin tablas</div>
          ) : tables.map(t => (
            <TableNode key={t.name} table={t} db={db} connId={connId} onOpenTab={onOpenTab} />
          ))}
        </div>
      )}
    </div>
  );
}

function TableNode({ table, db, connId, onOpenTab }) {
  const isView = table.type === 'VIEW';
  return (
    <div
      style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px 4px 24px', cursor: 'pointer', transition: 'background 0.12s' }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
      onDoubleClick={() => onOpenTab({ type: 'table', label: table.name, target: `${db}.${table.name}`, connId, database: db, table: table.name })}
    >
      {isView
        ? <Eye size={11} color="var(--purple)" style={{ flexShrink: 0 }} />
        : <Table2 size={11} color="var(--cyan)" style={{ flexShrink: 0 }} />}
      <span style={{ fontSize: 12, color: 'var(--text-secondary)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={table.name}>{table.name}</span>
      <div style={{ display: 'flex', gap: 3, opacity: 0 }} className="table-actions"
        onMouseEnter={e => e.currentTarget.style.opacity = '1'}
      >
        <ActionBtn icon={<Eye size={10} />} title="Ver datos" onClick={() => onOpenTab({ type: 'table', label: table.name, target: `${db}.${table.name}`, connId, database: db, table: table.name, id: `table-${db}-${table.name}` })} />
        <ActionBtn icon={<Play size={10} />} title="Nueva consulta" onClick={() => onOpenTab({ type: 'query', label: `${db}`, connId, database: db, initialSql: `SELECT * FROM \`${table.name}\` LIMIT 100;` })} />
      </div>
    </div>
  );
}

function IconBtn({ icon, title, onClick, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      style={{ background: 'none', color: disabled ? 'var(--text-muted)' : 'var(--text-secondary)', padding: 4, borderRadius: 5, display: 'flex', cursor: disabled ? 'not-allowed' : 'pointer', transition: 'all 0.15s', opacity: disabled ? 0.4 : 1 }}
      onMouseEnter={e => { if (!disabled) { e.currentTarget.style.background = 'var(--bg-hover)'; e.currentTarget.style.color = 'var(--text-primary)'; } }}
      onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
    >
      {icon}
    </button>
  );
}

function ActionBtn({ icon, title, onClick }) {
  return (
    <button
      onClick={e => { e.stopPropagation(); onClick(); }}
      title={title}
      style={{ background: 'none', color: 'var(--text-muted)', padding: '2px', borderRadius: 3, display: 'flex', cursor: 'pointer' }}
      onMouseEnter={e => e.currentTarget.style.color = 'var(--accent)'}
      onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
    >
      {icon}
    </button>
  );
}
