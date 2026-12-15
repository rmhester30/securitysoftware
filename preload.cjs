// Secure preload script with security-focused APIs
const { contextBridge, ipcRenderer } = require('electron');

// Expose security APIs to the renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  // Security data retrieval
  getSecurityData: () => ipcRenderer.invoke('get-security-data'),
  getRansomShieldPlan: (threatId) => ipcRenderer.invoke('get-ransomshield-plan', threatId),

  // Protection controls
  startProtection: () => ipcRenderer.invoke('start-protection'),
  stopProtection: () => ipcRenderer.invoke('stop-protection'),

  // Security event listeners
  onSecurityUpdate: (callback) => {
    ipcRenderer.on('security-update', (event, data) => callback(data));
  },

  // Remove security event listeners
  removeSecurityListeners: () => {
    ipcRenderer.removeAllListeners('security-update');
  },

  // Authentication APIs
  auth: {
    login: (provider, credentials) => ipcRenderer.invoke('auth-login', provider, credentials),
    logout: () => ipcRenderer.invoke('auth-logout'),
    getSession: () => ipcRenderer.invoke('auth-get-session'),
    verifyMFA: (provider, mfaData) => ipcRenderer.invoke('auth-verify-mfa', provider, mfaData),
    changePassword: (username, oldPassword, newPassword) =>
      ipcRenderer.invoke('auth-change-password', username, oldPassword, newPassword),
    refreshToken: () => ipcRenderer.invoke('auth-refresh-token'),

    // Auth event listeners
    onSessionExpired: (callback) => {
      ipcRenderer.on('auth-session-expired', () => callback());
    },

    removeAuthListeners: () => {
      ipcRenderer.removeAllListeners('auth-session-expired');
    }
  }
});

// Legacy API for compatibility
contextBridge.exposeInMainWorld('api', {
  ping: () => 'pong'
});
