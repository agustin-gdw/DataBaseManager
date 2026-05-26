import React from 'react';
import { X, Terminal, Table2, Database, Plus, Search, GitBranch } from 'lucide-react';
import QueryTab from './QueryTab';
import TableTab from './TableTab';
import GlobalSearchTab from './GlobalSearchTab';
import ErdTab from './ErdTab';

export default function MainArea({ tabs, activeTab, onSelectTab, onCloseTab, onNewQuery, connections, currentUser }) {
  const active = tabs.find(t => t.id === activeTab);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--bg-panel)' }}>
      {/* Tab bar */}
      <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid var(--border)', background: 'var(--bg-base)', minHeight: 38, overflowX: 'auto', flexShrink: 0 }}>
        {tabs.map(tab => (
          <Tab key={tab.id} tab={tab} isActive={tab.id === activeTab} onSelect={() => onSelectTab(tab.id)} onClose={() => onCloseTab(tab.id)} />
        ))}
        <button
          onClick={onNewQuery}
          title="Nueva consulta"
          style={{ padding: '8px 12px', background: 'none', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', cursor: 'pointer', flexShrink: 0, transition: 'color 0.15s' }}
          onMouseEnter={e => e.currentTarget.style.color = 'var(--text-primary)'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
        >
          <Plus size={14} />
        </button>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {tabs.length === 0 ? (
          <EmptyState onNewQuery={onNewQuery} hasConnection={connections.length > 0} />
        ) : tabs.map(tab => (
          <div key={tab.id} style={{ display: tab.id === activeTab ? 'flex' : 'none', flexDirection: 'column', height: '100%' }}>
            {tab.type === 'query' && <QueryTab tab={tab} connections={connections} currentUser={currentUser} />}
            {tab.type === 'table' && <TableTab tab={tab} />}
            {tab.type === 'search' && <GlobalSearchTab tab={tab} />}
            {tab.type === 'erd' && <ErdTab tab={tab} />}
          </div>
        ))}
      </div>
    </div>
  );
}

function Tab({ tab, isActive, onSelect, onClose }) {
  const iconColor = (c) => isActive ? c : 'var(--text-muted)';
  const icon =
    tab.type === 'query'   ? <Terminal size={11} color={iconColor('var(--accent)')} /> :
    tab.type === 'search'  ? <Search size={11} color={iconColor('var(--yellow)')} /> :
    tab.type === 'erd'     ? <GitBranch size={11} color={iconColor('var(--purple)')} /> :
    <Table2 size={11} color={iconColor('var(--cyan)')} />;

  return (
    <div
      onClick={onSelect}
      className="animate-tab"
      style={{
        display: 'flex', alignItems: 'center', gap: 6,
        padding: '0 12px', height: 38, cursor: 'pointer',
        borderRight: '1px solid var(--border)',
        borderBottom: isActive ? '2px solid var(--accent)' : '2px solid transparent',
        background: isActive ? 'var(--bg-panel)' : 'transparent',
        color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
        fontSize: 12, fontWeight: isActive ? 500 : 400,
        whiteSpace: 'nowrap', flexShrink: 0,
        transition: 'all 0.15s cubic-bezier(0.16,1,0.3,1)', userSelect: 'none',
      }}
      onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'var(--bg-hover)'; }}
      onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
    >
      {icon}
      <span style={{ maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis' }}>{tab.label}</span>
      {tab.database && <span style={{ fontSize: 10, color: 'var(--text-muted)', background: 'var(--bg-hover)', borderRadius: 4, padding: '1px 5px' }}>{tab.database}</span>}
      <button
        onClick={e => { e.stopPropagation(); onClose(); }}
        style={{ background: 'none', color: 'var(--text-muted)', padding: 2, borderRadius: 3, display: 'flex', cursor: 'pointer', marginLeft: 2, transition: 'all 0.12s' }}
        onMouseEnter={e => { e.currentTarget.style.color = 'var(--red)'; e.currentTarget.style.background = 'var(--red-dim)'; }}
        onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'none'; }}
      >
        <X size={11} />
      </button>
    </div>
  );
}

function EmptyState({ onNewQuery, hasConnection }) {
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, color: 'var(--text-muted)' }}>
      <div style={{ width: 64, height: 64, borderRadius: 16, background: 'var(--bg-card)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)' }}>
        <Database size={28} color="var(--accent)" style={{ opacity: 0.6 }} />
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>MySQL Desktop Manager</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          {hasConnection
            ? 'Haz doble clic en una tabla o crea una nueva consulta'
            : 'Conecta a un servidor MySQL para comenzar'}
        </div>
      </div>
      {hasConnection && (
        <button
          onClick={onNewQuery}
          style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 18px', borderRadius: 8, background: 'var(--accent)', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: 'background 0.15s' }}
          onMouseEnter={e => e.currentTarget.style.background = 'var(--accent-hover)'}
          onMouseLeave={e => e.currentTarget.style.background = 'var(--accent)'}
        >
          <Plus size={14} /> Nueva consulta SQL
        </button>
      )}
    </div>
  );
}
