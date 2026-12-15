const { app, BrowserWindow, Menu, shell, dialog, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { RansomwareProtectionService } = require('./security-main.cjs');

function openTroubleshooting() {
  try {
    const candidates = app.isPackaged
      ? [
          // Preferred: unpacked docs alongside asar
          path.join(process.resourcesPath, 'app.asar.unpacked', 'docs', 'TROUBLESHOOTING.md'),
          // Some configurations may place unpacked files directly under resources
          path.join(process.resourcesPath, 'docs', 'TROUBLESHOOTING.md')
        ]
      : [
          // Dev path
          path.join(__dirname, 'docs', 'TROUBLESHOOTING.md')
        ];

    for (const p of candidates) {
      if (fs.existsSync(p)) {
        return shell.openPath(p).then(err => {
          if (err) {
            dialog.showErrorBox('Unable to open Troubleshooting', err);
          }
        });
      }
    }

    dialog.showErrorBox('Troubleshooting File Not Found', 'Could not locate TROUBLESHOOTING.md in the application bundle.');
  } catch (e) {
    dialog.showErrorBox('Error', String(e));
  }
}

function buildMenu() {
  const template = [
    ...(process.platform === 'darwin'
      ? [{
          label: app.name,
          submenu: [
            { role: 'about' },
            { type: 'separator' },
            { role: 'hide' },
            { role: 'hideOthers' },
            { role: 'unhide' },
            { type: 'separator' },
            { role: 'quit' }
          ]
        }]
      : []),
    { role: 'fileMenu' },
    { role: 'editMenu' },
    { role: 'viewMenu' },
    { role: 'windowMenu' },
    {
      role: 'help',
      submenu: [
        {
          label: 'Troubleshooting',
          click: () => {
            const docPath = path.join(__dirname, 'docs', 'TROUBLESHOOTING.md');
            shell.openPath(docPath);
          }
        }
      ]
    }
  ];
  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

function createWindow() {
  const isDev = process.env.NODE_ENV === 'development';

  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false, // Need to disable sandbox for IPC
      preload: path.join(__dirname, 'preload.cjs'),
      devTools: isDev
    }
  });

  // Load the app
  if (isDev) {
    window.loadURL('http://localhost:5173');
  } else {
    window.loadFile(path.join(__dirname, 'dist/index.html'));
  }
  
  return window;
}

// Security service instance
let securityService = null;
let mainWindow = null;

function initializeSecurity() {
  try {
    const quarantineDir = path.join(require('os').homedir(), '.entgradesec', 'quarantine');
    securityService = new RansomwareProtectionService(quarantineDir);
    
    // Set up event listeners
    securityService.on('threat-detected', (threat) => {
      console.log('Threat detected:', threat);
      if (mainWindow) {
        mainWindow.webContents.send('security-update', securityService.getRealtimeStats());
      }
    });
    
    securityService.on('protection-started', () => {
      console.log('Ransomware protection started');
      if (mainWindow) {
        mainWindow.webContents.send('security-update', securityService.getRealtimeStats());
      }
    });
    
    // Local administrator-managed configuration; no renderer-supplied file paths.
    const configPath = path.join(app.getPath('userData'), 'ransomshield.json');
    let config = { watchPaths: [], canaries: [] };
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      if (!Array.isArray(parsed.watchPaths) || !Array.isArray(parsed.canaries) ||
          ![...parsed.watchPaths, ...parsed.canaries].every(p => typeof p === 'string' && path.isAbsolute(p))) {
        throw new Error('Invalid RansomShield configuration');
      }
      config = parsed;
    }
    securityService.configuredPaths = [...new Set(config.watchPaths.map(p => fs.realpathSync(p)))];
    for (const p of config.canaries) {
      const resolved = fs.realpathSync(p);
      if (!fs.statSync(resolved).isFile() || !securityService.configuredPaths.some(root => {
        const relative = path.relative(root, resolved);
        return relative && relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
      })) throw new Error('Canary must be an existing file inside a configured directory');
      securityService.registerCanary(resolved);
    }
    for (const event of ['monitoring-state-changed', 'monitoring-error', 'protection-stopped']) {
      securityService.on(event, () => {
        if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('security-update', securityService.getRealtimeStats());
      });
    }
    if (securityService.configuredPaths.length) securityService.startProtection(securityService.configuredPaths);
    
    console.log('Security service initialized successfully');
  } catch (error) {
    console.error('Failed to initialize security service:', error);
    if (securityService) { securityService.destroy(); securityService = null; }
  }
}

