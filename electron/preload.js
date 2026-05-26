const { contextBridge, ipcRenderer } = require('electron');

// Helper para escuchar eventos del main process
function onMain(channel, cb) {
  const sub = (_, data) => cb(data);
  ipcRenderer.on(channel, sub);
  return () => ipcRenderer.removeListener(channel, sub);
}

contextBridge.exposeInMainWorld('electronAPI', {
  // Window
  windowMinimize: () => ipcRenderer.send('window-minimize'),
  windowMaximize: () => ipcRenderer.send('window-maximize'),
  windowClose: () => ipcRenderer.send('window-close'),

  // DB
  dbConnect: (config) => ipcRenderer.invoke('db-connect', config),
  dbDisconnect: (id) => ipcRenderer.invoke('db-disconnect', id),
  dbGetDatabases: (id) => ipcRenderer.invoke('db-get-databases', id),
  dbGetTables: (id, database) => ipcRenderer.invoke('db-get-tables', { id, database }),
  dbGetColumns: (id, database, table) => ipcRenderer.invoke('db-get-columns', { id, database, table }),
  dbGetIndexes: (id, database, table) => ipcRenderer.invoke('db-get-indexes', { id, database, table }),
  dbQuery: (id, sql, database) => ipcRenderer.invoke('db-query', { id, sql, database }),
  dbTableData: (id, database, table, limit, offset) =>
    ipcRenderer.invoke('db-table-data', { id, database, table, limit, offset }),
  dbServerInfo: (id) => ipcRenderer.invoke('db-server-info', id),
  dbGlobalSearch: (id, database, term, limit) =>
    ipcRenderer.invoke('db-global-search', { id, database, term, limit }),
  dbGetErd: (id, database) => ipcRenderer.invoke('db-get-erd', { id, database }),

  // Init status (para detectar error de red al arrancar)
  appInitStatus: () => ipcRenderer.invoke('app-init-status'),

  // App internal DB (users + saved connections)
  appGetUsers: ()              => ipcRenderer.invoke('app-get-users'),
  appCreateUser: (data)        => ipcRenderer.invoke('app-create-user', data),
  appUpdateUser: (data)        => ipcRenderer.invoke('app-update-user', data),
  appDeleteUser: (id)          => ipcRenderer.invoke('app-delete-user', id),
  appVerifyPassword: (email, password)  => ipcRenderer.invoke('app-verify-password', { email, password }),
  appGetConnections: (userId)  => ipcRenderer.invoke('app-get-connections', userId),
  appCreateConnection: (userId, data) => ipcRenderer.invoke('app-create-connection', { userId, data }),
  appUpdateConnection: (id, data)     => ipcRenderer.invoke('app-update-connection', { id, data }),
  appDeleteConnection: (id)           => ipcRenderer.invoke('app-delete-connection', id),
  appTouchConnection: (id)            => ipcRenderer.invoke('app-touch-connection', id),

  // Query history
  appAddQueryHistory:         (userId, entry)  => ipcRenderer.invoke('app-add-query-history', { userId, entry }),
  appGetQueryHistory:         (userId, limit)  => ipcRenderer.invoke('app-get-query-history', { userId, limit }),
  appDeleteQueryHistoryEntry: (userId, id)     => ipcRenderer.invoke('app-delete-query-history-entry', { userId, id }),
  appClearQueryHistory:       (userId)         => ipcRenderer.invoke('app-clear-query-history', userId),

  // Invitations & sharing
  appSendInvitation:          (fromUserId, toEmail, connectionId) =>
    ipcRenderer.invoke('app-send-invitation', { fromUserId, toEmail, connectionId }),
  appGetPendingInvitations:   (userId)         => ipcRenderer.invoke('app-get-pending-invitations', userId),
  appGetSentInvitations:      (userId)         => ipcRenderer.invoke('app-get-sent-invitations', userId),
  appRespondInvitation:       (invitationId, userId, accept) =>
    ipcRenderer.invoke('app-respond-invitation', { invitationId, userId, accept }),
  appGetSharedConnections:    (userId)         => ipcRenderer.invoke('app-get-shared-connections', userId),
  appGetConnectionSharedWith: (connectionId)   => ipcRenderer.invoke('app-get-connection-shared-with', connectionId),
  appRevokeAccess:            (connectionId, targetUserId) =>
    ipcRenderer.invoke('app-revoke-access', { connectionId, targetUserId }),
  appCancelInvitation:        (invitationId, fromUserId) =>
    ipcRenderer.invoke('app-cancel-invitation', { invitationId, fromUserId }),

  // Auto-updater
  onUpdateStatus:   (cb) => onMain('update-status', cb),
  installUpdate:    ()   => ipcRenderer.invoke('update-install-now'),
  appVersion:       ()   => ipcRenderer.invoke('app-get-version'),
});
