import { useState, useCallback } from 'react';

const PROFILES_KEY = 'mysql_mgr_profiles';

function loadProfiles() {
  try { return JSON.parse(localStorage.getItem(PROFILES_KEY) || '[]'); }
  catch { return []; }
}

export function useConnections() {
  const [connections, setConnections] = useState([]);
  const [savedProfiles, setSavedProfiles] = useState(loadProfiles);

  const addConnection = useCallback(async (config) => {
    const api = window.electronAPI;
    const result = api
      ? await api.dbConnect(config)
      : { ok: false, error: 'Electron API not available (open in Electron)' };

    if (result.ok) {
      setConnections(prev => [
        ...prev,
        { id: result.id, config, label: `${config.user}@${config.host}` },
      ]);
    }
    return result;
  }, []);

  const removeConnection = useCallback(async (id) => {
    window.electronAPI?.dbDisconnect(id);
    setConnections(prev => prev.filter(c => c.id !== id));
  }, []);

  const saveProfile = useCallback((profile) => {
    setSavedProfiles(prev => {
      const next = profile.id
        ? prev.map(p => p.id === profile.id ? profile : p)
        : [...prev, { ...profile, id: Date.now().toString() }];
      localStorage.setItem(PROFILES_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const deleteProfile = useCallback((id) => {
    setSavedProfiles(prev => {
      const next = prev.filter(p => p.id !== id);
      localStorage.setItem(PROFILES_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return { connections, savedProfiles, addConnection, removeConnection, saveProfile, deleteProfile };
}
