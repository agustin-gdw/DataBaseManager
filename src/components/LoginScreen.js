import React, { useState, useRef, useEffect } from 'react';
import { Database, Mail, Lock, Eye, EyeOff, UserCircle2, LogIn, UserPlus, WifiOff, RefreshCw } from 'lucide-react';

const AVATAR_COLORS = [
  { id: 'blue',   hex: '#6c8bef' }, { id: 'purple', hex: '#a78bfa' },
  { id: 'cyan',   hex: '#22d3ee' }, { id: 'green',  hex: '#4ade80' },
  { id: 'yellow', hex: '#fbbf24' }, { id: 'orange', hex: '#fb923c' },
  { id: 'red',    hex: '#f87171' }, { id: 'pink',   hex: '#f472b6' },
];

const getColor = (id) => AVATAR_COLORS.find(c => c.id === id)?.hex || '#6c8bef';

function Initials({ name, color, size = 48 }) {
  const initials = name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?';
  return (
    <div style={{
      width: size, height: size, borderRadius: size * 0.28,
      background: `${color}22`, border: `2px solid ${color}55`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.36, fontWeight: 700, color, flexShrink: 0,
      letterSpacing: '-0.5px',
    }}>
      {initials}
    </div>
  );
}

export default function LoginScreen({ onLogin }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({
    email: '',
    password: '',
    displayName: '',
    avatarColor: 'blue',
  });
  const [error, setError]           = useState('');
  const [loading, setLoading]       = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [netError, setNetError]     = useState(null); // error de red al iniciar
  const [retrying, setRetrying]     = useState(false);
  const emailRef = useRef(null);

  // Verificar estado de conexión al montar
  useEffect(() => {
    window.electronAPI.appInitStatus().then(res => {
      if (!res.ok) setNetError(res.error);
    });
  }, []);

  const retryConnection = async () => {
    setRetrying(true);
    const res = await window.electronAPI.appInitStatus();
    if (res.ok) setNetError(null);
    else setNetError(res.error);
    setRetrying(false);
  };

  useEffect(() => {
    setTimeout(() => emailRef.current?.focus(), 100);
  }, [mode]);

  const set = (k) => (e) => {
    setForm(f => ({ ...f, [k]: e.target.value }));
    setError('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!form.email.trim()) { setError('Ingresa tu correo electrónico'); return; }
    if (!form.password) { setError('Ingresa tu contraseña'); return; }
    
    setLoading(true);
    setError('');
    
    try {
      const res = await window.electronAPI.appVerifyPassword(form.email.trim(), form.password);
      if (res.ok && res.valid && res.user) {
        onLogin(res.user);
      } else {
        setError(res.error || 'Credenciales incorrectas');
      }
    } catch (err) {
      setError('Error al iniciar sesión: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!form.displayName.trim()) { setError('Ingresa tu nombre completo'); return; }
    if (!form.email.trim()) { setError('Ingresa tu correo electrónico'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { setError('Correo electrónico inválido'); return; }
    if (!form.password) { setError('Ingresa una contraseña'); return; }
    if (form.password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres'); return; }
    
    setLoading(true);
    setError('');
    
    try {
      const res = await window.electronAPI.appCreateUser({
        displayName: form.displayName.trim(),
        email: form.email.trim(),
        avatarColor: form.avatarColor,
        password: form.password,
      });
      
      if (res.ok && res.data) {
        onLogin(res.data);
      } else {
        setError(res.error || 'Error al crear la cuenta');
      }
    } catch (err) {
      setError('Error al registrarse: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const color = getColor(form.avatarColor);

  return (
    <div style={{ 
      height: '100%', width: '100%', background: 'var(--bg-base)', 
      display: 'flex', flexDirection: 'column', alignItems: 'center', 
      justifyContent: 'center', padding: 24, overflowY: 'auto' 
    }}>
      {/* Network Error Banner */}
      {netError && (
        <div style={{
          width: '100%', maxWidth: 480, marginBottom: 20,
          background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.4)',
          borderRadius: 12, padding: '16px 18px',
          display: 'flex', flexDirection: 'column', gap: 10,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <WifiOff size={18} color="#f87171" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: '#f87171' }}>
              Sin conexión al servidor
            </span>
          </div>
          <div style={{
            fontSize: 12, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: 1.6,
            wordBreak: 'break-word',
          }}>
            {netError}
          </div>
          <button
            onClick={retryConnection}
            disabled={retrying}
            style={{
              alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600,
              background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.35)',
              color: '#f87171', cursor: retrying ? 'not-allowed' : 'pointer',
              opacity: retrying ? 0.6 : 1, transition: 'opacity 0.15s',
            }}
          >
            <RefreshCw size={13} style={{ animation: retrying ? 'spin 0.8s linear infinite' : 'none' }} />
            {retrying ? 'Reintentando...' : 'Reintentar conexión'}
          </button>
        </div>
      )}

      {/* Logo */}
      <div className="animate-fade-scale" style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', 
        marginBottom: 40, gap: 12 
      }}>
        <div style={{ 
          width: 56, height: 56, borderRadius: 16, 
          background: 'var(--accent-dim)', border: '1px solid rgba(108,139,239,0.3)', 
          display: 'flex', alignItems: 'center', justifyContent: 'center' 
        }}>
          <Database size={26} color="var(--accent)" />
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.5px', lineHeight: 1 }}>
            <span style={{ color: 'var(--text-primary)' }}>DataBase </span>
            <span style={{ background: 'linear-gradient(135deg, #6c8bef, #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Manager</span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, letterSpacing: '2px', textTransform: 'uppercase' }}>
            Rython Technologies
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
            {mode === 'login' ? 'Inicia sesión para continuar' : 'Crea tu cuenta para comenzar'}
          </div>
        </div>
      </div>

      {/* Form Card */}
      <div className="animate-fade-scale" style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ 
          background: 'var(--bg-card)', border: '1px solid var(--border)', 
          borderRadius: 16, overflow: 'hidden', boxShadow: 'var(--shadow)' 
        }}>
          <div style={{ height: 4, background: `linear-gradient(90deg, ${color}, ${color}88)` }} />
          
          <div style={{ padding: '28px 28px', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Mode Toggle */}
            <div style={{ 
              display: 'flex', gap: 8, background: 'var(--bg-hover)', 
              borderRadius: 10, padding: 4 
            }}>
              <button
                onClick={() => { setMode('login'); setError(''); }}
                style={{
                  flex: 1, padding: '8px 12px', borderRadius: 7,
                  background: mode === 'login' ? 'var(--bg-card)' : 'transparent',
                  color: mode === 'login' ? 'var(--text-primary)' : 'var(--text-muted)',
                  fontSize: 13, fontWeight: 600, cursor: 'pointer',
                  border: mode === 'login' ? '1px solid var(--border)' : 'none',
                  transition: 'all 0.15s', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', gap: 6,
                  boxShadow: mode === 'login' ? 'var(--shadow-sm)' : 'none',
                }}
              >
                <LogIn size={14} /> Iniciar sesión
              </button>
              <button
                onClick={() => { setMode('register'); setError(''); }}
                style={{
                  flex: 1, padding: '8px 12px', borderRadius: 7,
                  background: mode === 'register' ? 'var(--bg-card)' : 'transparent',
                  color: mode === 'register' ? 'var(--text-primary)' : 'var(--text-muted)',
                  fontSize: 13, fontWeight: 600, cursor: 'pointer',
                  border: mode === 'register' ? '1px solid var(--border)' : 'none',
                  transition: 'all 0.15s', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', gap: 6,
                  boxShadow: mode === 'register' ? 'var(--shadow-sm)' : 'none',
                }}
              >
                <UserPlus size={14} /> Registrarse
              </button>
            </div>

            {/* Login Form */}
            {mode === 'login' && (
              <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <InputField
                  ref={emailRef}
                  icon={<Mail size={16} />}
                  type="email"
                  placeholder="correo@ejemplo.com"
                  value={form.email}
                  onChange={set('email')}
                  label="Correo electrónico"
                />
                <InputField
                  icon={<Lock size={16} />}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={set('password')}
                  label="Contraseña"
                  showToggle
                  showPassword={showPassword}
                  onTogglePassword={() => setShowPassword(s => !s)}
                />
                
                {error && (
                  <div style={{ 
                    fontSize: 12, color: 'var(--red)', background: 'var(--red-dim)', 
                    borderRadius: 8, padding: '10px 12px', border: '1px solid var(--red)' 
                  }}>
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    width: '100%', padding: '12px', borderRadius: 10,
                    background: loading ? 'var(--bg-hover)' : color,
                    color: '#fff', fontSize: 14, fontWeight: 700,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    transition: 'filter 0.15s', marginTop: 6,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    opacity: loading ? 0.6 : 1,
                  }}
                  onMouseEnter={e => !loading && (e.currentTarget.style.filter = 'brightness(1.1)')}
                  onMouseLeave={e => e.currentTarget.style.filter = 'brightness(1)'}
                >
                  {loading ? (
                    <>
                      <div style={{ 
                        width: 14, height: 14, border: '2px solid #fff', 
                        borderTopColor: 'transparent', borderRadius: '50%', 
                        animation: 'spin 0.6s linear infinite' 
                      }} />
                      Verificando...
                    </>
                  ) : (
                    <>
                      <LogIn size={16} /> Iniciar sesión
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Register Form */}
            {mode === 'register' && (
              <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ 
                  display: 'flex', alignItems: 'center', gap: 12, 
                  padding: '12px', background: 'var(--bg-hover)', 
                  borderRadius: 10, border: '1px solid var(--border)' 
                }}>
                  <Initials name={form.displayName || '?'} color={color} size={40} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 4 }}>
                      Vista previa del perfil
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {form.displayName || 'Tu nombre'}
                    </div>
                  </div>
                </div>

                <InputField
                  ref={emailRef}
                  icon={<UserCircle2 size={16} />}
                  type="text"
                  placeholder="Juan García"
                  value={form.displayName}
                  onChange={set('displayName')}
                  label="Nombre completo"
                />
                
                <InputField
                  icon={<Mail size={16} />}
                  type="email"
                  placeholder="correo@ejemplo.com"
                  value={form.email}
                  onChange={set('email')}
                  label="Correo electrónico"
                />
                
                <InputField
                  icon={<Lock size={16} />}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Mínimo 6 caracteres"
                  value={form.password}
                  onChange={set('password')}
                  label="Contraseña"
                  showToggle
                  showPassword={showPassword}
                  onTogglePassword={() => setShowPassword(s => !s)}
                />

                {/* Avatar color picker */}
                <div>
                  <div style={{ 
                    fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', 
                    textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 
                  }}>
                    Color de avatar
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {AVATAR_COLORS.map(c => (
                      <button 
                        key={c.id} 
                        type="button"
                        onClick={() => setForm(f => ({ ...f, avatarColor: c.id }))}
                        style={{ 
                          width: 28, height: 28, borderRadius: '50%', 
                          background: c.hex, border: 'none', cursor: 'pointer', 
                          outline: form.avatarColor === c.id ? '3px solid #fff' : '3px solid transparent', 
                          outlineOffset: 2, transition: 'all 0.15s', 
                          transform: form.avatarColor === c.id ? 'scale(1.15)' : 'scale(1)' 
                        }}
                      />
                    ))}
                  </div>
                </div>
                
                {error && (
                  <div style={{ 
                    fontSize: 12, color: 'var(--red)', background: 'var(--red-dim)', 
                    borderRadius: 8, padding: '10px 12px', border: '1px solid var(--red)' 
                  }}>
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    width: '100%', padding: '12px', borderRadius: 10,
                    background: loading ? 'var(--bg-hover)' : color,
                    color: '#fff', fontSize: 14, fontWeight: 700,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    transition: 'filter 0.15s', marginTop: 6,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    opacity: loading ? 0.6 : 1,
                  }}
                  onMouseEnter={e => !loading && (e.currentTarget.style.filter = 'brightness(1.1)')}
                  onMouseLeave={e => e.currentTarget.style.filter = 'brightness(1)'}
                >
                  {loading ? (
                    <>
                      <div style={{ 
                        width: 14, height: 14, border: '2px solid #fff', 
                        borderTopColor: 'transparent', borderRadius: '50%', 
                        animation: 'spin 0.6s linear infinite' 
                      }} />
                      Creando cuenta...
                    </>
                  ) : (
                    <>
                      <UserPlus size={16} /> Crear cuenta
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Info footer */}
        <div style={{ 
          textAlign: 'center', marginTop: 16, fontSize: 11, 
          color: 'var(--text-muted)', lineHeight: 1.5 
        }}>
          {mode === 'login' ? (
            <>¿No tienes cuenta? Cambia a <strong>Registrarse</strong> para crear una</>
          ) : (
            <>¿Ya tienes cuenta? Cambia a <strong>Iniciar sesión</strong></>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Input Field Component ──────────────────────────────────────────────────────
const InputField = React.forwardRef(({ 
  icon, type, placeholder, value, onChange, label, 
  showToggle, showPassword, onTogglePassword 
}, ref) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label style={{ 
        fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', 
        textTransform: 'uppercase', letterSpacing: '0.5px' 
      }}>
        {label}
      </label>
      <div style={{ position: 'relative' }}>
        <div style={{ 
          position: 'absolute', left: 12, top: '50%', 
          transform: 'translateY(-50%)', color: 'var(--text-muted)', 
          display: 'flex', pointerEvents: 'none' 
        }}>
          {icon}
        </div>
        <input
          ref={ref}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          style={{
            width: '100%', background: 'var(--bg-input)', 
            border: '1px solid var(--border)', borderRadius: 9, 
            padding: showToggle ? '11px 40px 11px 40px' : '11px 12px 11px 40px', 
            color: 'var(--text-primary)', fontSize: 13, 
            transition: 'border-color 0.15s',
          }}
          onFocus={e => e.target.style.borderColor = 'var(--accent)'}
          onBlur={e => e.target.style.borderColor = 'var(--border)'}
        />
        {showToggle && (
          <button 
            type="button" 
            onClick={onTogglePassword}
            style={{ 
              position: 'absolute', right: 12, top: '50%', 
              transform: 'translateY(-50%)', background: 'none', 
              color: 'var(--text-muted)', display: 'flex', 
              cursor: 'pointer', padding: 4 
            }}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
    </div>
  );
});