// Authentication state management
let authenticationManager = null;
let currentAuthSession = null;

async function initializeAuth() {
  try {
    // Dynamically import the authentication module
    const { AuthenticationManager } = await import('./src/auth/authentication-manager.js');
    const configPath = path.join(__dirname, 'auth-config.json');

    if (fs.existsSync(configPath)) {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      authenticationManager = new AuthenticationManager(config);
      await authenticationManager.initialize();
      console.log('Authentication manager initialized');

      // Listen for auth events
      authenticationManager.on('session-expired', () => {
        currentAuthSession = null;
        if (mainWindow) {
          mainWindow.webContents.send('auth-session-expired');
        }
      });
    }
  } catch (error) {
    console.error('Failed to initialize authentication:', error);
  }
}

// IPC handlers
function setupIPCHandlers() {
  // Security handlers
  ipcMain.handle('get-security-data', () => {
    if (securityService) {
      return securityService.getRealtimeStats();
    }
    return null;
  });

  ipcMain.handle('start-protection', () => {
    if (securityService) {
      if (!securityService.configuredPaths?.length) return false;
      securityService.startProtection(securityService.configuredPaths);
      return true;
    }
    return false;
  });

  ipcMain.handle('stop-protection', () => {
    if (securityService) {
      securityService.stopProtection();
      return true;
    }
    return false;
  });

  ipcMain.handle('get-ransomshield-plan', (event, threatId) => {
    if (!mainWindow || event.sender !== mainWindow.webContents || typeof threatId !== 'string') return null;
    return securityService?.getContainmentPlan(threatId) ?? null;
  });

  // Authentication handlers
  ipcMain.handle('auth-login', async (event, provider, credentials) => {
    if (!authenticationManager) {
      return { success: false, error: 'Authentication not initialized' };
    }

    try {
      const result = await authenticationManager.login(provider, credentials);
      if (result.success) {
        currentAuthSession = result.session;
        return { success: true, session: result.session };
      }
      return result;
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('auth-logout', async () => {
    if (authenticationManager && currentAuthSession) {
      await authenticationManager.logout();
      currentAuthSession = null;
      return { success: true };
    }
    return { success: false, error: 'No active session' };
  });

  ipcMain.handle('auth-get-session', () => {
    return currentAuthSession;
  });

  ipcMain.handle('auth-verify-mfa', async (event, provider, mfaData) => {
    if (!authenticationManager) {
      return { success: false, error: 'Authentication not initialized' };
    }

    try {
      let result;
      if (provider === 'auth0') {
        const { Auth0Service } = await import('./src/auth/auth0-service-simple.js');
        const configPath = path.join(__dirname, 'auth-config.json');
        const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        const auth0 = new Auth0Service(config.providers.auth0);
        result = await auth0.loginWithMFA(mfaData.mfaToken, mfaData.otp);
      } else if (provider === 'okta') {
        const { OktaService } = await import('./src/auth/okta-service-simple.js');
        const configPath = path.join(__dirname, 'auth-config.json');
        const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        const okta = new OktaService(config.providers.okta);
        result = await okta.verifyMFA(mfaData.stateToken, mfaData.factorId, mfaData.passCode);
      } else {
        result = { success: false, error: 'Unsupported provider for MFA' };
      }

      if (result.success) {
        currentAuthSession = result.session;
      }
      return result;
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('auth-change-password', async (event, username, oldPassword, newPassword) => {
    if (!authenticationManager) {
      return { success: false, error: 'Authentication not initialized' };
    }

    try {
      // Only supported for Active Directory
      const { ActiveDirectoryService } = await import('./src/auth/active-directory.js');
      const configPath = path.join(__dirname, 'auth-config.json');
      const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      const ad = new ActiveDirectoryService(config.providers.activeDirectory);
      await ad.connect();
      const success = await ad.changePassword(username, oldPassword, newPassword);
      ad.disconnect();
      return { success };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('auth-refresh-token', async () => {
    if (!currentAuthSession) {
      return { success: false, error: 'No active session' };
    }

    try {
      const result = await authenticationManager.refreshSession();
      if (result) {
        currentAuthSession = result;
        return { success: true, session: result };
      }
      return { success: false, error: 'Token refresh failed' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
}

app.whenReady().then(async () => {
  buildMenu();
  mainWindow = createWindow();
  setupIPCHandlers();
  initializeSecurity();
  await initializeAuth();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0 && app.isReady()) {
    createWindow();
  }
});