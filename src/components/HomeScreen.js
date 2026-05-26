import React, { useState, useEffect, useCallback } from 'react';
import {
  Database, Plus, Zap, Edit2, Trash2, Check, X,
  User, Lock, Globe, Loader, Server, UserPlus, Users,
  Bell, CheckCircle, XCircle, Share2, Clock, ChevronDown, ChevronUp, Mail,
} from 'lucide-react';

const COLORS = [
  { id: 'blue',   hex: '#6c8bef' }, { id: 'purple', hex: '#a78bfa' },
  { id: 'cyan',   hex: '#22d3ee' }, { id: 'green',  hex: '#4ade80' },
  { id: 'yellow', hex: '#fbbf24' }, { id: 'orange', hex: '#fb923c' },
  { id: 'red',    hex: '#f87171' }, { id: 'pink',   hex: '#f472b6' },
];
const getColor = (id) => COLORS.find(c => c.id === id)?.hex || '#6c8bef';

function Initials({ name, color, size = 32 }) {
  const initials = name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?';
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.3, background: `${color}22`, border: `2px solid ${color}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.38, fontWeight: 700, color, flexShrink: 0 }}>
      {initials}
    </div>
  );
}

export default function HomeScreen({ savedConns, currentUser, onConnect, onSaveConnection, onUpdateConnection, onDeleteConnection }) {
  const [editingId, setEditingId]         = useState(null);
  const [showNewForm, setShowNewForm]     = useState(false);
  const [connectingId, setConnectingId]   = useState(null);
  const [errors, setErrors]               = useState({});
  const [sharedConns, setSharedConns]     = useState([]);
  const [pendingInvs, setPendingInvs]     = useState([]);
  const [showInvPanel, setShowInvPanel]   = useState(false);
  const [sharingConnId, setSharingConnId] = useState(null); // which card shows share form

  const avatarColor = getColor(currentUser?.avatar_color);

  const loadSharedData = useCallback(async () => {
    if (!currentUser) return;
    const [shRes, invRes] = await Promise.all([
      window.electronAPI.appGetSharedConnections(currentUser.id),
      window.electronAPI.appGetPendingInvitations(currentUser.id),
    ]);
    if (shRes.ok)  setSharedConns(shRes.data);
    if (invRes.ok) setPendingInvs(invRes.data);
  }, [currentUser]);

  useEffect(() => { loadSharedData(); }, [loadSharedData]);

  // Auto-open invite panel when there are pending invitations
  useEffect(() => {
    if (pendingInvs.length > 0) setShowInvPanel(true);
  }, [pendingInvs.length]);

  const handleConnect = async (conn) => {
    setConnectingId(conn.id);
    setErrors({});
    const result = await onConnect(conn);
    setConnectingId(null);
    if (!result.ok) setErrors({ [conn.id]: result.error });
  };

  const handleRespond = async (inv, accept) => {
    const res = await window.electronAPI.appRespondInvitation(inv.id, currentUser.id, accept);
    if (res.ok) {
      setPendingInvs(prev => prev.filter(i => i.id !== inv.id));
      if (accept) loadSharedData();
    }
  };

  return (
    <div style={{ height: '100%', width: '100%', overflowY: 'auto', background: 'var(--bg-base)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ width: '100%', maxWidth: 880, padding: '40px 32px 48px' }}>

        {/* Welcome header */}
        <div className="animate-fade" style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 32 }}>
          <Initials name={currentUser?.display_name} color={avatarColor} size={52} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.3px' }}>
              Hola, {currentUser?.display_name?.split(' ')[0]} 👋
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 3 }}>
              {savedConns.length > 0
                ? `${savedConns.length} ${savedConns.length === 1 ? 'conexión guardada' : 'conexiones guardadas'}${sharedConns.length > 0 ? ` · ${sharedConns.length} compartida${sharedConns.length > 1 ? 's' : ''} contigo` : ''}`
                : 'Agrega tu primera conexión MySQL'}
            </div>
          </div>
          {/* Invitations bell */}
          {pendingInvs.length > 0 && (
            <button
              onClick={() => setShowInvPanel(s => !s)}
              style={{ position: 'relative', padding: '8px 12px', borderRadius: 10, background: showInvPanel ? 'var(--accent-dim)' : 'var(--bg-card)', border: `1px solid ${showInvPanel ? 'rgba(108,139,239,0.4)' : 'var(--border)'}`, color: showInvPanel ? 'var(--accent)' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer', transition: 'all 0.15s', fontSize: 12, fontWeight: 600 }}
              onMouseEnter={e => { if (!showInvPanel) { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--accent-dim)'; }}}
              onMouseLeave={e => { if (!showInvPanel) { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-card)'; }}}
            >
              <Bell size={14} />
              <span>{pendingInvs.length} invitación{pendingInvs.length > 1 ? 'es' : ''}</span>
              <span style={{ background: 'var(--accent)', color: '#fff', borderRadius: '50%', width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>
                {pendingInvs.length}
              </span>
            </button>
          )}
        </div>

        {/* ── Pending invitations panel ── */}
        {showInvPanel && pendingInvs.length > 0 && (
          <div className="animate-fade-scale" style={{ marginBottom: 28, background: 'var(--bg-card)', border: '1px solid rgba(108,139,239,0.3)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow)' }}>
            <div style={{ height: 3, background: 'linear-gradient(90deg, var(--accent), #a78bfa)' }} />
            <div style={{ padding: '16px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <Users size={15} color="var(--accent)" />
                <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)' }}>Invitaciones pendientes</span>
                <button onClick={() => setShowInvPanel(false)} style={{ marginLeft: 'auto', background: 'none', color: 'var(--text-muted)', padding: 4, borderRadius: 5, cursor: 'pointer', display: 'flex' }}>
                  <X size={13} />
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {pendingInvs.map(inv => (
                  <InvitationRow key={inv.id} inv={inv} onAccept={() => handleRespond(inv, true)} onDecline={() => handleRespond(inv, false)} />
                ))}
              </div>
            </div>
          </div>
        )}

        <div style={{ height: 1, background: 'var(--border)', marginBottom: 24 }} />

        {/* ── Inline edit form ── */}
        {editingId !== null && (
          <div className="animate-fade-scale" style={{ maxWidth: 520, margin: '0 auto 20px', width: '100%' }}>
            <EditCard
              initial={savedConns.find(c => c.id === editingId)}
              onSave={async (data) => { await onUpdateConnection(editingId, data); setEditingId(null); }}
              onCancel={() => setEditingId(null)}
            />
          </div>
        )}

        {/* ── New connection form ── */}
        {showNewForm && (
          <div className="animate-fade-scale" style={{ maxWidth: 520, margin: '0 auto 20px', width: '100%' }}>
            <EditCard
              initial={null}
              onSave={async (data) => { await onSaveConnection(data); setShowNewForm(false); }}
              onCancel={() => setShowNewForm(false)}
            />
          </div>
        )}

        {/* ── My connections ── */}
        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16 }}>
          Mis conexiones
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(262px, 1fr))', gap: 14, marginBottom: 32 }}>
          {savedConns.map((conn, i) => (
            editingId !== conn.id && (
              <ConnCard
                key={conn.id}
                conn={conn}
                index={i}
                isConnecting={connectingId === conn.id}
                error={errors[conn.id]}
                onConnect={() => handleConnect(conn)}
                onEdit={() => setEditingId(conn.id)}
                onDelete={() => onDeleteConnection(conn.id)}
                currentUser={currentUser}
                sharingConnId={sharingConnId}
                setSharingConnId={setSharingConnId}
              />
            )
          ))}
          {!showNewForm && <NewCard onClick={() => setShowNewForm(true)} />}
        </div>

        {/* ── Shared with me ── */}
        {sharedConns.length > 0 && (
          <>
            <div style={{ height: 1, background: 'var(--border)', marginBottom: 24 }} />
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Share2 size={12} /> Compartido conmigo
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(262px, 1fr))', gap: 14 }}>
              {sharedConns.map((conn, i) => (
                <SharedConnCard
                  key={conn.id}
                  conn={conn}
                  index={i}
                  isConnecting={connectingId === conn.id}
                  error={errors[conn.id]}
                  onConnect={() => handleConnect(conn)}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ── Invitation row ─────────────────────────────────────────────────────────────
function InvitationRow({ inv, onAccept, onDecline }) {
  const color = getColor(inv.conn_color);
  const fromColor = getColor(inv.from_avatar_color);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 10, background: 'var(--bg-base)', border: '1px solid var(--border)' }}>
      <Initials name={inv.from_display_name} color={fromColor} size={34} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
          <span style={{ color: fromColor }}>{inv.from_display_name}</span> te invita a:
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0, display: 'inline-block' }} />
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{inv.conn_name}</span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>{inv.db_user}@{inv.host}:{inv.port}</span>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
        <button onClick={onAccept}
          style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, background: 'var(--green-dim)', color: 'var(--green)', border: '1px solid rgba(74,222,128,0.3)', fontSize: 11, fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s' }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(74,222,128,0.25)'}
          onMouseLeave={e => e.currentTarget.style.background = 'var(--green-dim)'}
        ><CheckCircle size={12} /> Aceptar</button>
        <button onClick={onDecline}
          style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, background: 'var(--red-dim)', color: 'var(--red)', border: '1px solid rgba(248,113,113,0.3)', fontSize: 11, fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s' }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(248,113,113,0.15)'}
          onMouseLeave={e => e.currentTarget.style.background = 'var(--red-dim)'}
        ><XCircle size={12} /> Declinar</button>
      </div>
    </div>
  );
}

// ── Share panel (inside ConnCard) ──────────────────────────────────────────────
function SharePanel({ conn, currentUser, onClose }) {
  const [username, setUsername]   = useState('');
  const [status, setStatus]       = useState(null); // null | 'loading' | { ok, msg }
  const [sentInvs, setSentInvs]   = useState([]);
  const [sharedWith, setSharedWith] = useState([]);

  useEffect(() => {
    Promise.all([
      window.electronAPI.appGetSentInvitations(currentUser.id),
      window.electronAPI.appGetConnectionSharedWith(conn.id),
    ]).then(([sRes, wRes]) => {
      if (sRes.ok) setSentInvs(sRes.data.filter(i => i.connection_id === conn.id));
      if (wRes.ok) setSharedWith(wRes.data);
    });
  }, [conn.id, currentUser.id]);

  const handleInvite = async () => {
    if (!username.trim()) return;
    setStatus('loading');
    const res = await window.electronAPI.appSendInvitation(currentUser.id, username.trim(), conn.id);
    if (res.ok) {
      setStatus({ ok: true, msg: `Invitación enviada a ${username.trim()}` });
      setUsername('');
      // refresh sent invitations
      const sRes = await window.electronAPI.appGetSentInvitations(currentUser.id);
      if (sRes.ok) setSentInvs(sRes.data.filter(i => i.connection_id === conn.id));
    } else {
      setStatus({ ok: false, msg: res.error });
    }
    setTimeout(() => setStatus(null), 3000);
  };

  const handleRevoke = async (userId) => {
    await window.electronAPI.appRevokeAccess(conn.id, userId);
    setSharedWith(prev => prev.filter(u => u.id !== userId));
  };

  const handleCancelInv = async (invId) => {
    await window.electronAPI.appCancelInvitation(invId, currentUser.id);
    setSentInvs(prev => prev.filter(i => i.id !== invId));
  };

  return (
    <div style={{ borderTop: '1px solid var(--border)', padding: '12px 16px', background: 'var(--bg-base)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
        <UserPlus size={12} color="var(--accent)" />
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Compartir conexión</span>
        <button onClick={onClose} style={{ marginLeft: 'auto', background: 'none', color: 'var(--text-muted)', display: 'flex', cursor: 'pointer', padding: 2, borderRadius: 4 }}>
          <X size={12} />
        </button>
      </div>

      {/* Invite input */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 7, padding: '5px 9px' }}>
          <Mail size={12} color="var(--text-muted)" />
          <input
            value={username}
            onChange={e => setUsername(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleInvite()}
            placeholder="correo@ejemplo.com"
            type="email"
            style={{ flex: 1, background: 'none', color: 'var(--text-primary)', fontSize: 12 }}
          />
        </div>
        <button
          onClick={handleInvite}
          disabled={status === 'loading' || !username.trim()}
          style={{ padding: '5px 12px', borderRadius: 7, background: 'var(--accent)', color: '#fff', fontSize: 11, fontWeight: 700, cursor: username.trim() ? 'pointer' : 'not-allowed', opacity: username.trim() ? 1 : 0.5, transition: 'all 0.15s', flexShrink: 0 }}
        >
          {status === 'loading' ? <Spin size={11} /> : 'Invitar'}
        </button>
      </div>

      {status && status !== 'loading' && (
        <div style={{ fontSize: 11, color: status.ok ? 'var(--green)' : 'var(--red)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
          {status.ok ? <CheckCircle size={11} /> : <XCircle size={11} />} {status.msg}
        </div>
      )}

      {/* Users with access */}
      {sharedWith.length > 0 && (
        <div style={{ marginBottom: 8 }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>Con acceso</div>
          {sharedWith.map(u => (
            <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 0', borderBottom: '1px solid var(--border)' }}>
              <Initials name={u.display_name} color={getColor(u.avatar_color)} size={24} />
              <div style={{ flex: 1 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-primary)' }}>{u.display_name}</span>
                {u.email && <span style={{ fontSize: 10, color: 'var(--text-muted)', marginLeft: 5 }}>{u.email}</span>}
              </div>
              <button onClick={() => handleRevoke(u.id)}
                style={{ background: 'none', color: 'var(--text-muted)', padding: '3px 6px', borderRadius: 5, fontSize: 10, cursor: 'pointer', border: '1px solid transparent', transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'var(--red-dim)'; e.currentTarget.style.color = 'var(--red)'; e.currentTarget.style.borderColor = 'rgba(248,113,113,0.3)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'transparent'; }}
              >Revocar</button>
            </div>
          ))}
        </div>
      )}

      {/* Pending sent invitations */}
      {sentInvs.filter(i => i.status === 'pending').length > 0 && (
        <div>
          <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>Pendientes</div>
          {sentInvs.filter(i => i.status === 'pending').map(inv => (
            <div key={inv.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 0' }}>
              <Clock size={11} color="var(--yellow)" />
              <span style={{ flex: 1, fontSize: 11, color: 'var(--text-secondary)' }}>{inv.to_email}</span>
              <button onClick={() => handleCancelInv(inv.id)}
                style={{ background: 'none', color: 'var(--text-muted)', fontSize: 10, cursor: 'pointer', padding: '2px 6px', borderRadius: 4, border: '1px solid transparent', transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.color = 'var(--red)'; e.currentTarget.style.borderColor = 'rgba(248,113,113,0.3)'; }}
                onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'transparent'; }}
              >Cancelar</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Connection card (owned) ────────────────────────────────────────────────────
function ConnCard({ conn, index, isConnecting, error, onConnect, onEdit, onDelete, currentUser, sharingConnId, setSharingConnId }) {
  const color = getColor(conn.color);
  const isSharing = sharingConnId === conn.id;

  return (
    <div
      className="animate-fade-scale"
      style={{ animationDelay: `${Math.min(index, 8) * 0.04}s`, background: 'var(--bg-card)', border: `1px solid ${isSharing ? `${color}66` : 'var(--border)'}`, borderRadius: 14, overflow: 'hidden', boxShadow: isSharing ? `0 0 0 3px ${color}18` : 'var(--shadow-sm)', transition: 'transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease' }}
      onMouseEnter={e => { if (!isSharing) { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.borderColor = `${color}55`; e.currentTarget.style.boxShadow = `0 8px 32px rgba(0,0,0,0.2), 0 0 0 1px ${color}22`; }}}
      onMouseLeave={e => { if (!isSharing) { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}}
    >
      <div style={{ height: 4, background: `linear-gradient(90deg, ${color}, ${color}66)` }} />
      <div style={{ padding: '16px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 14 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: `${color}18`, border: `1px solid ${color}33`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Server size={17} color={color} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{conn.name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace', marginTop: 2 }}>{conn.db_user}@{conn.host}:{conn.port}</div>
          </div>
          <div style={{ display: 'flex', gap: 3 }}>
            <IBtn icon={<Share2 size={12} />} onClick={() => setSharingConnId(isSharing ? null : conn.id)} title="Compartir" active={isSharing} />
            <IBtn icon={<Edit2 size={12} />} onClick={onEdit} title="Editar" />
            <IBtn icon={<Trash2 size={12} />} onClick={onDelete} danger title="Eliminar" />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 14 }}>
          <InfoRow icon={<Globe size={11} />} value={`${conn.host}:${conn.port}`} />
          <InfoRow icon={<User size={11} />} value={conn.db_user} />
          {conn.database_name && <InfoRow icon={<Database size={11} />} value={conn.database_name} />}
          <InfoRow icon={<Lock size={11} />} value="Contraseña cifrada" muted />
        </div>

        {conn.last_used && (
          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 10 }}>
            Último uso: {new Date(conn.last_used).toLocaleString('es', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
          </div>
        )}

        {error && (
          <div style={{ fontSize: 11, color: 'var(--red)', background: 'var(--red-dim)', borderRadius: 6, padding: '6px 10px', marginBottom: 10 }}>{error}</div>
        )}

        <button
          onClick={onConnect}
          disabled={isConnecting}
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '9px', borderRadius: 9, background: isConnecting ? 'var(--bg-hover)' : color, color: isConnecting ? 'var(--text-muted)' : '#fff', fontSize: 13, fontWeight: 600, cursor: isConnecting ? 'not-allowed' : 'pointer', transition: 'all 0.18s', border: 'none' }}
          onMouseEnter={e => { if (!isConnecting) { e.currentTarget.style.filter = 'brightness(1.1)'; e.currentTarget.style.transform = 'scale(1.02)'; }}}
          onMouseLeave={e => { e.currentTarget.style.filter = 'brightness(1)'; e.currentTarget.style.transform = 'scale(1)'; }}
        >
          {isConnecting ? <><Spin /> Conectando…</> : <><Zap size={13} /> Conectar</>}
        </button>
      </div>

      {/* Share panel */}
      {isSharing && (
        <SharePanel conn={conn} currentUser={currentUser} onClose={() => setSharingConnId(null)} />
      )}
    </div>
  );
}

// ── Shared connection card (read-only from owner) ──────────────────────────────
function SharedConnCard({ conn, index, isConnecting, error, onConnect }) {
  const color = getColor(conn.color);
  const ownerColor = getColor(conn.owner_avatar_color);
  return (
    <div
      className="animate-fade-scale"
      style={{ animationDelay: `${Math.min(index, 8) * 0.04}s`, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)', transition: 'transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease' }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.borderColor = `${color}55`; e.currentTarget.style.boxShadow = `0 8px 32px rgba(0,0,0,0.2), 0 0 0 1px ${color}22`; }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}
    >
      <div style={{ height: 4, background: `linear-gradient(90deg, ${color}, #a78bfa)` }} />
      <div style={{ padding: '16px 18px' }}>
        {/* Owner badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12, padding: '5px 8px', borderRadius: 7, background: 'var(--bg-base)', border: '1px solid var(--border)' }}>
          <Initials name={conn.owner_display_name} color={ownerColor} size={20} />
          <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
            Compartido por <span style={{ color: ownerColor, fontWeight: 600 }}>{conn.owner_display_name}</span>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 14 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: `${color}18`, border: `1px solid ${color}33`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Server size={17} color={color} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{conn.name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace', marginTop: 2 }}>{conn.db_user}@{conn.host}:{conn.port}</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 14 }}>
          <InfoRow icon={<Globe size={11} />} value={`${conn.host}:${conn.port}`} />
          <InfoRow icon={<User size={11} />} value={conn.db_user} />
          {conn.database_name && <InfoRow icon={<Database size={11} />} value={conn.database_name} />}
        </div>

        {error && (
          <div style={{ fontSize: 11, color: 'var(--red)', background: 'var(--red-dim)', borderRadius: 6, padding: '6px 10px', marginBottom: 10 }}>{error}</div>
        )}

        <button
          onClick={onConnect}
          disabled={isConnecting}
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '9px', borderRadius: 9, background: isConnecting ? 'var(--bg-hover)' : color, color: isConnecting ? 'var(--text-muted)' : '#fff', fontSize: 13, fontWeight: 600, cursor: isConnecting ? 'not-allowed' : 'pointer', transition: 'all 0.18s', border: 'none' }}
          onMouseEnter={e => { if (!isConnecting) { e.currentTarget.style.filter = 'brightness(1.1)'; e.currentTarget.style.transform = 'scale(1.02)'; }}}
          onMouseLeave={e => { e.currentTarget.style.filter = 'brightness(1)'; e.currentTarget.style.transform = 'scale(1)'; }}
        >
          {isConnecting ? <><Spin /> Conectando…</> : <><Zap size={13} /> Conectar</>}
        </button>
      </div>
    </div>
  );
}

// ── Edit / New card form ───────────────────────────────────────────────────────
function EditCard({ initial, onSave, onCancel }) {
  const [form, setForm] = useState({
    name:         initial?.name || '',
    color:        initial?.color || 'blue',
    dbType:       initial?.db_type || 'mysql',
    host:         initial?.host || 'localhost',
    port:         String(initial?.port || 3306),
    dbUser:       initial?.db_user || 'root',
    dbPassword:   '',
    databaseName: initial?.database_name || '',
    ssl:          !!(initial?.ssl_ca || initial?.ssl_cert || initial?.ssl_key),
    sslCa:        initial?.ssl_ca || '',
    sslCert:      initial?.ssl_cert || '',
    sslKey:       initial?.ssl_key || '',
  });
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));
  const color = getColor(form.color);

  const DB_TYPES = [
    { id: 'mysql', label: 'MySQL' },
    { id: 'postgres', label: 'PostgreSQL' },
  ];

  return (
    <div className="animate-fade-scale" style={{ background: 'var(--bg-card)', border: `1px solid ${color}66`, borderRadius: 14, overflow: 'hidden', boxShadow: `0 0 0 3px ${color}18` }}>
      <div style={{ height: 4, background: `linear-gradient(90deg, ${color}, ${color}66)` }} />
      <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: 1 }}>
          {initial ? 'Editar conexión' : 'Nueva conexión'}
        </div>
        
        {/* Database Type Selector */}
        <div>
          <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>Tipo de BD</div>
          <div style={{ display: 'flex', gap: 6 }}>
            {DB_TYPES.map(type => (
              <button
                key={type.id}
                onClick={() => setForm(f => ({ ...f, dbType: type.id }))}
                style={{
                  flex: 1,
                  padding: '6px 10px',
                  borderRadius: 6,
                  background: form.dbType === type.id ? 'var(--accent)' : 'var(--bg-hover)',
                  color: form.dbType === type.id ? '#fff' : 'var(--text-secondary)',
                  border: form.dbType === type.id ? 'none' : '1px solid var(--border)',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                {type.label}
              </button>
            ))}
          </div>
        </div>
        
        <EF label="Nombre" value={form.name} onChange={set('name')} placeholder="Mi servidor" />
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8 }}>
          <EF label="Host" value={form.host} onChange={set('host')} placeholder="localhost" />
          <EF label="Puerto" value={form.port} onChange={set('port')} placeholder={form.dbType === 'postgres' ? '5432' : '3306'} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <EF label="Usuario" value={form.dbUser} onChange={set('dbUser')} placeholder="root" />
          <EF label="Contraseña" value={form.dbPassword} onChange={set('dbPassword')} type="password" placeholder={initial ? '(sin cambios)' : '••••••'} />
        </div>
        <EF label="Base de datos (opcional)" value={form.databaseName} onChange={set('databaseName')} placeholder="Vacío = ver todas" />
        
        {/* SSL Configuration */}
        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', marginBottom: 8 }}>
            <input 
              type="checkbox" 
              checked={form.ssl} 
              onChange={e => setForm(f => ({ ...f, ssl: e.target.checked }))}
              style={{ cursor: 'pointer' }}
            />
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-primary)' }}>
              Habilitar SSL/TLS
            </span>
          </label>
          
          {form.ssl && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingLeft: 20 }}>
              <EFTextArea 
                label="CA Certificate" 
                value={form.sslCa} 
                onChange={set('sslCa')} 
                placeholder="-----BEGIN CERTIFICATE-----"
                rows={2}
              />
              <EFTextArea 
                label="Client Cert" 
                value={form.sslCert} 
                onChange={set('sslCert')} 
                placeholder="-----BEGIN CERTIFICATE-----"
                rows={2}
              />
              <EFTextArea 
                label="Client Key" 
                value={form.sslKey} 
                onChange={set('sslKey')} 
                placeholder="-----BEGIN PRIVATE KEY-----"
                rows={2}
              />
            </div>
          )}
        </div>
        
        <div>
          <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>Color</div>
          <div style={{ display: 'flex', gap: 7 }}>
            {COLORS.map(c => (
              <button key={c.id} onClick={() => setForm(f => ({ ...f, color: c.id }))}
                style={{ width: 20, height: 20, borderRadius: '50%', background: c.hex, border: 'none', cursor: 'pointer', outline: form.color === c.id ? '3px solid #fff' : '3px solid transparent', outlineOffset: 1, transition: 'all 0.15s', transform: form.color === c.id ? 'scale(1.25)' : 'scale(1)' }}
              />
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 7, marginTop: 4 }}>
          <button onClick={() => onSave({ 
            ...form, 
            port: parseInt(form.port) || (form.dbType === 'postgres' ? 5432 : 3306), 
            dbPassword: form.dbPassword || (initial?.db_password ?? ''),
            sslCa: form.ssl && form.sslCa ? form.sslCa : undefined,
            sslCert: form.ssl && form.sslCert ? form.sslCert : undefined,
            sslKey: form.ssl && form.sslKey ? form.sslKey : undefined,
          })}
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '9px', borderRadius: 8, background: color, color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer', border: 'none', transition: 'filter 0.15s' }}
            onMouseEnter={e => e.currentTarget.style.filter = 'brightness(1.1)'}
            onMouseLeave={e => e.currentTarget.style.filter = 'brightness(1)'}
          ><Check size={13} /> Guardar</button>
          <button onClick={onCancel} style={{ padding: '9px 14px', borderRadius: 8, background: 'var(--bg-hover)', color: 'var(--text-secondary)', fontSize: 12, cursor: 'pointer', border: '1px solid var(--border)' }}>
            <X size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

function NewCard({ onClick }) {
  return (
    <button onClick={onClick} style={{ background: 'transparent', border: '2px dashed var(--border)', borderRadius: 14, padding: '32px 18px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, cursor: 'pointer', transition: 'all 0.18s', minHeight: 200 }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--accent-dim)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'transparent'; e.currentTarget.style.transform = 'translateY(0)'; }}
    >
      <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--bg-hover)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Plus size={20} color="var(--text-muted)" />
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Nueva conexión</div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>Agregar servidor MySQL</div>
      </div>
    </button>
  );
}

// ── Tiny helpers ───────────────────────────────────────────────────────────────
function InfoRow({ icon, value, muted }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
      <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>{icon}</span>
      <span style={{ fontSize: 12, color: muted ? 'var(--text-muted)' : 'var(--text-secondary)', fontFamily: 'JetBrains Mono, monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value}</span>
    </div>
  );
}

function IBtn({ icon, onClick, danger, title, active }) {
  return (
    <button onClick={e => { e.stopPropagation(); onClick(); }} title={title}
      style={{ background: active ? 'var(--accent-dim)' : 'none', color: active ? 'var(--accent)' : 'var(--text-muted)', padding: 5, borderRadius: 6, display: 'flex', cursor: 'pointer', transition: 'all 0.15s', border: active ? '1px solid rgba(108,139,239,0.3)' : '1px solid transparent' }}
      onMouseEnter={e => { if (!active) { e.currentTarget.style.background = danger ? 'var(--red-dim)' : 'var(--bg-hover)'; e.currentTarget.style.color = danger ? 'var(--red)' : 'var(--text-primary)'; }}}
      onMouseLeave={e => { if (!active) { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-muted)'; }}}
    >{icon}</button>
  );
}

function EF({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</label>
      <input type={type} value={value} onChange={onChange} placeholder={placeholder}
        style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 6, padding: '7px 9px', color: 'var(--text-primary)', fontSize: 12, width: '100%', transition: 'border-color 0.15s' }}
        onFocus={e => e.target.style.borderColor = 'var(--accent)'}
        onBlur={e => e.target.style.borderColor = 'var(--border)'}
      />
    </div>
  );
}

function EFTextArea({ label, value, onChange, placeholder, rows = 2 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</label>
      <textarea value={value} onChange={onChange} placeholder={placeholder} rows={rows}
        style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 6, padding: '7px 9px', color: 'var(--text-primary)', fontSize: 10, width: '100%', transition: 'border-color 0.15s', fontFamily: 'monospace', resize: 'vertical' }}
        onFocus={e => e.target.style.borderColor = 'var(--accent)'}
        onBlur={e => e.target.style.borderColor = 'var(--border)'}
      />
    </div>
  );
}

function Spin({ size = 13 }) {
  return <span style={{ display: 'inline-block', width: size, height: size, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />;
}
