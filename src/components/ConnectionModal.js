import React, { useState } from 'react';
import { X, Database, Save, Trash2, Loader, CheckCircle, AlertCircle, Server } from 'lucide-react';

const COLORS = [
  { id: 'blue', hex: '#6c8bef' }, { id: 'purple', hex: '#a78bfa' },
  { id: 'cyan',  hex: '#22d3ee' }, { id: 'green',  hex: '#4ade80' },
  { id: 'yellow',hex: '#fbbf24' }, { id: 'orange', hex: '#fb923c' },
  { id: 'red',   hex: '#f87171' }, { id: 'pink',   hex: '#f472b6' },
];

const defaultForm = { 
  dbType: 'mysql', host: 'localhost', port: '3306', user: 'root', 
  password: '', database: '', name: '', color: 'blue', 
  ssl: false, sslCa: '', sslCert: '', sslKey: '' 
};

const DB_TYPES = [
  { id: 'mysql',    label: 'MySQL',      defaultPort: '3306' },
  { id: 'postgres', label: 'PostgreSQL', defaultPort: '5432' },
];

export default function ConnectionModal({ savedProfiles, onSaveProfile, onDeleteProfile, onConnect, onClose }) {
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const setDbType = (dbType) => {
    const defaultPort = DB_TYPES.find(t => t.id === dbType)?.defaultPort || '3306';
    setForm(f => ({ ...f, dbType, port: defaultPort }));
  };

  const handleConnect = async () => {
    setLoading(true); setError(''); setSuccess(false);
    const result = await onConnect({
      dbType: form.dbType,
      host: form.host, port: parseInt(form.port) || (form.dbType === 'postgres' ? 5432 : 3306),
      user: form.user, password: form.password,
      database: form.database || undefined,
      ssl: form.ssl,
      sslCa: form.ssl && form.sslCa ? form.sslCa : undefined,
      sslCert: form.ssl && form.sslCert ? form.sslCert : undefined,
      sslKey: form.ssl && form.sslKey ? form.sslKey : undefined,
    });
    setLoading(false);
    if (result.ok) setSuccess(true);
    else setError(result.error || 'Error de conexión');
  };

  const handleSave = () => {
    if (!form.name) { setError('Ingresa un nombre para el perfil'); return; }
    onSaveProfile({ 
      name: form.name, dbType: form.dbType, host: form.host, port: form.port, 
      user: form.user, password: form.password, database: form.database, 
      color: form.color,
      sslCa: form.ssl && form.sslCa ? form.sslCa : undefined,
      sslCert: form.ssl && form.sslCert ? form.sslCert : undefined,
      sslKey: form.ssl && form.sslKey ? form.sslKey : undefined,
    });
    setError('');
  };

  const loadProfile = (p) => setForm({ 
    dbType: p.db_type || p.dbType || 'mysql', 
    host: p.host, 
    port: String(p.port), 
    user: p.db_user || p.user, 
    password: p.db_password || p.password || '', 
    database: p.database_name || p.database || '', 
    name: p.name, 
    color: p.color || 'blue', 
    ssl: !!(p.ssl_ca || p.ssl_cert || p.ssl_key),
    sslCa: p.ssl_ca || p.sslCa || '',
    sslCert: p.ssl_cert || p.sslCert || '',
    sslKey: p.ssl_key || p.sslKey || '',
  });

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'var(--modal-overlay)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
      backdropFilter: 'blur(4px)',
      animation: 'fadeIn 0.15s ease',
    }}>
      <div className="animate-fade-scale" style={{
        background: 'var(--bg-card)', border: '1px solid var(--border-light)',
        borderRadius: 12, width: 560, boxShadow: 'var(--shadow)',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--accent-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Server size={16} color="var(--accent)" />
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>Nueva conexión</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: 11 }}>Configura los parámetros del servidor</div>
          </div>
          <button onClick={onClose} style={{ marginLeft: 'auto', background: 'none', color: 'var(--text-muted)', padding: 4, borderRadius: 6, display: 'flex', cursor: 'pointer', transition: 'color 0.15s' }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--text-primary)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 0 }}>
          {/* Saved profiles */}
          {savedProfiles.length > 0 && (
            <div style={{ width: 160, borderRight: '1px solid var(--border)', padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, padding: '0 4px 6px' }}>Perfiles guardados</div>
              {savedProfiles.map(p => (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    onClick={() => loadProfile(p)}
                    style={{ flex: 1, textAlign: 'left', padding: '6px 8px', borderRadius: 6, background: 'transparent', color: 'var(--text-secondary)', fontSize: 12, cursor: 'pointer', transition: 'all 0.15s', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-hover)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
                    title={p.name}
                  >
                    {p.name}
                  </button>
                  <button onClick={() => onDeleteProfile(p.id)} style={{ background: 'none', color: 'var(--text-muted)', padding: 3, borderRadius: 4, display: 'flex', cursor: 'pointer', flexShrink: 0 }}
                    onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
                    onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Form */}
          <div style={{ flex: 1, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Database Type Selector */}
            <div>
              <label style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: 7 }}>Tipo de Base de Datos</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {DB_TYPES.map(type => (
                  <button
                    key={type.id}
                    onClick={() => setDbType(type.id)}
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: form.dbType === type.id ? 'var(--accent)' : 'var(--bg-hover)',
                      color: form.dbType === type.id ? '#fff' : 'var(--text-secondary)',
                      border: form.dbType === type.id ? 'none' : '1px solid var(--border)',
                      fontSize: 12,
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
            
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
              <Field label="Host" value={form.host} onChange={set('host')} placeholder="localhost" />
              <Field label="Puerto" value={form.port} onChange={set('port')} placeholder={form.dbType === 'postgres' ? '5432' : '3306'} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Field label="Usuario" value={form.user} onChange={set('user')} placeholder="root" />
              <Field label="Contraseña" value={form.password} onChange={set('password')} type="password" placeholder="••••••••" />
            </div>
            <Field label="Base de datos (opcional)" value={form.database} onChange={set('database')} placeholder="Dejar vacío para ver todas" />
            
            {/* SSL Configuration */}
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 4 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginBottom: 10 }}>
                <input 
                  type="checkbox" 
                  checked={form.ssl} 
                  onChange={e => setForm(f => ({ ...f, ssl: e.target.checked }))}
                  style={{ cursor: 'pointer' }}
                />
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
                  Habilitar SSL/TLS
                </span>
              </label>
              
              {form.ssl && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingLeft: 24 }}>
                  <TextAreaField 
                    label="CA Certificate (opcional)" 
                    value={form.sslCa} 
                    onChange={set('sslCa')} 
                    placeholder="-----BEGIN CERTIFICATE-----&#10;...&#10;-----END CERTIFICATE-----"
                    rows={3}
                  />
                  <TextAreaField 
                    label="Client Certificate (opcional)" 
                    value={form.sslCert} 
                    onChange={set('sslCert')} 
                    placeholder="-----BEGIN CERTIFICATE-----&#10;...&#10;-----END CERTIFICATE-----"
                    rows={3}
                  />
                  <TextAreaField 
                    label="Client Key (opcional)" 
                    value={form.sslKey} 
                    onChange={set('sslKey')} 
                    placeholder="-----BEGIN PRIVATE KEY-----&#10;...&#10;-----END PRIVATE KEY-----"
                    rows={3}
                  />
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', fontStyle: 'italic' }}>
                    💡 Los certificados se almacenan cifrados con AES-256-GCM
                  </div>
                </div>
              )}
            </div>
            
            <Field label="Nombre del perfil (para guardar)" value={form.name} onChange={set('name')} placeholder="Mi servidor local" />

            {/* Color picker */}
            <div>
              <label style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: 7 }}>Color de la tarjeta</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {COLORS.map(c => (
                  <button key={c.id} onClick={() => setForm(f => ({ ...f, color: c.id }))} title={c.id}
                    style={{ width: 22, height: 22, borderRadius: '50%', background: c.hex, border: 'none', cursor: 'pointer', outline: form.color === c.id ? '3px solid #fff' : '3px solid transparent', outlineOffset: 1, transition: 'all 0.15s', transform: form.color === c.id ? 'scale(1.25)' : 'scale(1)' }}
                  />
                ))}
              </div>
            </div>

            {error && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 6, background: 'var(--red-dim)', color: 'var(--red)', fontSize: 12 }}>
                <AlertCircle size={13} /> {error}
              </div>
            )}
            {success && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 6, background: 'var(--green-dim)', color: 'var(--green)', fontSize: 12 }}>
                <CheckCircle size={13} /> Conectado exitosamente
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <button onClick={handleSave} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 6, background: 'var(--bg-hover)', color: 'var(--text-secondary)', fontSize: 12, fontWeight: 500, cursor: 'pointer', border: '1px solid var(--border)', transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-active)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'var(--bg-hover)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
              >
                <Save size={12} /> Guardar perfil
              </button>

              <button
                onClick={handleConnect}
                disabled={loading}
                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '8px 20px', borderRadius: 6, background: loading ? 'var(--accent-dim)' : 'var(--accent)', color: '#fff', fontSize: 13, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', transition: 'all 0.15s' }}
                onMouseEnter={e => { if (!loading) e.currentTarget.style.background = 'var(--accent-hover)'; }}
                onMouseLeave={e => { if (!loading) e.currentTarget.style.background = 'var(--accent)'; }}
              >
                {loading ? <><Loader size={13} className="animate-spin" /> Conectando...</> : <><Database size={13} /> Conectar</>}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        style={{
          background: 'var(--bg-input)', border: '1px solid var(--border)',
          borderRadius: 6, padding: '7px 10px',
          color: 'var(--text-primary)', fontSize: 13,
          transition: 'border-color 0.15s', width: '100%',
        }}
        onFocus={e => e.target.style.borderColor = 'var(--accent)'}
        onBlur={e => e.target.style.borderColor = 'var(--border)'}
      />
    </div>
  );
}

function TextAreaField({ label, value, onChange, placeholder, rows = 3 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</label>
      <textarea
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        style={{
          background: 'var(--bg-input)', border: '1px solid var(--border)',
          borderRadius: 6, padding: '7px 10px',
          color: 'var(--text-primary)', fontSize: 11,
          transition: 'border-color 0.15s', width: '100%',
          fontFamily: 'monospace',
          resize: 'vertical',
        }}
        onFocus={e => e.target.style.borderColor = 'var(--accent)'}
        onBlur={e => e.target.style.borderColor = 'var(--border)'}
      />
    </div>
  );
}
