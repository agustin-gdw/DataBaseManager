import { useState, useCallback, useEffect } from 'react';

const MAX = 200;

export function useQueryHistory(userId) {
  const [history, setHistory] = useState([]);

  // Normalize DB row → UI shape
  const normalize = (r) => ({
    id:       r.id,
    sql:      r.sql_text,
    database: r.database_name,
    ok:       r.ok,
    elapsed:  r.elapsed,
    rowCount: r.row_count,
    error:    r.error_msg,
    ts:       r.executed_at,
  });

  // Load from PostgreSQL on mount / user change
  useEffect(() => {
    if (!userId) { setHistory([]); return; }
    window.electronAPI.appGetQueryHistory(userId, MAX).then(res => {
      if (res.ok) setHistory(res.data.map(normalize));
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const addEntry = useCallback(async (entry) => {
    if (!userId) return;
    const res = await window.electronAPI.appAddQueryHistory(userId, entry);
    if (res.ok) {
      setHistory(prev => [normalize(res.data), ...prev].slice(0, MAX));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const removeEntry = useCallback(async (id) => {
    if (!userId) return;
    await window.electronAPI.appDeleteQueryHistoryEntry(userId, id);
    setHistory(prev => prev.filter(e => e.id !== id));
  }, [userId]);

  const clearHistory = useCallback(async () => {
    if (!userId) return;
    await window.electronAPI.appClearQueryHistory(userId);
    setHistory([]);
  }, [userId]);

  return { history, addEntry, clearHistory, removeEntry };
}
