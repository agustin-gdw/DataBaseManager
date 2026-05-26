import React, { useState, useCallback, useEffect } from 'react';
import TitleBar from './components/TitleBar';
import ConnectionModal from './components/ConnectionModal';
import Sidebar from './components/Sidebar';
import MainArea from './components/MainArea';
import HomeScreen from './components/HomeScreen';
import LoginScreen from './components/LoginScreen';
import SplashScreen from './components/SplashScreen';
import { ThemeProvider } from './ThemeContext';

const api = () => window.electronAPI;

export default function App() {
  const [splashDone, setSplashDone] = useState(false);

  // ── Session ────────────────────────────────────────────────────────────────
  const [currentUser, setCurrentUser] = useState(null); // logged-in user object
  const [savedConns, setSavedConns]   = useState([]);   // SQLite connections for current user

  // ── Active MySQL connections (in-memory pools) ─────────────────────────────
  const [activeConns, setActiveConns] = useState([]);   // [{ id, label, profileId }]
  const [activeConnId, setActiveConnId] = useState(null);

  // ── Workspace ──────────────────────────────────────────────────────────────
  const [selectedDb, setSelectedDb] = useState(null);
  const [tabs, setTabs]             = useState([]);
  const [activeTab, setActiveTab]   = useState(null);
  const [showConnModal, setShowConnModal] = useState(false);

  // Load saved connections from SQLite when user logs in
  useEffect(() => {
    if (!currentUser) return;
    api().appGetConnections(currentUser.id).then(res => {
      if (res.ok) setSavedConns(res.data);
    });
  }, [currentUser]);

  // ── Tab helpers ────────────────────────────────────────────────────────────
  const openTab = useCallback((tab) => {
    const id = tab.id || `${tab.type}-${tab.target || ''}-${Date.now()}`;
    setTabs(prev => {
      if (prev.find(t => t.id === id)) { setActiveTab(id); return prev; }
      return [...prev, { ...tab, id }];
    });
    setActiveTab(id);
  }, []);

  const closeTab = useCallback((id) => {
    setTabs(prev => {
      const idx = prev.findIndex(t => t.id === id);
      const next = prev.filter(t => t.id !== id);
      if (activeTab === id) setActiveTab(next[Math.min(idx, next.length - 1)]?.id ?? null);
      return next;
    });
  }, [activeTab]);

  // ── Connect to MySQL using a saved SQLite profile ─────────────────────────
  const connectFromProfile = useCallback(async (profile) => {
    const config = {
      dbType: profile.db_type || 'mysql',
      host: profile.host,
      port: profile.port,
      user: profile.db_user,
      password: profile.db_password,
      database: profile.database_name || undefined,
      ssl: profile.ssl_ca || profile.ssl_cert || profile.ssl_key ? true : false,
      sslCa: profile.ssl_ca || undefined,
      sslCert: profile.ssl_cert || undefined,
      sslKey: profile.ssl_key || undefined,
    };
    const result = await api().dbConnect(config);
    if (result.ok) {
      api().appTouchConnection(profile.id);
      const conn = { id: result.id, label: `${profile.db_user}@${profile.host}`, profileId: profile.id };
      setActiveConns(prev => [...prev, conn]);
      setActiveConnId(result.id);
    }
    return result;
  }, []);

  // ── Connect using manual form (ConnectionModal) ────────────────────────────
  const connectManual = useCallback(async (config) => {
    const result = await api().dbConnect(config);
    if (result.ok) {
      const conn = { id: result.id, label: `${config.user}@${config.host}`, profileId: null };
      setActiveConns(prev => [...prev, conn]);
      setActiveConnId(result.id);
      setShowConnModal(false);
    }
    return result;
  }, []);

  // ── Disconnect ────────────────────────────────────────────────────────────
  const disconnect = useCallback((connId) => {
    api().dbDisconnect(connId);
    setActiveConns(prev => {
      const next = prev.filter(c => c.id !== connId);
      if (activeConnId === connId) {
        setActiveConnId(next[0]?.id ?? null);
        if (next.length === 0) { setSelectedDb(null); setTabs([]); setActiveTab(null); }
      }
      return next;
    });
  }, [activeConnId]);

  // ── Save new connection to SQLite ─────────────────────────────────────────
  const saveConnection = useCallback(async (data) => {
    if (!currentUser) return;
    const res = await api().appCreateConnection(currentUser.id, data);
    if (res.ok) setSavedConns(prev => [...prev, res.data]);
    return res;
  }, [currentUser]);

  // ── Update connection in SQLite ────────────────────────────────────────────
  const updateConnection = useCallback(async (id, data) => {
    const res = await api().appUpdateConnection(id, data);
    if (res.ok) setSavedConns(prev => prev.map(c => c.id === id ? res.data : c));
    return res;
  }, []);

  // ── Delete connection from SQLite ─────────────────────────────────────────
  const deleteConnection = useCallback(async (id) => {
    await api().appDeleteConnection(id);
    setSavedConns(prev => prev.filter(c => c.id !== id));
  }, []);

  // ── Logout ────────────────────────────────────────────────────────────────
  const logout = useCallback(() => {
    activeConns.forEach(c => api().dbDisconnect(c.id));
    setActiveConns([]); setActiveConnId(null);
    setSelectedDb(null); setTabs([]); setActiveTab(null);
    setSavedConns([]);
    setCurrentUser(null);
  }, [activeConns]);

  const activeConn = activeConns.find(c => c.id === activeConnId) || null;
  const hasActiveConn = !!activeConn;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <ThemeProvider>
      {!splashDone && <SplashScreen onDone={() => setSplashDone(true)} />}
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>

        {/* Always show TitleBar (even on login) */}
        <TitleBar
          connections={activeConns}
          activeConnId={activeConnId}
          onSelectConn={setActiveConnId}
          onNewConn={() => setShowConnModal(true)}
          onDisconnect={disconnect}
          currentUser={currentUser}
          onLogout={logout}
        />

        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* ── Not logged in → Login screen ── */}
          {!currentUser && (
            <LoginScreen onLogin={(user) => setCurrentUser(user)} />
          )}

          {/* ── Logged in, no active connection → Home screen ── */}
          {currentUser && !hasActiveConn && (
            <HomeScreen
              savedConns={savedConns}
              currentUser={currentUser}
              onConnect={connectFromProfile}
              onSaveConnection={saveConnection}
              onUpdateConnection={updateConnection}
              onDeleteConnection={deleteConnection}
              onNewConnection={() => setShowConnModal(true)}
            />
          )}

          {/* ── Logged in + active connection → Main workspace ── */}
          {currentUser && hasActiveConn && (
            <>
              <Sidebar
                connection={activeConn}
                selectedDb={selectedDb}
                onSelectDb={setSelectedDb}
                onOpenTab={openTab}
                onNewQuery={() => openTab({ type: 'query', label: 'Nueva consulta', connId: activeConnId, database: selectedDb })}
                onOpenSearch={() => openTab({ type: 'search', label: `Buscar en ${selectedDb}`, id: `search-${activeConnId}-${selectedDb}`, connId: activeConnId, database: selectedDb })}
                onOpenErd={() => openTab({ type: 'erd', label: `ERD · ${selectedDb}`, id: `erd-${activeConnId}-${selectedDb}`, connId: activeConnId, database: selectedDb })}
              />
              <MainArea
                tabs={tabs}
                activeTab={activeTab}
                onSelectTab={setActiveTab}
                onCloseTab={closeTab}
                onNewQuery={() => openTab({ type: 'query', label: 'Nueva consulta', connId: activeConnId, database: selectedDb })}
                connections={activeConns}
                currentUser={currentUser}
              />
            </>
          )}
        </div>

        {/* Manual connection modal */}
        {showConnModal && (
          <ConnectionModal
            onConnect={connectManual}
            onSaveToProfile={currentUser ? saveConnection : null}
            onClose={() => setShowConnModal(false)}
          />
        )}
      </div>
    </ThemeProvider>
  );
}
