import './style.css'
import './auth-init'

let currentView = 'platform'
let securityData: any = {
  engines: {
    behavioral: { status: 'active', threats: 0, accuracy: 99.7, lastUpdate: 'Live' },
    signature: { status: 'active', threats: 0, accuracy: 98.2, lastUpdate: '2 min ago' },
    heuristic: { status: 'active', threats: 0, accuracy: 97.9, lastUpdate: 'Live' },
    aiMl: { status: 'active', threats: 0, accuracy: 99.9, lastUpdate: 'Live' },
    honeypot: { status: 'active', threats: 0, accuracy: 100, lastUpdate: '15 min ago' }
  },
  activeThreats: [],
  protectionStatus: {
    realTimeScanning: true,
    behaviorMonitoring: true,
    networkTrafficAnalysis: true,
    backupProtection: true,
    processInjectionDetection: true,
    cryptolockerPrevention: true,
    isActive: true,
    uptime: 0
  }
}
let userRole: 'admin' | 'user' = 'admin' // Default to admin for demo purposes
let dropdownStates: Record<string, boolean> = {}
let currentTheme: 'dark' | 'light' = 'dark' // Default to dark theme

// Attack monitoring state
let attackMonitoringActive = true
let realtimeAttacks: AttackEvent[] = []
let attackStats = {
  totalAttacks: 0,
  blockedAttacks: 0,
  attacksByCountry: {} as Record<string, number>,
  attacksByType: {} as Record<string, number>
}

// Types for attack monitoring
interface AttackEvent {
  id: string
  timestamp: Date
  sourceIP: string
  sourceCountry: string
  sourceCity: string
  sourceLatitude: number
  sourceLongitude: number
  targetIP: string
  attackType: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  blocked: boolean
  protocol: string
  port: number
  description: string
}

// Load theme from localStorage on startup
function loadTheme() {
  const savedTheme = localStorage.getItem('entgrade-theme') as 'dark' | 'light' | null
  if (savedTheme && (savedTheme === 'dark' || savedTheme === 'light')) {
    currentTheme = savedTheme
  }
  applyTheme()
}

// Apply theme to document
function applyTheme() {
  document.documentElement.setAttribute('data-theme', currentTheme)
  localStorage.setItem('entgrade-theme', currentTheme)
}

// Toggle between light and dark themes
function toggleTheme() {
  currentTheme = currentTheme === 'dark' ? 'light' : 'dark'
  applyTheme()
  renderApp()
}

function renderApp() {
  document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
    <div class="entgrade-app">
      <div class="sidebar">
        <div class="sidebar-header">
          <div class="logo">
            <div class="logo-icon">
              <img src="./assets/icons/64x64.png" alt="FusionEdge" class="logo-image">
            </div>
            <div class="logo-text">
              <span class="brand">FusionEdge</span>
              <span class="tagline">Enterprise Security</span>
            </div>
          </div>
        </div>
        
        <nav class="sidebar-nav">
          <!-- Platform Overview -->
          <a href="#" class="nav-item ${currentView === 'platform' ? 'active' : ''}" data-view="platform">
            <span class="nav-icon">🏠</span>
            <span class="nav-text">Platform Overview</span>
          </a>
          
          <!-- Endpoint Protection Suite -->
          <div class="nav-dropdown">
            <a href="#" class="nav-item dropdown-toggle ${['endpoint-protection', 'edr', 'device-compliance', 'vulnerability-management', 'ransomware-protection'].includes(currentView) ? 'active' : ''}" data-dropdown="endpoint">
              <span class="nav-icon">🖥️</span>
              <span class="nav-text">Endpoint Protection</span>
              <span class="dropdown-arrow ${dropdownStates.endpoint ? 'expanded' : ''}">▼</span>
            </a>
            <div class="dropdown-menu ${dropdownStates.endpoint ? 'open' : ''}" data-dropdown-content="endpoint">
              <a href="#" class="dropdown-item ${currentView === 'endpoint-protection' ? 'active' : ''}" data-view="endpoint-protection">
                <span class="dropdown-icon">🛡️</span>
                <span class="dropdown-text">Managed EDR</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'device-compliance' ? 'active' : ''}" data-view="device-compliance">
                <span class="dropdown-icon">✅</span>
                <span class="dropdown-text">Device Compliance</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'vulnerability-management' ? 'active' : ''}" data-view="vulnerability-management">
                <span class="dropdown-icon">🔍</span>
                <span class="dropdown-text">Vulnerability Management</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'ransomware-protection' ? 'active' : ''}" data-view="ransomware-protection">
                <span class="dropdown-icon">🚫</span>
                <span class="dropdown-text">Ransomware Protection</span>
              </a>
            </div>
          </div>
          
          <!-- Identity & Access Protection -->
          <div class="nav-dropdown">
            <a href="#" class="nav-item dropdown-toggle ${['identity-protection', 'mfa', 'privileged-access'].includes(currentView) ? 'active' : ''}" data-dropdown="identity">
              <span class="nav-icon">👤</span>
              <span class="nav-text">Identity Protection</span>
              <span class="dropdown-arrow ${dropdownStates.identity ? 'expanded' : ''}">▼</span>
            </a>
            <div class="dropdown-menu ${dropdownStates.identity ? 'open' : ''}" data-dropdown-content="identity">
              <a href="#" class="dropdown-item ${currentView === 'identity-protection' ? 'active' : ''}" data-view="identity-protection">
                <span class="dropdown-icon">🔐</span>
                <span class="dropdown-text">Identity Threat Detection</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'mfa' ? 'active' : ''}" data-view="mfa">
                <span class="dropdown-icon">🔑</span>
                <span class="dropdown-text">Multi-Factor Auth</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'privileged-access' ? 'active' : ''}" data-view="privileged-access">
                <span class="dropdown-icon">👑</span>
                <span class="dropdown-text">Privileged Access</span>
              </a>
            </div>
          </div>
          
          <!-- Threat Detection & Response -->
          <div class="nav-dropdown">
            <a href="#" class="nav-item dropdown-toggle ${['soc-dashboard', 'attack-map', 'threat-hunting', 'incident-response', 'intrusion-detection', 'attack-monitoring', 'executive-dashboard'].includes(currentView) ? 'active' : ''}" data-dropdown="threat-response">
              <span class="nav-icon">🎯</span>
              <span class="nav-text">Threat Response</span>
              <span class="dropdown-arrow ${dropdownStates['threat-response'] ? 'expanded' : ''}">▼</span>
            </a>
            <div class="dropdown-menu ${dropdownStates['threat-response'] ? 'open' : ''}" data-dropdown-content="threat-response">
              <a href="#" class="dropdown-item ${currentView === 'soc-dashboard' ? 'active' : ''}" data-view="soc-dashboard">
                <span class="dropdown-icon">🏢</span>
                <span class="dropdown-text">SOC Dashboard</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'intrusion-detection' ? 'active' : ''}" data-view="intrusion-detection">
                <span class="dropdown-icon">🚨</span>
                <span class="dropdown-text">Intrusion Detection</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'attack-monitoring' ? 'active' : ''}" data-view="attack-monitoring">
                <span class="dropdown-icon">👁️</span>
                <span class="dropdown-text">Attack Monitoring</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'executive-dashboard' ? 'active' : ''}" data-view="executive-dashboard">
                <span class="dropdown-icon">📈</span>
                <span class="dropdown-text">Executive Dashboard</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'attack-map' ? 'active' : ''}" data-view="attack-map">
                <span class="dropdown-icon">🗺️</span>
                <span class="dropdown-text">Global Attack Map</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'threat-hunting' ? 'active' : ''}" data-view="threat-hunting">
                <span class="dropdown-icon">🔎</span>
                <span class="dropdown-text">Threat Hunting</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'incident-response' ? 'active' : ''}" data-view="incident-response">
                <span class="dropdown-icon">🚨</span>
                <span class="dropdown-text">Incident Response</span>
              </a>
            </div>
          </div>
          
          <!-- Security Analytics -->
          <div class="nav-dropdown">
            <a href="#" class="nav-item dropdown-toggle ${['siem', 'compliance', 'reports'].includes(currentView) ? 'active' : ''}" data-dropdown="analytics">
              <span class="nav-icon">📊</span>
              <span class="nav-text">Security Analytics</span>
              <span class="dropdown-arrow ${dropdownStates.analytics ? 'expanded' : ''}">▼</span>
            </a>
            <div class="dropdown-menu ${dropdownStates.analytics ? 'open' : ''}" data-dropdown-content="analytics">
              <a href="#" class="dropdown-item ${currentView === 'siem' ? 'active' : ''}" data-view="siem">
                <span class="dropdown-icon">🧠</span>
                <span class="dropdown-text">Managed SIEM</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'compliance' ? 'active' : ''}" data-view="compliance">
                <span class="dropdown-icon">📋</span>
                <span class="dropdown-text">Compliance Center</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'reports' ? 'active' : ''}" data-view="reports">
                <span class="dropdown-icon">📈</span>
                <span class="dropdown-text">Security Reports</span>
              </a>
            </div>
          </div>
          
          <!-- Financial Security -->
          <div class="nav-dropdown">
            <a href="#" class="nav-item dropdown-toggle ${['secure-banking', 'transaction-monitoring', 'fraud-detection', 'secure-crypto', 'wallet-protection', 'crypto-compliance'].includes(currentView) ? 'active' : ''}" data-dropdown="financial">
              <span class="nav-icon">🏦</span>
              <span class="nav-text">Financial Security</span>
              <span class="dropdown-arrow ${dropdownStates.financial ? 'expanded' : ''}">▼</span>
            </a>
            <div class="dropdown-menu ${dropdownStates.financial ? 'open' : ''}" data-dropdown-content="financial">
              <a href="#" class="dropdown-item ${currentView === 'secure-banking' ? 'active' : ''}" data-view="secure-banking">
                <span class="dropdown-icon">🏛️</span>
                <span class="dropdown-text">Secure Banking</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'transaction-monitoring' ? 'active' : ''}" data-view="transaction-monitoring">
                <span class="dropdown-icon">💳</span>
                <span class="dropdown-text">Transaction Monitoring</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'fraud-detection' ? 'active' : ''}" data-view="fraud-detection">
                <span class="dropdown-icon">🛡️</span>
                <span class="dropdown-text">Fraud Detection</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'secure-crypto' ? 'active' : ''}" data-view="secure-crypto">
                <span class="dropdown-icon">₿</span>
                <span class="dropdown-text">Secure Crypto</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'wallet-protection' ? 'active' : ''}" data-view="wallet-protection">
                <span class="dropdown-icon">🔐</span>
                <span class="dropdown-text">Wallet Protection</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'crypto-compliance' ? 'active' : ''}" data-view="crypto-compliance">
                <span class="dropdown-icon">📊</span>
                <span class="dropdown-text">Crypto Compliance</span>
              </a>
            </div>
          </div>
          
          <!-- Security Training -->
          <a href="#" class="nav-item ${currentView === 'security-training' ? 'active' : ''}" data-view="security-training">
            <span class="nav-icon">🎓</span>
            <span class="nav-text">Security Training</span>
          </a>
          
          <!-- Admin-Only Dropdown -->
          ${userRole === 'admin' ? `
          <div class="nav-dropdown admin-only">
            <a href="#" class="nav-item dropdown-toggle ${['settings', 'admin-dashboard', 'user-management', 'system-logs'].includes(currentView) ? 'active' : ''}" data-dropdown="admin">
              <span class="nav-icon">👤</span>
              <span class="nav-text">Administration</span>
              <span class="admin-badge">ADMIN</span>
              <span class="dropdown-arrow ${dropdownStates.admin ? 'expanded' : ''}">▼</span>
            </a>
            <div class="dropdown-menu ${dropdownStates.admin ? 'open' : ''}" data-dropdown-content="admin">
              <a href="#" class="dropdown-item ${currentView === 'admin-dashboard' ? 'active' : ''}" data-view="admin-dashboard">
                <span class="dropdown-icon">🎛️</span>
                <span class="dropdown-text">Admin Dashboard</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'user-management' ? 'active' : ''}" data-view="user-management">
                <span class="dropdown-icon">👥</span>
                <span class="dropdown-text">User Management</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'system-logs' ? 'active' : ''}" data-view="system-logs">
                <span class="dropdown-icon">📋</span>
                <span class="dropdown-text">System Logs</span>
              </a>
              <a href="#" class="dropdown-item ${currentView === 'settings' ? 'active' : ''}" data-view="settings">
                <span class="dropdown-icon">⚙️</span>
                <span class="dropdown-text">Settings</span>
              </a>
            </div>
          </div>` : `
          <a href="#" class="nav-item ${currentView === 'settings' ? 'active' : ''}" data-view="settings">
            <span class="nav-icon">⚙️</span>
            <span class="nav-text">Settings</span>
          </a>`}
        </nav>
        
        <div class="sidebar-footer">
          <div class="system-info">
            <div class="status-badge online">
              <span class="status-dot"></span>
              <span>System Secure</span>
            </div>
            <div class="version">v2.1.4</div>
          </div>
        </div>
      </div>
      
      <div class="main-content">
        <div class="content-header">
          <div class="page-title">
            <h1>${getPageTitle()}</h1>
            <p class="page-subtitle">${getPageSubtitle()}</p>
          </div>
          <div class="header-actions">
            <button class="header-btn">
              <span>🔄</span>
              Refresh
            </button>
            <button class="header-btn" id="theme-toggle">
              <span>${currentTheme === 'dark' ? '☀️' : '🌙'}</span>
              ${currentTheme === 'dark' ? 'Light' : 'Dark'}
            </button>
            <button class="header-btn primary" id="header-quick-scan">
              <span>🛡️</span>
              Quick Scan
            </button>
            ${userRole === 'admin' ? `
            <div class="header-dropdown">
              <button class="header-btn admin-dropdown-toggle" data-header-dropdown="admin-quick">
                <span>👤</span>
                Admin
                <span class="dropdown-arrow ${dropdownStates['admin-quick'] ? 'expanded' : ''}">▼</span>
              </button>
              <div class="header-dropdown-menu ${dropdownStates['admin-quick'] ? 'open' : ''}" data-header-dropdown-content="admin-quick">
                <a href="#" class="header-dropdown-item" data-view="admin-dashboard">
                  <span>🎛️</span>
                  Admin Dashboard
                </a>
                <a href="#" class="header-dropdown-item" data-view="user-management">
                  <span>👥</span>
                  User Management
                </a>
                <a href="#" class="header-dropdown-item" data-view="system-logs">
                  <span>📋</span>
                  System Logs
                </a>
              </div>
            </div>` : ''}
          </div>
        </div>
        
        <div class="content-body">
          ${renderCurrentView()}
        </div>
      </div>
    </div>
  `
  
  enhancedSetupEventListeners()
}

function getPageTitle(): string {
  const titles: Record<string, string> = {
    platform: 'Platform Overview',
    'endpoint-protection': 'Managed EDR',
    'device-compliance': 'Device Compliance',
    'vulnerability-management': 'Vulnerability Management',
    'identity-protection': 'Identity Threat Detection & Response',
    mfa: 'Multi-Factor Authentication',
    'privileged-access': 'Privileged Access Management',
    'secure-banking': 'Secure Banking Protection',
    'transaction-monitoring': 'Financial Transaction Monitoring',
    'fraud-detection': 'Advanced Fraud Detection',
    'secure-crypto': 'Cryptocurrency Security',
    'wallet-protection': 'Digital Wallet Protection',
    'crypto-compliance': 'Crypto Compliance & Reporting',
    'soc-dashboard': '24/7 SOC Operations Center',
    'attack-map': 'Global Attack Intelligence',
    'threat-hunting': 'Advanced Threat Hunting',
    'incident-response': 'Incident Response Center',
    siem: 'Managed SIEM',
    compliance: 'Compliance Management',
    reports: 'Security Analytics & Reports',
    'security-training': 'Security Awareness Training',
    settings: 'Platform Settings',
    'admin-dashboard': 'Administration Center',
    'user-management': 'User & Role Management',
    'system-logs': 'System Event Logs'
  }
  return titles[currentView] || 'Platform Overview'
}

function getPageSubtitle(): string {
  const subtitles: Record<string, string> = {
    platform: 'Unified cybersecurity platform overview and key performance metrics',
    'endpoint-protection': 'AI-powered endpoint detection, response, and automated threat remediation',
    'device-compliance': 'Device health monitoring, policy enforcement, and compliance validation',
    'vulnerability-management': 'Continuous vulnerability assessment and automated patch management',
    'identity-protection': 'Advanced identity threat detection and response for Microsoft 365 and beyond',
    mfa: 'Zero-trust multi-factor authentication and adaptive access controls',
    'privileged-access': 'Privileged account security and just-in-time access management',
    'soc-dashboard': 'AI-assisted 24/7 security operations center with 8-minute response time',
    'attack-map': 'Real-time global threat intelligence and attack pattern visualization',
    'threat-hunting': 'Proactive threat detection and advanced persistent threat investigation',
    'incident-response': 'Automated incident response workflows and forensic analysis',
    siem: 'AI-powered security information and event management with intelligent alerting',
    compliance: 'Automated compliance monitoring and regulatory reporting framework',
    reports: 'Executive dashboards and detailed security analytics reporting',
    'security-training': 'Interactive phishing simulation and security awareness programs',
    settings: 'Platform configuration and integration management',
    'admin-dashboard': 'Enterprise administration and security policy management',
    'user-management': 'User provisioning, role-based access, and identity lifecycle management',
    'system-logs': 'Comprehensive audit trails and security event logging'
  }
  return subtitles[currentView] || ''
}

function renderCurrentView(): string {
  switch (currentView) {
    case 'platform':
      return renderPlatformOverview()
    case 'endpoint-protection':
      return renderManagedEDR()
    case 'device-compliance':
      return renderDeviceCompliance()
    case 'vulnerability-management':
      return renderVulnerabilityManagement()
    case 'ransomware-protection':
      return renderRansomwareProtection()
    case 'identity-protection':
      return renderIdentityProtection()
    case 'mfa':
      return renderMFA()
    case 'privileged-access':
      return renderPrivilegedAccess()
    case 'soc-dashboard':
      return renderSOCDashboard()
    case 'intrusion-detection':
      return renderIntrusionDetection()
    case 'attack-monitoring':
      return renderAttackMonitoring()
    case 'executive-dashboard':
      return renderExecutiveDashboard()
    case 'attack-map':
      return renderAttackMap()
    case 'threat-hunting':
      return renderThreatHunting()
    case 'incident-response':
      return renderIncidentResponse()
    case 'siem':
      return renderManagedSIEM()
    case 'compliance':
      return renderCompliance()
    case 'reports':
      return renderReports()
    case 'security-training':
      return renderSecurityTraining()
    case 'settings':
      return renderSettings()
    case 'admin-dashboard':
      return userRole === 'admin' ? renderAdminDashboard() : renderAccessDenied()
    case 'user-management':
      return userRole === 'admin' ? renderUserManagement() : renderAccessDenied()
    case 'system-logs':
      return userRole === 'admin' ? renderSystemLogs() : renderAccessDenied()
    case 'dashboard':
      return renderDashboard()
    case 'realtime':
      return renderRealtime()
    case 'scanner':
      return renderScanner()
    case 'firewall':
      return renderFirewall()
    case 'network':
      return renderNetwork()
    case 'threats':
      return renderThreats()
    case 'quarantine':
      return renderQuarantine()
    default:
      return renderPlatformOverview()
  }
}

function renderDashboard(): string {
  return `
    <div class="dashboard-grid">
      <div class="metric-cards">
        <div class="metric-card secure">
          <div class="metric-icon">✅</div>
          <div class="metric-content">
            <div class="metric-value">SECURE</div>
            <div class="metric-label">System Status</div>
            <div class="metric-trend">Last scan: 2 min ago</div>
          </div>
        </div>
        
        <div class="metric-card">
          <div class="metric-icon">🛡️</div>
          <div class="metric-content">
            <div class="metric-value">247</div>
            <div class="metric-label">Threats Blocked Today</div>
            <div class="metric-trend">+12 from yesterday</div>
          </div>
        </div>
        
        <div class="metric-card">
          <div class="metric-icon">📊</div>
          <div class="metric-content">
            <div class="metric-value">99.8%</div>
            <div class="metric-label">Protection Rate</div>
            <div class="metric-trend">Industry leading</div>
          </div>
        </div>
        
        <div class="metric-card">
          <div class="metric-icon">⚡</div>
          <div class="metric-content">
            <div class="metric-value">1.2ms</div>
            <div class="metric-label">Avg Response Time</div>
            <div class="metric-trend">Excellent performance</div>
          </div>
        </div>
      </div>
      
      <div class="chart-section">
        <div class="chart-card">
          <div class="chart-header">
            <h3>Threat Activity (24h)</h3>
            <select class="chart-filter">
              <option>Last 24 hours</option>
              <option>Last 7 days</option>
              <option>Last 30 days</option>
            </select>
          </div>
          <div class="chart-placeholder">
            <div class="chart-bars">
              <div class="bar" style="height: 60%"></div>
              <div class="bar" style="height: 80%"></div>
              <div class="bar" style="height: 40%"></div>
              <div class="bar" style="height: 90%"></div>
              <div class="bar" style="height: 30%"></div>
              <div class="bar" style="height: 70%"></div>
              <div class="bar" style="height: 50%"></div>
            </div>
          </div>
        </div>
        
        <div class="activity-feed">
          <div class="feed-header">
            <h3>Security Events</h3>
            <button class="view-all-btn">View All</button>
          </div>
          <div class="event-list">
            <div class="event-item high">
              <div class="event-type">🔴</div>
              <div class="event-content">
                <div class="event-title">Malware Blocked</div>
                <div class="event-desc">Trojan.Win32.Malware detected and quarantined</div>
                <div class="event-time">2 minutes ago</div>
              </div>
            </div>
            <div class="event-item medium">
              <div class="event-type">🟡</div>
              <div class="event-content">
                <div class="event-title">Suspicious Network Activity</div>
                <div class="event-desc">Unusual outbound connection blocked</div>
                <div class="event-time">15 minutes ago</div>
              </div>
            </div>
            <div class="event-item low">
              <div class="event-type">🔵</div>
              <div class="event-content">
                <div class="event-title">System Scan Completed</div>
                <div class="event-desc">Full system scan - No threats found</div>
                <div class="event-time">1 hour ago</div>
              </div>
            </div>
            <div class="event-item low">
              <div class="event-type">🟢</div>
              <div class="event-content">
                <div class="event-title">Definitions Updated</div>
                <div class="event-desc">Virus definitions updated successfully</div>
                <div class="event-time">3 hours ago</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="quick-actions">
        <div class="action-section">
          <h3>Quick Actions</h3>
          <div class="action-grid">
            <button class="action-btn primary" id="full-scan">
              <span class="action-icon">🔍</span>
              <span class="action-text">Full System Scan</span>
            </button>
            <button class="action-btn" id="quick-scan">
              <span class="action-icon">⚡</span>
              <span class="action-text">Quick Scan</span>
            </button>
            <button class="action-btn" id="update-defs">
              <span class="action-icon">📥</span>
              <span class="action-text">Update Definitions</span>
            </button>
            <button class="action-btn" id="quarantine-view">
              <span class="action-icon">🔒</span>
              <span class="action-text">View Quarantine</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderRealtime(): string {
  return `
    <div class="realtime-protection">
      <div class="protection-status">
        <div class="status-indicator large">
          <div class="status-circle active">
            <span class="status-icon">🛡️</span>
          </div>
          <div class="status-text">
            <h2>Real-time Protection Active</h2>
            <p>Your system is continuously monitored and protected</p>
          </div>
        </div>
      </div>
      
      <div class="protection-modules">
        <div class="module-card active">
          <div class="module-header">
            <span class="module-icon">📁</span>
            <h3>File System Protection</h3>
            <div class="toggle-switch on"></div>
          </div>
          <p>Monitors all file system operations for malicious activity</p>
          <div class="module-stats">
            <span>Files scanned today: 12,847</span>
          </div>
        </div>
        
        <div class="module-card active">
          <div class="module-header">
            <span class="module-icon">🌐</span>
            <h3>Web Protection</h3>
            <div class="toggle-switch on"></div>
          </div>
          <p>Blocks malicious websites and downloads</p>
          <div class="module-stats">
            <span>Threats blocked: 23</span>
          </div>
        </div>
        
        <div class="module-card active">
          <div class="module-header">
            <span class="module-icon">📧</span>
            <h3>Email Protection</h3>
            <div class="toggle-switch on"></div>
          </div>
          <p>Scans email attachments and links</p>
          <div class="module-stats">
            <span>Emails processed: 156</span>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderScanner(): string {
  return `
    <div class="scanner-interface">
      <div class="scan-options">
        <div class="scan-type-grid">
          <button class="scan-type-btn primary">
            <div class="scan-icon">🔍</div>
            <h3>Full System Scan</h3>
            <p>Comprehensive scan of entire system</p>
            <span class="scan-time">~45 minutes</span>
          </button>
          
          <button class="scan-type-btn">
            <div class="scan-icon">⚡</div>
            <h3>Quick Scan</h3>
            <p>Fast scan of critical system areas</p>
            <span class="scan-time">~5 minutes</span>
          </button>
          
          <button class="scan-type-btn">
            <div class="scan-icon">📁</div>
            <h3>Custom Scan</h3>
            <p>Scan specific files or folders</p>
            <span class="scan-time">Variable</span>
          </button>
          
          <button class="scan-type-btn">
            <div class="scan-icon">💿</div>
            <h3>Boot Scan</h3>
            <p>Scan before Windows starts</p>
            <span class="scan-time">Next restart</span>
          </button>
        </div>
      </div>
      
      <div class="scan-history">
        <h3>Recent Scans</h3>
        <div class="history-list">
          <div class="history-item">
            <div class="history-type">Full System Scan</div>
            <div class="history-result clean">Clean</div>
            <div class="history-time">2 hours ago</div>
            <div class="history-details">247,891 files scanned</div>
          </div>
          <div class="history-item">
            <div class="history-type">Quick Scan</div>
            <div class="history-result clean">Clean</div>
            <div class="history-time">Yesterday 3:24 PM</div>
            <div class="history-details">45,231 files scanned</div>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderFirewall(): string {
  return `
    <div class="firewall-interface">
      <div class="firewall-status">
        <div class="status-header">
          <div class="firewall-icon">🧱</div>
          <div>
            <h2>Firewall Protection</h2>
            <p class="status-active">Active and monitoring all network traffic</p>
          </div>
          <div class="toggle-switch on large"></div>
        </div>
      </div>
      
      <div class="firewall-stats">
        <div class="stat-card">
          <div class="stat-value">1,247</div>
          <div class="stat-label">Connections Blocked</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">98.2%</div>
          <div class="stat-label">Block Rate</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">342</div>
          <div class="stat-label">Active Rules</div>
        </div>
      </div>
      
      <div class="firewall-rules">
        <div class="rules-header">
          <h3>Active Rules</h3>
          <button class="add-rule-btn">+ Add Rule</button>
        </div>
        <div class="rules-list">
          <div class="rule-item">
            <div class="rule-type block">BLOCK</div>
            <div class="rule-details">
              <div class="rule-name">Suspicious IP Range</div>
              <div class="rule-desc">192.168.1.100-200 → Block all traffic</div>
            </div>
            <div class="rule-actions">
              <button class="rule-edit">Edit</button>
              <button class="rule-delete">Delete</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderNetwork(): string {
  return `
    <div class="network-monitor">
      <div class="network-overview">
        <div class="connection-status">
          <div class="status-icon online">🟢</div>
          <div>
            <h3>Network Connection: Secure</h3>
            <p>All traffic is being monitored and filtered</p>
          </div>
        </div>
      </div>
      
      <div class="network-activity">
        <h3>Real-time Network Activity</h3>
        <div class="activity-table">
          <div class="table-header">
            <div class="col">Process</div>
            <div class="col">Direction</div>
            <div class="col">Address</div>
            <div class="col">Status</div>
          </div>
          <div class="table-row">
            <div class="col">chrome.exe</div>
            <div class="col">⬆️ Outbound</div>
            <div class="col">google.com:443</div>
            <div class="col allowed">Allowed</div>
          </div>
          <div class="table-row">
            <div class="col">suspicious.exe</div>
            <div class="col">⬆️ Outbound</div>
            <div class="col">malware-c2.net:8080</div>
            <div class="col blocked">Blocked</div>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderThreats(): string {
  return `
    <div class="threat-intelligence">
      <div class="threat-summary">
        <div class="threat-level high">
          <div class="level-indicator"></div>
          <div>
            <h3>Current Threat Level: HIGH</h3>
            <p>Multiple active campaigns detected globally</p>
          </div>
        </div>
      </div>
      
      <div class="threat-feed">
        <h3>Latest Threat Intelligence</h3>
        <div class="threat-list">
          <div class="threat-item critical">
            <div class="threat-severity">CRITICAL</div>
            <div class="threat-content">
              <h4>Zero-day Exploit in Popular Software</h4>
              <p>CVE-2024-12345 - Remote code execution vulnerability</p>
              <span class="threat-time">15 minutes ago</span>
            </div>
          </div>
          <div class="threat-item high">
            <div class="threat-severity">HIGH</div>
            <div class="threat-content">
              <h4>New Ransomware Campaign</h4>
              <p>BlackCat variant targeting enterprise networks</p>
              <span class="threat-time">2 hours ago</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderAttackMap(): string {
  const currentAttacks = realtimeAttacks.slice(-10)
  const topCountries = Object.entries(attackStats.attacksByCountry)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
  
  return `
    <div class="attack-map-interface">
      <div class="attack-map-controls">
        <div class="map-filters">
          <select class="attack-filter" id="attack-type-filter">
            <option value="all">All Attack Types</option>
            <option value="brute-force">Brute Force</option>
            <option value="ddos">DDoS</option>
            <option value="malware">Malware</option>
            <option value="phishing">Phishing</option>
            <option value="intrusion">Intrusion Attempt</option>
          </select>
          <select class="severity-filter" id="severity-filter">
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <button class="map-control-btn" id="pause-monitoring">
            <span>${attackMonitoringActive ? '⏸️' : '▶️'}</span>
            ${attackMonitoringActive ? 'Pause' : 'Resume'}
          </button>
        </div>
        
        <div class="attack-stats-bar">
          <div class="stat-item">
            <span class="stat-value">${attackStats.totalAttacks}</span>
            <span class="stat-label">Total Attacks</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">${attackStats.blockedAttacks}</span>
            <span class="stat-label">Blocked</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">${Math.round((attackStats.blockedAttacks / attackStats.totalAttacks || 0) * 100)}%</span>
            <span class="stat-label">Block Rate</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">${currentAttacks.length}</span>
            <span class="stat-label">Active Threats</span>
          </div>
        </div>
      </div>
      
      <div class="attack-map-container">
        <div class="world-map" id="attack-world-map">
          <!-- SVG World Map with attack indicators -->
          <svg class="map-svg" viewBox="0 0 1000 500">
            <defs>
              <radialGradient id="attackPulse" cx="50%" cy="50%" r="50%">
                <stop offset="0%" style="stop-color:#ff4444;stop-opacity:1" />
                <stop offset="100%" style="stop-color:#ff4444;stop-opacity:0" />
              </radialGradient>
            </defs>
            
            <!-- Simplified world map background -->
            <rect width="1000" height="500" fill="#1a1a2e" stroke="#16213e" stroke-width="1"/>
            
            <!-- Attack indicators -->
            ${currentAttacks.map((attack) => `
              <g class="attack-indicator ${attack.severity}" data-attack-id="${attack.id}">
                <circle cx="${attack.sourceLongitude * 2.8 + 500}" 
                       cy="${250 - attack.sourceLatitude * 2.8}" 
                       r="8" 
                       fill="url(#attackPulse)" 
                       class="attack-pulse">
                  <animate attributeName="r" values="6;12;6" dur="2s" repeatCount="indefinite"/>
                  <animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite"/>
                </circle>
                <circle cx="${attack.sourceLongitude * 2.8 + 500}" 
                       cy="${250 - attack.sourceLatitude * 2.8}" 
                       r="4" 
                       fill="${attack.severity === 'critical' ? '#ff0000' : attack.severity === 'high' ? '#ff6600' : attack.severity === 'medium' ? '#ffaa00' : '#ffdd00'}"/>
              </g>
            `).join('')}
          </svg>
          
          <div class="attack-tooltips" id="attack-tooltips"></div>
        </div>
        
        <div class="map-legend">
          <h4>Attack Severity</h4>
          <div class="legend-items">
            <div class="legend-item">
              <div class="legend-color critical"></div>
              <span>Critical</span>
            </div>
            <div class="legend-item">
              <div class="legend-color high"></div>
              <span>High</span>
            </div>
            <div class="legend-item">
              <div class="legend-color medium"></div>
              <span>Medium</span>
            </div>
            <div class="legend-item">
              <div class="legend-color low"></div>
              <span>Low</span>
            </div>
          </div>
        </div>
      </div>
      
      <div class="attack-analytics">
        <div class="attack-feed">
          <div class="feed-header">
            <h3>Live Attack Feed</h3>
            <span class="feed-status ${attackMonitoringActive ? 'active' : 'paused'}">
              ${attackMonitoringActive ? '🟢 LIVE' : '🔴 PAUSED'}
            </span>
          </div>
          <div class="attack-list" id="live-attack-feed">
            ${currentAttacks.map(attack => `
              <div class="attack-item ${attack.severity}">
                <div class="attack-indicator">
                  <div class="severity-badge ${attack.severity}">${attack.severity.toUpperCase()}</div>
                  <div class="attack-type">${attack.attackType}</div>
                </div>
                <div class="attack-details">
                  <div class="attack-source">
                    <span class="source-ip">${attack.sourceIP}</span>
                    <span class="source-location">${attack.sourceCity}, ${attack.sourceCountry}</span>
                  </div>
                  <div class="attack-target">Target: ${attack.targetIP}:${attack.port}</div>
                  <div class="attack-time">${formatTime(attack.timestamp)}</div>
                </div>
                <div class="attack-status">
                  <div class="status-badge ${attack.blocked ? 'blocked' : 'allowed'}">
                    ${attack.blocked ? '🛡️ BLOCKED' : '⚠️ MONITORING'}
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
        
        <div class="geographic-stats">
          <h3>Top Attack Sources</h3>
          <div class="country-stats">
            ${topCountries.map(([country, count]) => `
              <div class="country-stat">
                <div class="country-name">${country}</div>
                <div class="country-bar">
                  <div class="country-fill" style="width: ${(count / topCountries[0][1]) * 100}%"></div>
                </div>
                <div class="country-count">${count}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  `
}

// Platform Overview - Main Landing Page
function renderPlatformOverview(): string {
  return `
    <div class="platform-overview">
      <!-- Hero Section with Key Metrics -->
      <div class="platform-hero">
        <div class="hero-content">
          <h1>EntGradeSec Unified Cybersecurity Platform</h1>
          <p class="hero-subtitle">Enterprise-grade cybersecurity for organizations of all sizes</p>
          <div class="hero-metrics">
            <div class="hero-metric">
              <div class="metric-value">100K+</div>
              <div class="metric-label">Organizations Protected</div>
            </div>
            <div class="hero-metric">
              <div class="metric-value">4M+</div>
              <div class="metric-label">Endpoints Managed</div>
            </div>
            <div class="hero-metric">
              <div class="metric-value">8 min</div>
              <div class="metric-label">Mean Response Time</div>
            </div>
            <div class="hero-metric">
              <div class="metric-value">99.8%</div>
              <div class="metric-label">Threat Detection Rate</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Security Suites Overview -->
      <div class="security-suites">
        <div class="suites-header">
          <h2>Comprehensive Security Suites</h2>
          <p>Integrated cybersecurity solutions powered by AI and 24/7 SOC monitoring</p>
        </div>
        
        <div class="suites-grid">
          <div class="suite-card" data-view="endpoint-protection">
            <div class="suite-icon">🖥️</div>
            <h3>Endpoint Protection Suite</h3>
            <p>AI-powered endpoint detection, response, and automated threat remediation across all devices</p>
            <div class="suite-features">
              <span class="feature-tag">Managed EDR</span>
              <span class="feature-tag">Device Compliance</span>
              <span class="feature-tag">Vulnerability Management</span>
            </div>
            <button class="suite-btn">Explore →</button>
          </div>
          
          <div class="suite-card" data-view="identity-protection">
            <div class="suite-icon">👤</div>
            <h3>Identity Protection Suite</h3>
            <p>Advanced identity threat detection and zero-trust access controls for Microsoft 365 and beyond</p>
            <div class="suite-features">
              <span class="feature-tag">Identity Threat Detection</span>
              <span class="feature-tag">Multi-Factor Auth</span>
              <span class="feature-tag">Privileged Access</span>
            </div>
            <button class="suite-btn">Explore →</button>
          </div>
          
          <div class="suite-card" data-view="soc-dashboard">
            <div class="suite-icon">🎯</div>
            <h3>Threat Response Suite</h3>
            <p>24/7 AI-assisted security operations center with proactive threat hunting and incident response</p>
            <div class="suite-features">
              <span class="feature-tag">24/7 SOC</span>
              <span class="feature-tag">Threat Hunting</span>
              <span class="feature-tag">Incident Response</span>
            </div>
            <button class="suite-btn">Explore →</button>
          </div>
          
          <div class="suite-card" data-view="siem">
            <div class="suite-icon">📊</div>
            <h3>Security Analytics Suite</h3>
            <p>AI-powered SIEM with intelligent alerting and automated compliance reporting</p>
            <div class="suite-features">
              <span class="feature-tag">Managed SIEM</span>
              <span class="feature-tag">Compliance Center</span>
              <span class="feature-tag">Security Reports</span>
            </div>
            <button class="suite-btn">Explore →</button>
          </div>
        </div>
      </div>

      <!-- Live Security Dashboard -->
      <div class="live-dashboard">
        <div class="dashboard-header">
          <h2>Live Security Overview</h2>
          <div class="dashboard-status">
            <span class="status-indicator secure">🟢</span>
            <span>All Systems Secure</span>
          </div>
        </div>
        
        <div class="live-metrics">
          <div class="live-metric-card">
            <div class="metric-icon">🛡️</div>
            <div class="metric-content">
              <div class="metric-value">${attackStats.blockedAttacks}</div>
              <div class="metric-label">Threats Blocked Today</div>
              <div class="metric-trend">+${Math.floor(Math.random() * 50)} from yesterday</div>
            </div>
          </div>
          
          <div class="live-metric-card">
            <div class="metric-icon">⚡</div>
            <div class="metric-content">
              <div class="metric-value">${Math.round((attackStats.blockedAttacks / attackStats.totalAttacks) * 100)}%</div>
              <div class="metric-label">Protection Rate</div>
              <div class="metric-trend">Industry leading</div>
            </div>
          </div>
          
          <div class="live-metric-card">
            <div class="metric-icon">🌐</div>
            <div class="metric-content">
              <div class="metric-value">${realtimeAttacks.length}</div>
              <div class="metric-label">Active Threats</div>
              <div class="metric-trend">All monitored</div>
            </div>
          </div>
          
          <div class="live-metric-card">
            <div class="metric-icon">🕐</div>
            <div class="metric-content">
              <div class="metric-value">8 min</div>
              <div class="metric-label">Response Time</div>
              <div class="metric-trend">SOC average</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="platform-actions">
        <h3>Quick Actions</h3>
        <div class="action-grid">
          <button class="platform-action-btn" data-view="attack-map">
            <span class="action-icon">🗺️</span>
            <span class="action-text">View Global Attack Map</span>
          </button>
          <button class="platform-action-btn" data-view="endpoint-protection">
            <span class="action-icon">🔍</span>
            <span class="action-text">Scan All Endpoints</span>
          </button>
          <button class="platform-action-btn" data-view="incident-response">
            <span class="action-icon">🚨</span>
            <span class="action-text">Incident Response</span>
          </button>
          <button class="platform-action-btn" data-view="reports">
            <span class="action-icon">📊</span>
            <span class="action-text">Generate Report</span>
          </button>
        </div>
      </div>
    </div>
  `
}

// Managed EDR - Endpoint Detection and Response
function renderManagedEDR(): string {
  const endpoints = [
    { id: 'ep-001', name: 'DESKTOP-001', ip: '192.168.1.100', status: 'protected', os: 'Windows 11', lastSeen: '2 min ago', threats: 0 },
    { id: 'ep-002', name: 'LAPTOP-002', ip: '192.168.1.101', status: 'vulnerable', os: 'Windows 10', lastSeen: '5 min ago', threats: 2 },
    { id: 'ep-003', name: 'SERVER-001', ip: '192.168.1.200', status: 'protected', os: 'Windows Server 2022', lastSeen: '1 min ago', threats: 0 },
    { id: 'ep-004', name: 'MOBILE-001', ip: '192.168.1.150', status: 'offline', os: 'Android 14', lastSeen: '2 hours ago', threats: 0 }
  ]
  
  const protectedCount = endpoints.filter(ep => ep.status === 'protected').length
  const vulnerableCount = endpoints.filter(ep => ep.status === 'vulnerable').length
  const offlineCount = endpoints.filter(ep => ep.status === 'offline').length
  
  return `
    <div class="endpoint-protection-interface">
      <div class="endpoint-overview">
        <div class="protection-metrics">
          <div class="metric-card">
            <div class="metric-icon">🛡️</div>
            <div class="metric-content">
              <div class="metric-value">${protectedCount}</div>
              <div class="metric-label">Protected Endpoints</div>
              <div class="metric-status good">Secure</div>
            </div>
          </div>
          
          <div class="metric-card ${vulnerableCount > 0 ? 'warning' : ''}">
            <div class="metric-icon">⚠️</div>
            <div class="metric-content">
              <div class="metric-value">${vulnerableCount}</div>
              <div class="metric-label">Vulnerable Endpoints</div>
              <div class="metric-status ${vulnerableCount > 0 ? 'warning' : 'good'}">
                ${vulnerableCount > 0 ? 'Needs Attention' : 'None'}
              </div>
            </div>
          </div>
          
          <div class="metric-card ${offlineCount > 0 ? 'error' : ''}">
            <div class="metric-icon">📴</div>
            <div class="metric-content">
              <div class="metric-value">${offlineCount}</div>
              <div class="metric-label">Offline Endpoints</div>
              <div class="metric-status ${offlineCount > 0 ? 'error' : 'good'}">
                ${offlineCount > 0 ? 'Disconnected' : 'All Connected'}
              </div>
            </div>
          </div>
          
          <div class="metric-card">
            <div class="metric-icon">📊</div>
            <div class="metric-content">
              <div class="metric-value">${Math.round((protectedCount / endpoints.length) * 100)}%</div>
              <div class="metric-label">Protection Coverage</div>
              <div class="metric-status good">Enterprise Grade</div>
            </div>
          </div>
        </div>
        
        <div class="endpoint-actions">
          <button class="action-btn primary" id="deploy-protection">
            <span>🚀</span>
            Deploy Protection
          </button>
          <button class="action-btn" id="scan-all-endpoints">
            <span>🔍</span>
            Scan All Endpoints
          </button>
          <button class="action-btn" id="update-policies">
            <span>📋</span>
            Update Policies
          </button>
          <button class="action-btn danger" id="emergency-isolation">
            <span>🚨</span>
            Emergency Isolation
          </button>
        </div>
      </div>
      
      <div class="endpoint-management">
        <div class="endpoints-header">
          <h3>Endpoint Inventory</h3>
          <div class="endpoint-filters">
            <select class="endpoint-filter">
              <option value="all">All Endpoints</option>
              <option value="protected">Protected</option>
              <option value="vulnerable">Vulnerable</option>
              <option value="offline">Offline</option>
            </select>
            <input type="text" placeholder="Search endpoints..." class="endpoint-search">
            <button class="refresh-endpoints-btn">🔄</button>
          </div>
        </div>
        
        <div class="endpoints-table">
          <div class="table-header">
            <div class="col">Endpoint</div>
            <div class="col">IP Address</div>
            <div class="col">Operating System</div>
            <div class="col">Status</div>
            <div class="col">Last Seen</div>
            <div class="col">Threats</div>
            <div class="col">Actions</div>
          </div>
          
          ${endpoints.map(endpoint => `
            <div class="endpoint-row ${endpoint.status}">
              <div class="col endpoint-info">
                <div class="endpoint-icon">
                  ${endpoint.os.includes('Windows') ? '🖥️' : endpoint.os.includes('Android') ? '📱' : '💻'}
                </div>
                <div class="endpoint-details">
                  <div class="endpoint-name">${endpoint.name}</div>
                  <div class="endpoint-id">${endpoint.id}</div>
                </div>
              </div>
              <div class="col">${endpoint.ip}</div>
              <div class="col">${endpoint.os}</div>
              <div class="col">
                <div class="status-badge ${endpoint.status}">
                  ${endpoint.status === 'protected' ? '🟢 Protected' : 
                    endpoint.status === 'vulnerable' ? '🟡 Vulnerable' : 
                    '🔴 Offline'}
                </div>
              </div>
              <div class="col">${endpoint.lastSeen}</div>
              <div class="col">
                <div class="threat-count ${endpoint.threats > 0 ? 'has-threats' : ''}">
                  ${endpoint.threats > 0 ? `⚠️ ${endpoint.threats}` : '✅ 0'}
                </div>
              </div>
              <div class="col">
                <div class="endpoint-actions">
                  <button class="action-btn-sm" data-endpoint="${endpoint.id}">Scan</button>
                  <button class="action-btn-sm" data-endpoint="${endpoint.id}">Details</button>
                  ${endpoint.status === 'vulnerable' ? 
                    '<button class="action-btn-sm danger" data-endpoint="' + endpoint.id + '">Isolate</button>' : 
                    '<button class="action-btn-sm" data-endpoint="' + endpoint.id + '">Monitor</button>'}
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <div class="endpoint-analytics">
        <div class="protection-coverage">
          <h3>Protection Coverage Analysis</h3>
          <div class="coverage-chart">
            <div class="coverage-ring">
              <svg viewBox="0 0 200 200" class="coverage-svg">
                <circle cx="100" cy="100" r="80" fill="none" stroke="#2a2a3e" stroke-width="20"/>
                <circle cx="100" cy="100" r="80" fill="none" stroke="#00d084" stroke-width="20"
                        stroke-dasharray="${(protectedCount / endpoints.length) * 502} 502"
                        stroke-dashoffset="125.5"
                        transform="rotate(-90 100 100)"/>
                <text x="100" y="105" text-anchor="middle" fill="#ffffff" font-size="24" font-weight="bold">
                  ${Math.round((protectedCount / endpoints.length) * 100)}%
                </text>
              </svg>
            </div>
            <div class="coverage-details">
              <div class="coverage-item">
                <div class="coverage-color protected"></div>
                <span>Protected: ${protectedCount}</span>
              </div>
              <div class="coverage-item">
                <div class="coverage-color vulnerable"></div>
                <span>Vulnerable: ${vulnerableCount}</span>
              </div>
              <div class="coverage-item">
                <div class="coverage-color offline"></div>
                <span>Offline: ${offlineCount}</span>
              </div>
            </div>
          </div>
        </div>
        
        <div class="threat-trends">
          <h3>Threat Trends (24h)</h3>
          <div class="trend-chart">
            <div class="trend-bars">
              <div class="bar" style="height: 40%" title="00:00-04:00"></div>
              <div class="bar" style="height: 20%" title="04:00-08:00"></div>
              <div class="bar" style="height: 60%" title="08:00-12:00"></div>
              <div class="bar" style="height: 80%" title="12:00-16:00"></div>
              <div class="bar" style="height: 90%" title="16:00-20:00"></div>
              <div class="bar" style="height: 30%" title="20:00-24:00"></div>
            </div>
            <div class="trend-labels">
              <span>00:00</span>
              <span>04:00</span>
              <span>08:00</span>
              <span>12:00</span>
              <span>16:00</span>
              <span>20:00</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderQuarantine(): string {
  return `
    <div class="quarantine-manager">
      <div class="quarantine-status">
        <h3>Quarantine Status</h3>
        <div class="quarantine-stats">
          <div class="stat">
            <span class="stat-number">7</span>
            <span class="stat-label">Items in Quarantine</span>
          </div>
          <div class="stat">
            <span class="stat-number">2.3 MB</span>
            <span class="stat-label">Space Used</span>
          </div>
        </div>
      </div>
      
      <div class="quarantine-items">
        <div class="item-header">
          <h3>Quarantined Items</h3>
          <button class="clear-all-btn">Clear All</button>
        </div>
        <div class="items-list">
          <div class="quarantine-item">
            <div class="item-icon">🦠</div>
            <div class="item-details">
              <div class="item-name">trojan.exe</div>
              <div class="item-path">C:\\Users\\Downloads\\trojan.exe</div>
              <div class="item-date">Quarantined: Today 2:15 PM</div>
            </div>
            <div class="item-actions">
              <button class="restore-btn">Restore</button>
              <button class="delete-btn">Delete</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderReports(): string {
  return `
    <div class="reports-interface">
      <div class="report-filters">
        <select class="report-type">
          <option>Security Summary</option>
          <option>Threat Analysis</option>
          <option>Performance Report</option>
        </select>
        <select class="report-period">
          <option>Last 7 days</option>
          <option>Last 30 days</option>
          <option>Last 3 months</option>
        </select>
        <button class="generate-report-btn">Generate Report</button>
      </div>
      
      <div class="report-preview">
        <h3>Security Summary Report</h3>
        <div class="report-metrics">
          <div class="metric">
            <span class="metric-label">Threats Detected</span>
            <span class="metric-value">1,247</span>
          </div>
          <div class="metric">
            <span class="metric-label">Files Scanned</span>
            <span class="metric-value">2.4M</span>
          </div>
          <div class="metric">
            <span class="metric-label">System Uptime</span>
            <span class="metric-value">99.8%</span>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderSettings(): string {
  return `
    <div class="settings-interface">
      <div class="settings-sections">
        <div class="settings-nav">
          <a href="#" class="settings-nav-item active">General</a>
          <a href="#" class="settings-nav-item">Protection</a>
          <a href="#" class="settings-nav-item">Scanning</a>
          <a href="#" class="settings-nav-item">Updates</a>
          <a href="#" class="settings-nav-item">Advanced</a>
        </div>
        
        <div class="settings-content">
          <div class="settings-group">
            <h3>General Settings</h3>
            <div class="setting-item">
              <label class="setting-label">
                <input type="checkbox" checked>
                Start with Windows
              </label>
              <p class="setting-desc">Launch EntGradeSec automatically when Windows starts</p>
            </div>
            <div class="setting-item">
              <label class="setting-label">
                <input type="checkbox" checked>
                Show notifications
              </label>
              <p class="setting-desc">Display security alerts and scan results</p>
            </div>
            <div class="setting-item">
              <label class="setting-label">
                <input type="checkbox" ${currentTheme === 'dark' ? 'checked' : ''}>
                Dark theme
              </label>
              <p class="setting-desc">Use dark theme for better visibility in low light</p>
              <button class="theme-toggle-btn" id="settings-theme-toggle">
                Switch to ${currentTheme === 'dark' ? 'Light' : 'Dark'} Theme
              </button>
            </div>
            <div class="setting-item">
              <label class="setting-label">
                User Role: <strong>${userRole.toUpperCase()}</strong>
                ${userRole === 'admin' ? '<button class="role-toggle-btn" id="toggle-role">Switch to User Mode</button>' : ''}
              </label>
              <p class="setting-desc">Current user permission level</p>
            </div>
          </div>
          
          <div class="settings-group">
            <h3>Protection Settings</h3>
            <div class="setting-item">
              <label class="setting-label">
                <input type="checkbox" checked>
                Real-time protection
              </label>
              <p class="setting-desc">Continuously monitor system for threats</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderAdminDashboard(): string {
  return `
    <div class="admin-dashboard">
      <div class="admin-header">
        <div class="admin-badge-large">
          <span class="admin-icon">👑</span>
          <div>
            <h2>Administrator Dashboard</h2>
            <p>Enterprise-wide security management and control</p>
          </div>
        </div>
      </div>
      
      <div class="admin-metrics-grid">
        <div class="admin-metric-card">
          <div class="admin-metric-icon">🏢</div>
          <div class="admin-metric-content">
            <div class="admin-metric-value">247</div>
            <div class="admin-metric-label">Total Endpoints</div>
            <div class="admin-metric-status online">All Online</div>
          </div>
        </div>
        
        <div class="admin-metric-card">
          <div class="admin-metric-icon">👥</div>
          <div class="admin-metric-content">
            <div class="admin-metric-value">1,847</div>
            <div class="admin-metric-label">Active Users</div>
            <div class="admin-metric-status">24h Activity</div>
          </div>
        </div>
        
        <div class="admin-metric-card critical">
          <div class="admin-metric-icon">⚠️</div>
          <div class="admin-metric-content">
            <div class="admin-metric-value">3</div>
            <div class="admin-metric-label">Critical Alerts</div>
            <div class="admin-metric-status critical">Requires Attention</div>
          </div>
        </div>
        
        <div class="admin-metric-card">
          <div class="admin-metric-icon">📊</div>
          <div class="admin-metric-content">
            <div class="admin-metric-value">99.7%</div>
            <div class="admin-metric-label">System Health</div>
            <div class="admin-metric-status healthy">Excellent</div>
          </div>
        </div>
      </div>
      
      <div class="admin-actions-section">
        <h3>Quick Administrative Actions</h3>
        <div class="admin-action-grid">
          <button class="admin-action-btn">
            <span class="admin-action-icon">🔄</span>
            <span>Force Policy Update</span>
          </button>
          <button class="admin-action-btn">
            <span class="admin-action-icon">🚨</span>
            <span>Emergency Lockdown</span>
          </button>
          <button class="admin-action-btn">
            <span class="admin-action-icon">📋</span>
            <span>Generate Report</span>
          </button>
          <button class="admin-action-btn">
            <span class="admin-action-icon">⚙️</span>
            <span>System Configuration</span>
          </button>
        </div>
      </div>
    </div>
  `
}

function renderUserManagement(): string {
  return `
    <div class="user-management">
      <div class="user-mgmt-header">
        <div class="user-search">
          <input type="text" placeholder="Search users..." class="search-input">
          <button class="search-btn">🔍</button>
        </div>
        <button class="add-user-btn">+ Add User</button>
      </div>
      
      <div class="user-stats">
        <div class="user-stat">
          <span class="stat-value">1,847</span>
          <span class="stat-label">Total Users</span>
        </div>
        <div class="user-stat">
          <span class="stat-value">23</span>
          <span class="stat-label">Administrators</span>
        </div>
        <div class="user-stat">
          <span class="stat-value">1,824</span>
          <span class="stat-label">Standard Users</span>
        </div>
        <div class="user-stat">
          <span class="stat-value">156</span>
          <span class="stat-label">Active Today</span>
        </div>
      </div>
      
      <div class="user-table">
        <div class="table-header">
          <div class="col">User</div>
          <div class="col">Role</div>
          <div class="col">Last Active</div>
          <div class="col">Status</div>
          <div class="col">Actions</div>
        </div>
        <div class="table-row">
          <div class="col user-info">
            <div class="user-avatar">👤</div>
            <div>
              <div class="user-name">John Smith</div>
              <div class="user-email">j.smith@company.com</div>
            </div>
          </div>
          <div class="col">
            <span class="role-badge admin">Administrator</span>
          </div>
          <div class="col">5 minutes ago</div>
          <div class="col">
            <span class="status-badge online">Online</span>
          </div>
          <div class="col">
            <button class="action-btn-sm">Edit</button>
            <button class="action-btn-sm danger">Remove</button>
          </div>
        </div>
        <div class="table-row">
          <div class="col user-info">
            <div class="user-avatar">👤</div>
            <div>
              <div class="user-name">Sarah Johnson</div>
              <div class="user-email">s.johnson@company.com</div>
            </div>
          </div>
          <div class="col">
            <span class="role-badge user">Standard User</span>
          </div>
          <div class="col">2 hours ago</div>
          <div class="col">
            <span class="status-badge offline">Offline</span>
          </div>
          <div class="col">
            <button class="action-btn-sm">Edit</button>
            <button class="action-btn-sm danger">Remove</button>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderSystemLogs(): string {
  return `
    <div class="system-logs">
      <div class="logs-header">
        <div class="log-filters">
          <select class="log-level-filter">
            <option value="all">All Levels</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
            <option value="info">Information</option>
          </select>
          <select class="log-category-filter">
            <option value="all">All Categories</option>
            <option value="security">Security</option>
            <option value="system">System</option>
            <option value="user">User Activity</option>
          </select>
          <button class="export-logs-btn">Export Logs</button>
        </div>
      </div>
      
      <div class="logs-table">
        <div class="logs-header-row">
          <div class="col">Timestamp</div>
          <div class="col">Level</div>
          <div class="col">Category</div>
          <div class="col">Message</div>
          <div class="col">Source</div>
        </div>
        <div class="log-entry critical">
          <div class="col timestamp">2024-12-01 14:23:45</div>
          <div class="col level">
            <span class="log-level critical">CRITICAL</span>
          </div>
          <div class="col category">Security</div>
          <div class="col message">Multiple failed login attempts detected from IP 192.168.1.100</div>
          <div class="col source">AuthService</div>
        </div>
        <div class="log-entry warning">
          <div class="col timestamp">2024-12-01 14:20:12</div>
          <div class="col level">
            <span class="log-level warning">WARNING</span>
          </div>
          <div class="col category">System</div>
          <div class="col message">High CPU usage detected on endpoint PC-OFFICE-247</div>
          <div class="col source">PerformanceMonitor</div>
        </div>
        <div class="log-entry info">
          <div class="col timestamp">2024-12-01 14:15:33</div>
          <div class="col level">
            <span class="log-level info">INFO</span>
          </div>
          <div class="col category">User</div>
          <div class="col message">User john.smith@company.com successfully authenticated</div>
          <div class="col source">UserManager</div>
        </div>
      </div>
    </div>
  `
}

function renderAccessDenied(): string {
  return `
    <div class="access-denied">
      <div class="access-denied-content">
        <div class="access-denied-icon">🚫</div>
        <h2>Access Denied</h2>
        <p>This section requires administrator privileges.</p>
        <p>Please contact your system administrator for access.</p>
        <button class="back-to-dashboard-btn" onclick="currentView='dashboard'; renderApp()">Return to Dashboard</button>
      </div>
    </div>
  `
}

function setupEventListeners() {
  // Navigation - regular nav items
  document.querySelectorAll('.nav-item:not(.dropdown-toggle)').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault()
      const view = (e.currentTarget as HTMLElement).dataset.view
      if (view && view !== currentView) {
        currentView = view
        renderApp()
      }
    })
  })
  
  // Dropdown navigation items
  document.querySelectorAll('.dropdown-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault()
      const view = (e.currentTarget as HTMLElement).dataset.view
      if (view && view !== currentView) {
        currentView = view
        // Close all dropdowns
        Object.keys(dropdownStates).forEach(key => dropdownStates[key] = false)
        renderApp()
      }
    })
  })
  
  // Dropdown toggle functionality
  document.querySelectorAll('.dropdown-toggle').forEach(toggle => {
    toggle.addEventListener('click', (e) => {
      e.preventDefault()
      const dropdown = (e.currentTarget as HTMLElement).dataset.dropdown
      if (dropdown) {
        // Toggle this dropdown
        dropdownStates[dropdown] = !dropdownStates[dropdown]
        // Close other dropdowns
        Object.keys(dropdownStates).forEach(key => {
          if (key !== dropdown) dropdownStates[key] = false
        })
        renderApp()
      }
    })
  })
  
  // Role toggle button
  document.getElementById('toggle-role')?.addEventListener('click', () => {
    userRole = userRole === 'admin' ? 'user' : 'admin'
    // If switching to user mode from admin view, redirect to dashboard
    if (userRole === 'user' && ['admin-dashboard', 'user-management', 'system-logs'].includes(currentView)) {
      currentView = 'dashboard'
    }
    renderApp()
  })
  
  // Theme toggle buttons
  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    toggleTheme()
  })
  
  document.getElementById('settings-theme-toggle')?.addEventListener('click', () => {
    toggleTheme()
  })
  
  // Action buttons
  document.getElementById('full-scan')?.addEventListener('click', () => {
    showScanProgress('Full System Scan')
  })
  
  document.getElementById('quick-scan')?.addEventListener('click', () => {
    showScanProgress('Quick Scan')
  })
  
  document.getElementById('header-quick-scan')?.addEventListener('click', () => {
    showScanProgress('Quick Scan')
  })
  
  // Header dropdown functionality
  document.querySelectorAll('.admin-dropdown-toggle').forEach(toggle => {
    toggle.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopPropagation()
      const dropdown = (e.currentTarget as HTMLElement).dataset.headerDropdown
      if (dropdown) {
        dropdownStates[dropdown] = !dropdownStates[dropdown]
        renderApp()
      }
    })
  })
  
  // Header dropdown navigation
  document.querySelectorAll('.header-dropdown-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault()
      const view = (e.currentTarget as HTMLElement).dataset.view
      if (view && view !== currentView) {
        currentView = view
        dropdownStates = {} // Close all dropdowns
        renderApp()
      }
    })
  })
  
  // Close dropdowns when clicking outside
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement
    if (!target.closest('.nav-dropdown') && !target.closest('.header-dropdown')) {
      let shouldRerender = false
      Object.keys(dropdownStates).forEach(key => {
        if (dropdownStates[key]) {
          dropdownStates[key] = false
          shouldRerender = true
        }
      })
      if (shouldRerender) {
        renderApp()
      }
    }
  })
}

function showScanProgress(scanType: string) {
  const modal = document.createElement('div')
  modal.className = 'scan-modal'
  modal.innerHTML = `
    <div class="modal-content">
      <div class="scan-progress">
        <div class="scan-icon rotating">🔍</div>
        <h3>${scanType} in Progress</h3>
        <div class="progress-bar">
          <div class="progress-fill" style="width: 0%"></div>
        </div>
        <div class="scan-details">
          <div>Files scanned: <span id="files-scanned">0</span></div>
          <div>Current file: <span id="current-file">Initializing...</span></div>
        </div>
        <button class="cancel-scan-btn">Cancel Scan</button>
      </div>
    </div>
  `
  
  document.body.appendChild(modal)
  
  // Simulate scan progress
  let progress = 0
  let filesScanned = 0
  const interval = setInterval(() => {
    progress += Math.random() * 5
    filesScanned += Math.floor(Math.random() * 100)
    
    if (progress >= 100) {
      progress = 100
      clearInterval(interval)
      setTimeout(() => {
        modal.remove()
        alert(`${scanType} completed! No threats found.`)
      }, 1000)
    }
    
    const progressFill = modal.querySelector('.progress-fill') as HTMLElement
    const filesSpan = modal.querySelector('#files-scanned') as HTMLElement
    const currentFile = modal.querySelector('#current-file') as HTMLElement
    
    if (progressFill) progressFill.style.width = `${progress}%`
    if (filesSpan) filesSpan.textContent = filesScanned.toString()
    if (currentFile) currentFile.textContent = `C:\\Windows\\System32\\file${filesScanned}.dll`
  }, 200)
  
  modal.querySelector('.cancel-scan-btn')?.addEventListener('click', () => {
    clearInterval(interval)
    modal.remove()
  })
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      clearInterval(interval)
      modal.remove()
    }
  })
}

// Utility functions
function formatTime(date: Date): string {
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / 60000)
  
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`
  
  const days = Math.floor(hours / 24)
  return `${days} day${days > 1 ? 's' : ''} ago`
}

function generateRandomAttack(): AttackEvent {
  const attackTypes = ['brute-force', 'ddos', 'malware', 'phishing', 'intrusion', 'port-scan']
  const severities: Array<'low' | 'medium' | 'high' | 'critical'> = ['low', 'medium', 'high', 'critical']
  const countries = ['China', 'Russia', 'North Korea', 'Iran', 'Brazil', 'India', 'Ukraine', 'Romania']
  const cities = ['Beijing', 'Moscow', 'Pyongyang', 'Tehran', 'São Paulo', 'Mumbai', 'Kiev', 'Bucharest']
  
  const randomCountry = countries[Math.floor(Math.random() * countries.length)]
  const randomCity = cities[Math.floor(Math.random() * cities.length)]
  const latitude = (Math.random() - 0.5) * 180
  const longitude = (Math.random() - 0.5) * 360
  
  return {
    id: Math.random().toString(36).substr(2, 9),
    timestamp: new Date(),
    sourceIP: `${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`,
    sourceCountry: randomCountry,
    sourceCity: randomCity,
    sourceLatitude: latitude,
    sourceLongitude: longitude,
    targetIP: '192.168.1.100',
    attackType: attackTypes[Math.floor(Math.random() * attackTypes.length)],
    severity: severities[Math.floor(Math.random() * severities.length)],
    blocked: Math.random() > 0.3,
    protocol: Math.random() > 0.5 ? 'TCP' : 'UDP',
    port: Math.floor(Math.random() * 65535) + 1,
    description: 'Automated attack detected by threat intelligence'
  }
}

function simulateAttacks() {
  if (!attackMonitoringActive) return
  
  // Generate 1-3 new attacks every 5-15 seconds
  const attackCount = Math.floor(Math.random() * 3) + 1
  
  for (let i = 0; i < attackCount; i++) {
    const attack = generateRandomAttack()
    realtimeAttacks.push(attack)
    
    // Update statistics
    attackStats.totalAttacks++
    if (attack.blocked) attackStats.blockedAttacks++
    
    attackStats.attacksByCountry[attack.sourceCountry] = 
      (attackStats.attacksByCountry[attack.sourceCountry] || 0) + 1
    
    attackStats.attacksByType[attack.attackType] = 
      (attackStats.attacksByType[attack.attackType] || 0) + 1
  }
  
  // Keep only last 50 attacks to prevent memory issues
  if (realtimeAttacks.length > 50) {
    realtimeAttacks = realtimeAttacks.slice(-50)
  }
  
  // Update UI if on attack map view
  if (currentView === 'attack-map') {
    renderApp()
  }
  
  // Schedule next attack simulation
  setTimeout(simulateAttacks, Math.random() * 10000 + 5000)
}

// Enhanced event listeners for new features
function setupAttackMapEventListeners() {
  // Pause/Resume monitoring
  document.getElementById('pause-monitoring')?.addEventListener('click', () => {
    attackMonitoringActive = !attackMonitoringActive
    renderApp()
  })
  
  // Attack type filter
  document.getElementById('attack-type-filter')?.addEventListener('change', (e) => {
    const filter = (e.target as HTMLSelectElement).value
    // Filter logic would go here
    console.log('Filtering by attack type:', filter)
  })
  
  // Severity filter
  document.getElementById('severity-filter')?.addEventListener('change', (e) => {
    const filter = (e.target as HTMLSelectElement).value
    // Filter logic would go here
    console.log('Filtering by severity:', filter)
  })
  
  // Attack indicator hover events
  document.querySelectorAll('.attack-indicator').forEach(indicator => {
    indicator.addEventListener('mouseenter', (e) => {
      const attackId = (e.currentTarget as HTMLElement).dataset.attackId
      const attack = realtimeAttacks.find(a => a.id === attackId)
      if (attack) {
        showAttackTooltip(e as MouseEvent, attack)
      }
    })
    
    indicator.addEventListener('mouseleave', () => {
      hideAttackTooltip()
    })
  })
}

function setupEndpointProtectionEventListeners() {
  // Endpoint action buttons
  document.getElementById('deploy-protection')?.addEventListener('click', () => {
    alert('Deploying protection to all endpoints...')
  })
  
  document.getElementById('scan-all-endpoints')?.addEventListener('click', () => {
    showScanProgress('All Endpoints Scan')
  })
  
  document.getElementById('update-policies')?.addEventListener('click', () => {
    alert('Updating security policies on all endpoints...')
  })
  
  document.getElementById('emergency-isolation')?.addEventListener('click', () => {
    const confirmed = confirm('Are you sure you want to isolate all vulnerable endpoints? This will disconnect them from the network.')
    if (confirmed) {
      alert('Emergency isolation initiated. All vulnerable endpoints have been isolated.')
    }
  })
  
  // Endpoint-specific actions
  document.querySelectorAll('[data-endpoint]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const endpointId = (e.target as HTMLElement).dataset.endpoint
      const action = (e.target as HTMLElement).textContent
      console.log(`Action "${action}" on endpoint ${endpointId}`)
      
      if (action === 'Scan') {
        showScanProgress(`Endpoint ${endpointId} Scan`)
      } else if (action === 'Isolate') {
        const confirmed = confirm(`Are you sure you want to isolate endpoint ${endpointId}?`)
        if (confirmed) {
          alert(`Endpoint ${endpointId} has been isolated from the network.`)
        }
      }
    })
  })
}

function showAttackTooltip(event: MouseEvent, attack: AttackEvent) {
  const tooltip = document.getElementById('attack-tooltips')
  if (!tooltip) return
  
  tooltip.innerHTML = `
    <div class="attack-tooltip" style="left: ${event.clientX + 10}px; top: ${event.clientY - 50}px;">
      <div class="tooltip-header">
        <strong>${attack.attackType.toUpperCase()}</strong>
        <span class="severity-badge ${attack.severity}">${attack.severity.toUpperCase()}</span>
      </div>
      <div class="tooltip-content">
        <div>Source: ${attack.sourceIP}</div>
        <div>Location: ${attack.sourceCity}, ${attack.sourceCountry}</div>
        <div>Target: ${attack.targetIP}:${attack.port}</div>
        <div>Protocol: ${attack.protocol}</div>
        <div>Status: ${attack.blocked ? '🛡️ Blocked' : '⚠️ Monitoring'}</div>
        <div>Time: ${formatTime(attack.timestamp)}</div>
      </div>
    </div>
  `
  tooltip.style.display = 'block'
}

function hideAttackTooltip() {
  const tooltip = document.getElementById('attack-tooltips')
  if (tooltip) {
    tooltip.style.display = 'none'
    tooltip.innerHTML = ''
  }
}

// Initialize attack simulation data
function initializeAttackData() {
  attackStats.totalAttacks = 1247
  attackStats.blockedAttacks = 1203
  attackStats.attacksByCountry = {
    'China': 423,
    'Russia': 287,
    'North Korea': 156,
    'Iran': 134,
    'Brazil': 89,
    'India': 67,
    'Ukraine': 45,
    'Romania': 23
  }
  attackStats.attacksByType = {
    'brute-force': 345,
    'ddos': 278,
    'malware': 234,
    'phishing': 189,
    'intrusion': 123,
    'port-scan': 78
  }
  
  // Generate some initial attacks
  for (let i = 0; i < 10; i++) {
    realtimeAttacks.push(generateRandomAttack())
  }
}

// Enhanced setup function
function enhancedSetupEventListeners() {
  setupEventListeners()
  setupAttackMapEventListeners()
  setupEndpointProtectionEventListeners()
}

// Device Compliance Management
function renderDeviceCompliance(): string {
  const devices = [
    { id: 'dev-001', name: 'DESKTOP-001', ip: '192.168.1.100', os: 'Windows 11', compliance: 95, status: 'compliant', lastCheck: '2 min ago', policies: 12, violations: 0 },
    { id: 'dev-002', name: 'LAPTOP-002', ip: '192.168.1.101', os: 'Windows 10', compliance: 78, status: 'non-compliant', lastCheck: '5 min ago', policies: 12, violations: 3 },
    { id: 'dev-003', name: 'SERVER-001', ip: '192.168.1.200', os: 'Windows Server 2022', compliance: 100, status: 'compliant', lastCheck: '1 min ago', policies: 15, violations: 0 },
    { id: 'dev-004', name: 'MOBILE-001', ip: '192.168.1.150', os: 'Android 14', compliance: 85, status: 'partially-compliant', lastCheck: '10 min ago', policies: 8, violations: 1 }
  ]
  
  const compliantCount = devices.filter(d => d.status === 'compliant').length
  const nonCompliantCount = devices.filter(d => d.status === 'non-compliant').length
  const partiallyCompliantCount = devices.filter(d => d.status === 'partially-compliant').length
  const avgCompliance = Math.round(devices.reduce((sum, d) => sum + d.compliance, 0) / devices.length)
  
  return `
    <div class="device-compliance-interface">
      <div class="compliance-overview">
        <div class="compliance-metrics">
          <div class="metric-card">
            <div class="metric-icon">✅</div>
            <div class="metric-content">
              <div class="metric-value">${compliantCount}</div>
              <div class="metric-label">Compliant Devices</div>
              <div class="metric-status good">Fully Compliant</div>
            </div>
          </div>
          
          <div class="metric-card ${nonCompliantCount > 0 ? 'warning' : ''}">
            <div class="metric-icon">⚠️</div>
            <div class="metric-content">
              <div class="metric-value">${nonCompliantCount}</div>
              <div class="metric-label">Non-Compliant Devices</div>
              <div class="metric-status ${nonCompliantCount > 0 ? 'warning' : 'good'}">
                ${nonCompliantCount > 0 ? 'Requires Action' : 'None'}
              </div>
            </div>
          </div>
          
          <div class="metric-card">
            <div class="metric-icon">📊</div>
            <div class="metric-content">
              <div class="metric-value">${avgCompliance}%</div>
              <div class="metric-label">Average Compliance Score</div>
              <div class="metric-status ${avgCompliance >= 90 ? 'good' : avgCompliance >= 70 ? 'warning' : 'error'}">
                ${avgCompliance >= 90 ? 'Excellent' : avgCompliance >= 70 ? 'Good' : 'Needs Improvement'}
              </div>
            </div>
          </div>
          
          <div class="metric-card">
            <div class="metric-icon">🔄</div>
            <div class="metric-content">
              <div class="metric-value">${partiallyCompliantCount}</div>
              <div class="metric-label">Partially Compliant</div>
              <div class="metric-status warning">Minor Issues</div>
            </div>
          </div>
        </div>
        
        <div class="compliance-actions">
          <button class="action-btn primary" id="run-compliance-scan">
            <span>🔍</span>
            Run Compliance Scan
          </button>
          <button class="action-btn" id="deploy-policies">
            <span>📋</span>
            Deploy Policies
          </button>
          <button class="action-btn" id="generate-compliance-report">
            <span>📊</span>
            Generate Report
          </button>
          <button class="action-btn danger" id="enforce-compliance">
            <span>⚡</span>
            Enforce Compliance
          </button>
        </div>
      </div>
      
      <div class="compliance-policies">
        <div class="policies-header">
          <h3>Compliance Policies</h3>
          <button class="add-policy-btn">+ Add Policy</button>
        </div>
        
        <div class="policy-cards">
          <div class="policy-card active">
            <div class="policy-header">
              <div class="policy-icon">🔒</div>
              <div class="policy-info">
                <h4>Password Policy</h4>
                <p>Enforce strong password requirements</p>
              </div>
              <div class="policy-status enabled">Enabled</div>
            </div>
            <div class="policy-stats">
              <span>Compliance: 95%</span>
              <span>Devices: ${devices.length}/4</span>
            </div>
          </div>
          
          <div class="policy-card active">
            <div class="policy-header">
              <div class="policy-icon">🔄</div>
              <div class="policy-info">
                <h4>Auto-Update Policy</h4>
                <p>Require automatic security updates</p>
              </div>
              <div class="policy-status enabled">Enabled</div>
            </div>
            <div class="policy-stats">
              <span>Compliance: 85%</span>
              <span>Devices: 3/4</span>
            </div>
          </div>
          
          <div class="policy-card">
            <div class="policy-header">
              <div class="policy-icon">🔥</div>
              <div class="policy-info">
                <h4>Firewall Policy</h4>
                <p>Ensure firewall is enabled and configured</p>
              </div>
              <div class="policy-status enabled">Enabled</div>
            </div>
            <div class="policy-stats">
              <span>Compliance: 100%</span>
              <span>Devices: 4/4</span>
            </div>
          </div>
        </div>
      </div>
      
      <div class="device-compliance-table">
        <div class="table-header">
          <h3>Device Compliance Status</h3>
          <div class="compliance-filters">
            <select class="compliance-filter">
              <option value="all">All Devices</option>
              <option value="compliant">Compliant</option>
              <option value="non-compliant">Non-Compliant</option>
              <option value="partially-compliant">Partially Compliant</option>
            </select>
            <input type="text" placeholder="Search devices..." class="device-search">
          </div>
        </div>
        
        <div class="compliance-table">
          <div class="table-header">
            <div class="col">Device</div>
            <div class="col">IP Address</div>
            <div class="col">Operating System</div>
            <div class="col">Compliance Score</div>
            <div class="col">Status</div>
            <div class="col">Violations</div>
            <div class="col">Last Check</div>
            <div class="col">Actions</div>
          </div>
          
          ${devices.map(device => `
            <div class="compliance-row ${device.status}">
              <div class="col device-info">
                <div class="device-icon">
                  ${device.os.includes('Windows') ? '🖥️' : device.os.includes('Android') ? '📱' : '💻'}
                </div>
                <div class="device-details">
                  <div class="device-name">${device.name}</div>
                  <div class="device-id">${device.id}</div>
                </div>
              </div>
              <div class="col">${device.ip}</div>
              <div class="col">${device.os}</div>
              <div class="col">
                <div class="compliance-score">
                  <div class="score-bar">
                    <div class="score-fill" style="width: ${device.compliance}%"></div>
                  </div>
                  <span class="score-text">${device.compliance}%</span>
                </div>
              </div>
              <div class="col">
                <div class="status-badge ${device.status}">
                  ${device.status === 'compliant' ? '🟢 Compliant' : 
                    device.status === 'non-compliant' ? '🔴 Non-Compliant' : 
                    '🟡 Partially Compliant'}
                </div>
              </div>
              <div class="col">
                <div class="violation-count ${device.violations > 0 ? 'has-violations' : ''}">
                  ${device.violations > 0 ? `⚠️ ${device.violations}` : '✅ 0'}
                </div>
              </div>
              <div class="col">${device.lastCheck}</div>
              <div class="col">
                <div class="device-actions">
                  <button class="action-btn-sm" data-device="${device.id}">Scan</button>
                  <button class="action-btn-sm" data-device="${device.id}">Details</button>
                  ${device.violations > 0 ? 
                    '<button class="action-btn-sm warning" data-device="' + device.id + '">Remediate</button>' : 
                    '<button class="action-btn-sm" data-device="' + device.id + '">Monitor</button>'}
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `
}

// Vulnerability Management
function renderVulnerabilityManagement(): string {
  const vulnerabilities = [
    { id: 'CVE-2024-12345', severity: 'critical', score: 9.8, title: 'Remote Code Execution in Popular Software', affected: 15, status: 'open', discovered: '2 hours ago', patch: 'Available' },
    { id: 'CVE-2024-12344', severity: 'high', score: 8.2, title: 'SQL Injection Vulnerability', affected: 8, status: 'patched', discovered: '1 day ago', patch: 'Applied' },
    { id: 'CVE-2024-12343', severity: 'medium', score: 6.5, title: 'Cross-Site Scripting (XSS)', affected: 23, status: 'open', discovered: '3 days ago', patch: 'Testing' },
    { id: 'CVE-2024-12342', severity: 'high', score: 7.9, title: 'Buffer Overflow Vulnerability', affected: 12, status: 'in-progress', discovered: '5 days ago', patch: 'Available' }
  ]
  
  const criticalCount = vulnerabilities.filter(v => v.severity === 'critical').length
  const highCount = vulnerabilities.filter(v => v.severity === 'high').length
  const mediumCount = vulnerabilities.filter(v => v.severity === 'medium').length
  const openCount = vulnerabilities.filter(v => v.status === 'open').length
  
  return `
    <div class="vulnerability-management-interface">
      <div class="vulnerability-overview">
        <div class="vuln-metrics">
          <div class="metric-card critical">
            <div class="metric-icon">🔴</div>
            <div class="metric-content">
              <div class="metric-value">${criticalCount}</div>
              <div class="metric-label">Critical Vulnerabilities</div>
              <div class="metric-status critical">Immediate Action Required</div>
            </div>
          </div>
          
          <div class="metric-card warning">
            <div class="metric-icon">🟠</div>
            <div class="metric-content">
              <div class="metric-value">${highCount}</div>
              <div class="metric-label">High Severity</div>
              <div class="metric-status warning">Priority Patching</div>
            </div>
          </div>
          
          <div class="metric-card">
            <div class="metric-icon">🟡</div>
            <div class="metric-content">
              <div class="metric-value">${mediumCount}</div>
              <div class="metric-label">Medium Severity</div>
              <div class="metric-status good">Scheduled Patching</div>
            </div>
          </div>
          
          <div class="metric-card">
            <div class="metric-icon">📊</div>
            <div class="metric-content">
              <div class="metric-value">${openCount}</div>
              <div class="metric-label">Open Vulnerabilities</div>
              <div class="metric-status ${openCount > 0 ? 'warning' : 'good'}">
                ${openCount > 0 ? 'Needs Attention' : 'All Resolved'}
              </div>
            </div>
          </div>
        </div>
        
        <div class="vuln-actions">
          <button class="action-btn primary" id="scan-vulnerabilities">
            <span>🔍</span>
            Scan for Vulnerabilities
          </button>
          <button class="action-btn" id="deploy-patches">
            <span>🔄</span>
            Deploy Patches
          </button>
          <button class="action-btn" id="risk-assessment">
            <span>📊</span>
            Risk Assessment
          </button>
          <button class="action-btn danger" id="emergency-patch">
            <span>🚨</span>
            Emergency Patch
          </button>
        </div>
      </div>
      
      <div class="patch-management">
        <div class="patch-header">
          <h3>Patch Management Dashboard</h3>
          <div class="patch-stats">
            <div class="patch-stat">
              <span class="stat-value">89%</span>
              <span class="stat-label">Patch Compliance</span>
            </div>
            <div class="patch-stat">
              <span class="stat-value">24h</span>
              <span class="stat-label">Critical Patch SLA</span>
            </div>
            <div class="patch-stat">
              <span class="stat-value">156</span>
              <span class="stat-label">Patches This Month</span>
            </div>
          </div>
        </div>
        
        <div class="patch-timeline">
          <h4>Patch Deployment Timeline</h4>
          <div class="timeline-chart">
            <div class="timeline-bar critical" style="width: 25%" title="Critical: 24h SLA"></div>
            <div class="timeline-bar high" style="width: 35%" title="High: 7 days SLA"></div>
            <div class="timeline-bar medium" style="width: 40%" title="Medium: 30 days SLA"></div>
          </div>
          <div class="timeline-labels">
            <span>0-24h</span>
            <span>1-7 days</span>
            <span>8-30 days</span>
          </div>
        </div>
      </div>
      
      <div class="vulnerability-table">
        <div class="vuln-table-header">
          <h3>Vulnerability Inventory</h3>
          <div class="vuln-filters">
            <select class="severity-filter">
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select class="status-filter">
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="in-progress">In Progress</option>
              <option value="patched">Patched</option>
            </select>
            <input type="text" placeholder="Search CVE..." class="cve-search">
          </div>
        </div>
        
        <div class="vuln-list">
          <div class="table-header">
            <div class="col">CVE ID</div>
            <div class="col">Severity</div>
            <div class="col">CVSS Score</div>
            <div class="col">Title</div>
            <div class="col">Affected Systems</div>
            <div class="col">Status</div>
            <div class="col">Patch Status</div>
            <div class="col">Actions</div>
          </div>
          
          ${vulnerabilities.map(vuln => `
            <div class="vuln-row ${vuln.severity}">
              <div class="col cve-id">
                <a href="#" class="cve-link">${vuln.id}</a>
              </div>
              <div class="col">
                <div class="severity-badge ${vuln.severity}">
                  ${vuln.severity === 'critical' ? '🔴' : vuln.severity === 'high' ? '🟠' : '🟡'} 
                  ${vuln.severity.toUpperCase()}
                </div>
              </div>
              <div class="col">
                <div class="cvss-score ${vuln.severity}">
                  ${vuln.score}
                </div>
              </div>
              <div class="col vuln-title">${vuln.title}</div>
              <div class="col">
                <div class="affected-count">${vuln.affected} systems</div>
              </div>
              <div class="col">
                <div class="status-badge ${vuln.status}">
                  ${vuln.status === 'open' ? '🔴 Open' : 
                    vuln.status === 'in-progress' ? '🟡 In Progress' : 
                    '🟢 Patched'}
                </div>
              </div>
              <div class="col">
                <div class="patch-status ${vuln.patch === 'Available' ? 'available' : vuln.patch === 'Applied' ? 'applied' : 'testing'}">
                  ${vuln.patch}
                </div>
              </div>
              <div class="col">
                <div class="vuln-actions">
                  <button class="action-btn-sm" data-cve="${vuln.id}">Details</button>
                  ${vuln.patch === 'Available' ? 
                    '<button class="action-btn-sm primary" data-cve="' + vuln.id + '">Patch</button>' : 
                    '<button class="action-btn-sm" data-cve="' + vuln.id + '">Monitor</button>'}
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `
}

// Identity Protection - Identity Threat Detection & Response
function renderIdentityProtection(): string {
  const identityThreats = [
    { id: 'id-001', user: 'john.smith@company.com', riskScore: 95, threatType: 'Credential Stuffing', location: 'Moscow, Russia', time: '5 min ago', status: 'blocked', severity: 'critical' },
    { id: 'id-002', user: 'sarah.johnson@company.com', riskScore: 72, threatType: 'Unusual Login Pattern', location: 'New York, USA', time: '15 min ago', status: 'monitoring', severity: 'medium' },
    { id: 'id-003', user: 'admin@company.com', riskScore: 88, threatType: 'Privileged Access Anomaly', location: 'London, UK', time: '1 hour ago', status: 'investigating', severity: 'high' },
    { id: 'id-004', user: 'mike.wilson@company.com', riskScore: 45, threatType: 'Password Spray', location: 'Beijing, China', time: '2 hours ago', status: 'blocked', severity: 'high' }
  ]
  
  const criticalThreats = identityThreats.filter(t => t.severity === 'critical').length
  const highThreats = identityThreats.filter(t => t.severity === 'high').length
  const blockedThreats = identityThreats.filter(t => t.status === 'blocked').length
  const avgRiskScore = Math.round(identityThreats.reduce((sum, t) => sum + t.riskScore, 0) / identityThreats.length)
  
  return `
    <div class="identity-protection-interface">
      <div class="identity-overview">
        <div class="identity-metrics">
          <div class="metric-card critical">
            <div class="metric-icon">🚨</div>
            <div class="metric-content">
              <div class="metric-value">${criticalThreats}</div>
              <div class="metric-label">Critical Identity Threats</div>
              <div class="metric-status critical">Immediate Response Required</div>
            </div>
          </div>
          
          <div class="metric-card warning">
            <div class="metric-icon">⚠️</div>
            <div class="metric-content">
              <div class="metric-value">${highThreats}</div>
              <div class="metric-label">High Risk Events</div>
              <div class="metric-status warning">Active Investigation</div>
            </div>
          </div>
          
          <div class="metric-card">
            <div class="metric-icon">🛡️</div>
            <div class="metric-content">
              <div class="metric-value">${blockedThreats}</div>
              <div class="metric-label">Threats Blocked</div>
              <div class="metric-status good">Auto-Protection Active</div>
            </div>
          </div>
          
          <div class="metric-card">
            <div class="metric-icon">📊</div>
            <div class="metric-content">
              <div class="metric-value">${avgRiskScore}</div>
              <div class="metric-label">Average Risk Score</div>
              <div class="metric-status ${avgRiskScore >= 80 ? 'critical' : avgRiskScore >= 60 ? 'warning' : 'good'}">
                ${avgRiskScore >= 80 ? 'High Risk' : avgRiskScore >= 60 ? 'Medium Risk' : 'Low Risk'}
              </div>
            </div>
          </div>
        </div>
        
        <div class="identity-actions">
          <button class="action-btn primary" id="analyze-identity-risks">
            <span>🔍</span>
            Analyze Identity Risks
          </button>
          <button class="action-btn" id="review-access-patterns">
            <span>👀</span>
            Review Access Patterns
          </button>
          <button class="action-btn" id="identity-baseline">
            <span>📊</span>
            Update Baseline
          </button>
          <button class="action-btn danger" id="emergency-lockdown">
            <span>🔒</span>
            Emergency Lockdown
          </button>
        </div>
      </div>
      
      <div class="identity-analytics">
        <div class="risk-dashboard">
          <h3>Identity Risk Dashboard</h3>
          <div class="risk-categories">
            <div class="risk-category">
              <div class="risk-icon">🔑</div>
              <div class="risk-info">
                <h4>Credential Compromise</h4>
                <div class="risk-level high">High Risk</div>
                <div class="risk-count">12 active threats</div>
              </div>
            </div>
            <div class="risk-category">
              <div class="risk-icon">🌍</div>
              <div class="risk-info">
                <h4>Impossible Travel</h4>
                <div class="risk-level medium">Medium Risk</div>
                <div class="risk-count">3 anomalies detected</div>
              </div>
            </div>
            <div class="risk-category">
              <div class="risk-icon">👑</div>
              <div class="risk-info">
                <h4>Privileged Account Risk</h4>
                <div class="risk-level critical">Critical Risk</div>
                <div class="risk-count">2 admin accounts flagged</div>
              </div>
            </div>
          </div>
        </div>
        
        <div class="behavior-analytics">
          <h3>User Behavior Analytics</h3>
          <div class="behavior-chart">
            <div class="behavior-metric">
              <span class="metric-name">Login Frequency</span>
              <div class="metric-bar">
                <div class="metric-fill normal" style="width: 85%"></div>
              </div>
              <span class="metric-status normal">Normal</span>
            </div>
            <div class="behavior-metric">
              <span class="metric-name">Access Patterns</span>
              <div class="metric-bar">
                <div class="metric-fill suspicious" style="width: 65%"></div>
              </div>
              <span class="metric-status suspicious">Suspicious</span>
            </div>
            <div class="behavior-metric">
              <span class="metric-name">Geographic Spread</span>
              <div class="metric-bar">
                <div class="metric-fill anomalous" style="width: 45%"></div>
              </div>
              <span class="metric-status anomalous">Anomalous</span>
            </div>
          </div>
        </div>
      </div>
      
      <div class="identity-threats-table">
        <div class="threats-header">
          <h3>Active Identity Threats</h3>
          <div class="threat-filters">
            <select class="severity-filter">
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select class="status-filter">
              <option value="all">All Statuses</option>
              <option value="blocked">Blocked</option>
              <option value="monitoring">Monitoring</option>
              <option value="investigating">Investigating</option>
            </select>
            <input type="text" placeholder="Search users..." class="user-search">
          </div>
        </div>
        
        <div class="threats-list">
          <div class="table-header">
            <div class="col">User</div>
            <div class="col">Risk Score</div>
            <div class="col">Threat Type</div>
            <div class="col">Location</div>
            <div class="col">Time</div>
            <div class="col">Status</div>
            <div class="col">Actions</div>
          </div>
          
          ${identityThreats.map(threat => `
            <div class="threat-row ${threat.severity}">
              <div class="col user-info">
                <div class="user-avatar">👤</div>
                <div class="user-details">
                  <div class="user-email">${threat.user}</div>
                  <div class="threat-id">${threat.id}</div>
                </div>
              </div>
              <div class="col">
                <div class="risk-score ${threat.riskScore >= 80 ? 'critical' : threat.riskScore >= 60 ? 'warning' : 'good'}">
                  ${threat.riskScore}
                  <div class="risk-bar">
                    <div class="risk-fill" style="width: ${threat.riskScore}%"></div>
                  </div>
                </div>
              </div>
              <div class="col threat-type">${threat.threatType}</div>
              <div class="col location">${threat.location}</div>
              <div class="col time">${threat.time}</div>
              <div class="col">
                <div class="status-badge ${threat.status}">
                  ${threat.status === 'blocked' ? '🛡️ Blocked' : 
                    threat.status === 'monitoring' ? '👀 Monitoring' : 
                    '🔍 Investigating'}
                </div>
              </div>
              <div class="col">
                <div class="threat-actions">
                  <button class="action-btn-sm" data-threat="${threat.id}">Details</button>
                  <button class="action-btn-sm ${threat.status === 'blocked' ? '' : 'danger'}" data-threat="${threat.id}">
                    ${threat.status === 'blocked' ? 'Unblock' : 'Block'}
                  </button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `
}

// Multi-Factor Authentication Management
function renderMFA(): string {
  const mfaUsers = [
    { id: 'mfa-001', user: 'john.smith@company.com', status: 'enrolled', method: 'Authenticator App', lastUsed: '2 min ago', backupCodes: 8, riskLevel: 'low' },
    { id: 'mfa-002', user: 'sarah.johnson@company.com', status: 'enrolled', method: 'SMS + App', lastUsed: '1 hour ago', backupCodes: 10, riskLevel: 'low' },
    { id: 'mfa-003', user: 'mike.wilson@company.com', status: 'pending', method: 'Not Set', lastUsed: 'Never', backupCodes: 0, riskLevel: 'high' },
    { id: 'mfa-004', user: 'admin@company.com', status: 'enrolled', method: 'Hardware Token', lastUsed: '5 min ago', backupCodes: 10, riskLevel: 'low' }
  ]
  
  const enrolledCount = mfaUsers.filter(u => u.status === 'enrolled').length
  const pendingCount = mfaUsers.filter(u => u.status === 'pending').length
  const enrollmentRate = Math.round((enrolledCount / mfaUsers.length) * 100)
  const highRiskCount = mfaUsers.filter(u => u.riskLevel === 'high').length
  
  return `
    <div class="mfa-interface">
      <div class="mfa-overview">
        <div class="mfa-metrics">
          <div class="metric-card">
            <div class="metric-icon">🔑</div>
            <div class="metric-content">
              <div class="metric-value">${enrolledCount}</div>
              <div class="metric-label">Users Enrolled</div>
              <div class="metric-status good">MFA Active</div>
            </div>
          </div>
          
          <div class="metric-card ${pendingCount > 0 ? 'warning' : ''}">
            <div class="metric-icon">⏳</div>
            <div class="metric-content">
              <div class="metric-value">${pendingCount}</div>
              <div class="metric-label">Pending Enrollment</div>
              <div class="metric-status ${pendingCount > 0 ? 'warning' : 'good'}">
                ${pendingCount > 0 ? 'Action Required' : 'All Enrolled'}
              </div>
            </div>
          </div>
          
          <div class="metric-card">
            <div class="metric-icon">📊</div>
            <div class="metric-content">
              <div class="metric-value">${enrollmentRate}%</div>
              <div class="metric-label">Enrollment Rate</div>
              <div class="metric-status ${enrollmentRate >= 90 ? 'good' : enrollmentRate >= 70 ? 'warning' : 'error'}">
                ${enrollmentRate >= 90 ? 'Excellent' : enrollmentRate >= 70 ? 'Good' : 'Needs Improvement'}
              </div>
            </div>
          </div>
          
          <div class="metric-card ${highRiskCount > 0 ? 'error' : ''}">
            <div class="metric-icon">⚠️</div>
            <div class="metric-content">
              <div class="metric-value">${highRiskCount}</div>
              <div class="metric-label">High Risk Users</div>
              <div class="metric-status ${highRiskCount > 0 ? 'error' : 'good'}">
                ${highRiskCount > 0 ? 'Immediate Action' : 'All Secure'}
              </div>
            </div>
          </div>
        </div>
        
        <div class="mfa-actions">
          <button class="action-btn primary" id="enforce-mfa-enrollment">
            <span>🔐</span>
            Enforce MFA Enrollment
          </button>
          <button class="action-btn" id="send-enrollment-reminders">
            <span>📧</span>
            Send Reminders
          </button>
          <button class="action-btn" id="mfa-policy-config">
            <span>⚙️</span>
            Configure Policies
          </button>
          <button class="action-btn danger" id="reset-all-mfa">
            <span>🔄</span>
            Reset All MFA
          </button>
        </div>
      </div>
      
      <div class="mfa-policies">
        <div class="policies-header">
          <h3>MFA Policies & Configuration</h3>
          <button class="add-policy-btn">+ Add Policy</button>
        </div>
        
        <div class="policy-grid">
          <div class="policy-card active">
            <div class="policy-header">
              <div class="policy-icon">🏢</div>
              <div class="policy-info">
                <h4>Admin Users Policy</h4>
                <p>Mandatory MFA for all administrative accounts</p>
              </div>
              <div class="policy-status enforced">Enforced</div>
            </div>
            <div class="policy-details">
              <div class="policy-setting">
                <span>Required Methods:</span>
                <span>Hardware Token + App</span>
              </div>
              <div class="policy-setting">
                <span>Grace Period:</span>
                <span>0 days</span>
              </div>
            </div>
          </div>
          
          <div class="policy-card active">
            <div class="policy-header">
              <div class="policy-icon">👥</div>
              <div class="policy-info">
                <h4>Standard Users Policy</h4>
                <p>MFA required for all users with 7-day grace period</p>
              </div>
              <div class="policy-status enforced">Enforced</div>
            </div>
            <div class="policy-details">
              <div class="policy-setting">
                <span>Required Methods:</span>
                <span>Any MFA Method</span>
              </div>
              <div class="policy-setting">
                <span>Grace Period:</span>
                <span>7 days</span>
              </div>
            </div>
          </div>
          
          <div class="policy-card">
            <div class="policy-header">
              <div class="policy-icon">🌍</div>
              <div class="policy-info">
                <h4>High-Risk Locations</h4>
                <p>Enhanced MFA for logins from high-risk locations</p>
              </div>
              <div class="policy-status active">Active</div>
            </div>
            <div class="policy-details">
              <div class="policy-setting">
                <span>Trigger:</span>
                <span>Geo-location Risk</span>
              </div>
              <div class="policy-setting">
                <span>Action:</span>
                <span>Require Additional Auth</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="mfa-users-table">
        <div class="users-header">
          <h3>MFA User Status</h3>
          <div class="mfa-filters">
            <select class="status-filter">
              <option value="all">All Users</option>
              <option value="enrolled">Enrolled</option>
              <option value="pending">Pending</option>
              <option value="exempt">Exempt</option>
            </select>
            <select class="method-filter">
              <option value="all">All Methods</option>
              <option value="app">Authenticator App</option>
              <option value="sms">SMS</option>
              <option value="hardware">Hardware Token</option>
            </select>
            <input type="text" placeholder="Search users..." class="user-search">
          </div>
        </div>
        
        <div class="mfa-users-list">
          <div class="table-header">
            <div class="col">User</div>
            <div class="col">Status</div>
            <div class="col">MFA Method</div>
            <div class="col">Last Used</div>
            <div class="col">Backup Codes</div>
            <div class="col">Risk Level</div>
            <div class="col">Actions</div>
          </div>
          
          ${mfaUsers.map(user => `
            <div class="mfa-user-row ${user.status}">
              <div class="col user-info">
                <div class="user-avatar">👤</div>
                <div class="user-details">
                  <div class="user-email">${user.user}</div>
                  <div class="user-id">${user.id}</div>
                </div>
              </div>
              <div class="col">
                <div class="status-badge ${user.status}">
                  ${user.status === 'enrolled' ? '🟢 Enrolled' : 
                    user.status === 'pending' ? '🟡 Pending' : 
                    '🔴 Not Enrolled'}
                </div>
              </div>
              <div class="col mfa-method">
                ${user.method === 'Not Set' ? 
                  '<span class="no-method">Not Set</span>' : 
                  `<span class="method-name">${user.method}</span>`}
              </div>
              <div class="col last-used">${user.lastUsed}</div>
              <div class="col backup-codes">
                <div class="codes-count ${user.backupCodes < 5 ? 'low' : 'good'}">
                  ${user.backupCodes}/10
                </div>
              </div>
              <div class="col">
                <div class="risk-badge ${user.riskLevel}">
                  ${user.riskLevel === 'low' ? '🟢 Low' : 
                    user.riskLevel === 'medium' ? '🟡 Medium' : 
                    '🔴 High'}
                </div>
              </div>
              <div class="col">
                <div class="user-actions">
                  ${user.status === 'pending' ? 
                    '<button class="action-btn-sm primary" data-user="' + user.id + '">Enroll</button>' : 
                    '<button class="action-btn-sm" data-user="' + user.id + '">Manage</button>'}
                  <button class="action-btn-sm" data-user="${user.id}">Reset</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <div class="mfa-analytics">
        <div class="authentication-stats">
          <h3>Authentication Statistics (30 Days)</h3>
          <div class="auth-chart">
            <div class="chart-bars">
              <div class="auth-bar success" style="height: 85%" title="Successful: 85%"></div>
              <div class="auth-bar failed" style="height: 12%" title="Failed: 12%"></div>
              <div class="auth-bar bypassed" style="height: 3%" title="Bypassed: 3%"></div>
            </div>
            <div class="auth-labels">
              <span class="success">Successful (85%)</span>
              <span class="failed">Failed (12%)</span>
              <span class="bypassed">Bypassed (3%)</span>
            </div>
          </div>
        </div>
        
        <div class="method-distribution">
          <h3>MFA Method Distribution</h3>
          <div class="method-stats">
            <div class="method-stat">
              <span class="method-icon">📱</span>
              <span class="method-name">Authenticator App</span>
              <div class="method-bar">
                <div class="method-fill" style="width: 60%"></div>
              </div>
              <span class="method-percent">60%</span>
            </div>
            <div class="method-stat">
              <span class="method-icon">💬</span>
              <span class="method-name">SMS</span>
              <div class="method-bar">
                <div class="method-fill" style="width: 25%"></div>
              </div>
              <span class="method-percent">25%</span>
            </div>
            <div class="method-stat">
              <span class="method-icon">🔑</span>
              <span class="method-name">Hardware Token</span>
              <div class="method-bar">
                <div class="method-fill" style="width: 15%"></div>
              </div>
              <span class="method-percent">15%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderPrivilegedAccess(): string {
  const privilegedAccounts = [
    { user: 'admin@entgrade.com', role: 'System Administrator', status: 'active', lastAccess: '10 min ago', sessionTime: '45 min', riskScore: 'low', jitStatus: 'enabled' },
    { user: 'db.admin@entgrade.com', role: 'Database Administrator', status: 'active', lastAccess: '2 hours ago', sessionTime: '30 min', riskScore: 'medium', jitStatus: 'enabled' },
    { user: 'network.admin@entgrade.com', role: 'Network Administrator', status: 'requesting', lastAccess: 'N/A', sessionTime: 'N/A', riskScore: 'high', jitStatus: 'pending' },
    { user: 'backup.admin@entgrade.com', role: 'Backup Administrator', status: 'inactive', lastAccess: '5 days ago', sessionTime: '0 min', riskScore: 'low', jitStatus: 'disabled' },
    { user: 'security.admin@entgrade.com', role: 'Security Administrator', status: 'active', lastAccess: '30 min ago', sessionTime: '2 hours', riskScore: 'low', jitStatus: 'enabled' }
  ]

  const accessRequests = [
    { user: 'john.smith@entgrade.com', resource: 'Production Database', reason: 'Emergency hotfix deployment', requestTime: '5 min ago', status: 'pending', approver: 'security.admin@entgrade.com' },
    { user: 'sarah.johnson@entgrade.com', resource: 'Domain Controller', reason: 'User account reset', requestTime: '15 min ago', status: 'approved', approver: 'admin@entgrade.com' },
    { user: 'mike.wilson@entgrade.com', resource: 'Financial Systems', reason: 'Quarterly audit access', requestTime: '1 hour ago', status: 'reviewing', approver: 'compliance.manager@entgrade.com' },
    { user: 'lisa.chen@entgrade.com', resource: 'HR Database', reason: 'Payroll processing', requestTime: '2 hours ago', status: 'denied', approver: 'hr.manager@entgrade.com' }
  ]

  const sessionMonitoring = [
    { user: 'admin@entgrade.com', resource: 'Windows Server 2022', startTime: '14:30', duration: '45 min', actions: 127, riskEvents: 0, status: 'active' },
    { user: 'db.admin@entgrade.com', resource: 'MySQL Cluster', startTime: '12:15', duration: '2h 30m', actions: 89, riskEvents: 1, status: 'monitoring' },
    { user: 'security.admin@entgrade.com', resource: 'SIEM Console', startTime: '09:00', duration: '6h 15m', actions: 234, riskEvents: 0, status: 'active' }
  ]

  return `
    <div class="privileged-access-interface">
      <div class="pam-header">
        <h1>Privileged Access Management</h1>
        <div class="pam-controls">
          <button class="action-btn primary">
            <span class="btn-icon">🔐</span>
            Request Access
          </button>
          <button class="action-btn">
            <span class="btn-icon">📊</span>
            Generate Report
          </button>
        </div>
      </div>
      
      <div class="pam-metrics">
        <div class="metric-card">
          <div class="metric-icon">👥</div>
          <div class="metric-value">15</div>
          <div class="metric-label">Privileged Accounts</div>
          <div class="metric-trend positive">+2 this month</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">⏱️</div>
          <div class="metric-value">4</div>
          <div class="metric-label">Active Sessions</div>
          <div class="metric-trend neutral">No change</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">📋</div>
          <div class="metric-value">12</div>
          <div class="metric-label">Pending Requests</div>
          <div class="metric-trend negative">+8 today</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">⚠️</div>
          <div class="metric-value">3</div>
          <div class="metric-label">Risk Events</div>
          <div class="metric-trend positive">-2 this week</div>
        </div>
      </div>
      
      <div class="pam-tabs">
        <div class="tab active" data-tab="accounts">Privileged Accounts</div>
        <div class="tab" data-tab="requests">Access Requests</div>
        <div class="tab" data-tab="sessions">Session Monitoring</div>
        <div class="tab" data-tab="policies">JIT Policies</div>
      </div>
      
      <div class="tab-content active" id="accounts-tab">
        <div class="accounts-header">
          <div class="accounts-filters">
            <select class="status-filter">
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="requesting">Requesting</option>
            </select>
            <select class="risk-filter">
              <option value="all">All Risk Levels</option>
              <option value="low">Low Risk</option>
              <option value="medium">Medium Risk</option>
              <option value="high">High Risk</option>
            </select>
            <input type="text" placeholder="Search accounts..." class="account-search">
          </div>
        </div>
        
        <div class="privileged-accounts-table">
          <div class="table-header">
            <div class="col">User</div>
            <div class="col">Role</div>
            <div class="col">Status</div>
            <div class="col">Last Access</div>
            <div class="col">Session Time</div>
            <div class="col">Risk Score</div>
            <div class="col">JIT Status</div>
            <div class="col">Actions</div>
          </div>
          
          ${privilegedAccounts.map(account => `
            <div class="account-row ${account.status}">
              <div class="col user-info">
                <div class="user-avatar">👤</div>
                <div class="user-details">
                  <div class="user-email">${account.user}</div>
                  <div class="user-dept">IT Department</div>
                </div>
              </div>
              <div class="col role-info">
                <div class="role-name">${account.role}</div>
                <div class="role-permissions">Admin Level</div>
              </div>
              <div class="col">
                <div class="status-badge ${account.status}">
                  ${account.status === 'active' ? '🟢 Active' : 
                    account.status === 'requesting' ? '🟡 Requesting' : 
                    '🔴 Inactive'}
                </div>
              </div>
              <div class="col">${account.lastAccess}</div>
              <div class="col">
                <div class="session-time ${account.sessionTime === 'N/A' ? 'no-session' : ''}">
                  ${account.sessionTime}
                </div>
              </div>
              <div class="col">
                <div class="risk-badge ${account.riskScore}">
                  ${account.riskScore === 'low' ? '🟢 Low' : 
                    account.riskScore === 'medium' ? '🟡 Medium' : 
                    '🔴 High'}
                </div>
              </div>
              <div class="col">
                <div class="jit-status ${account.jitStatus}">
                  ${account.jitStatus === 'enabled' ? '🟢 Enabled' : 
                    account.jitStatus === 'pending' ? '🟡 Pending' : 
                    '🔴 Disabled'}
                </div>
              </div>
              <div class="col">
                <div class="account-actions">
                  <button class="action-btn-sm primary" data-account="${account.user}">Manage</button>
                  ${account.status === 'active' ? 
                    '<button class="action-btn-sm danger" data-account="' + account.user + '">Revoke</button>' : 
                    '<button class="action-btn-sm" data-account="' + account.user + '">Grant</button>'}
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <div class="tab-content" id="requests-tab">
        <div class="requests-header">
          <h3>Access Requests</h3>
          <div class="request-filters">
            <select class="status-filter">
              <option value="all">All Requests</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="denied">Denied</option>
            </select>
            <select class="time-filter">
              <option value="24h">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
          </div>
        </div>
        
        <div class="access-requests-table">
          <div class="table-header">
            <div class="col">User</div>
            <div class="col">Resource</div>
            <div class="col">Reason</div>
            <div class="col">Requested</div>
            <div class="col">Status</div>
            <div class="col">Approver</div>
            <div class="col">Actions</div>
          </div>
          
          ${accessRequests.map(request => `
            <div class="request-row ${request.status}">
              <div class="col user-info">
                <div class="user-avatar">👤</div>
                <div class="user-name">${request.user}</div>
              </div>
              <div class="col resource-info">
                <div class="resource-name">${request.resource}</div>
                <div class="resource-type">Critical System</div>
              </div>
              <div class="col reason-info">
                <div class="request-reason">${request.reason}</div>
              </div>
              <div class="col">${request.requestTime}</div>
              <div class="col">
                <div class="status-badge ${request.status}">
                  ${request.status === 'approved' ? '🟢 Approved' : 
                    request.status === 'pending' ? '🟡 Pending' : 
                    request.status === 'reviewing' ? '🔵 Reviewing' :
                    '🔴 Denied'}
                </div>
              </div>
              <div class="col">${request.approver}</div>
              <div class="col">
                <div class="request-actions">
                  ${request.status === 'pending' ? `
                    <button class="action-btn-sm success" data-request="${request.user}">Approve</button>
                    <button class="action-btn-sm danger" data-request="${request.user}">Deny</button>
                  ` : `
                    <button class="action-btn-sm" data-request="${request.user}">View</button>
                  `}
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <div class="tab-content" id="sessions-tab">
        <div class="sessions-header">
          <h3>Active Sessions</h3>
          <div class="session-controls">
            <button class="action-btn primary">
              <span class="btn-icon">📹</span>
              Start Recording
            </button>
            <button class="action-btn danger">
              <span class="btn-icon">⛔</span>
              Terminate All
            </button>
          </div>
        </div>
        
        <div class="session-monitoring-table">
          <div class="table-header">
            <div class="col">User</div>
            <div class="col">Resource</div>
            <div class="col">Start Time</div>
            <div class="col">Duration</div>
            <div class="col">Actions</div>
            <div class="col">Risk Events</div>
            <div class="col">Status</div>
            <div class="col">Controls</div>
          </div>
          
          ${sessionMonitoring.map(session => `
            <div class="session-row ${session.status}">
              <div class="col user-info">
                <div class="user-avatar">👤</div>
                <div class="user-name">${session.user}</div>
              </div>
              <div class="col resource-info">
                <div class="resource-name">${session.resource}</div>
                <div class="resource-ip">192.168.1.${Math.floor(Math.random() * 200) + 10}</div>
              </div>
              <div class="col">${session.startTime}</div>
              <div class="col duration-info">
                <div class="session-duration">${session.duration}</div>
              </div>
              <div class="col">
                <div class="actions-count">${session.actions} commands</div>
              </div>
              <div class="col">
                <div class="risk-events ${session.riskEvents > 0 ? 'has-risks' : 'no-risks'}">
                  ${session.riskEvents > 0 ? `⚠️ ${session.riskEvents}` : '✅ 0'}
                </div>
              </div>
              <div class="col">
                <div class="status-badge ${session.status}">
                  ${session.status === 'active' ? '🟢 Active' : '🔍 Monitoring'}
                </div>
              </div>
              <div class="col">
                <div class="session-controls">
                  <button class="action-btn-sm" data-session="${session.user}">View</button>
                  <button class="action-btn-sm danger" data-session="${session.user}">Terminate</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <div class="tab-content" id="policies-tab">
        <div class="policies-header">
          <h3>Just-In-Time Access Policies</h3>
          <button class="action-btn primary">
            <span class="btn-icon">➕</span>
            Create Policy
          </button>
        </div>
        
        <div class="jit-policies">
          <div class="policy-card">
            <div class="policy-header">
              <div class="policy-icon">🛡️</div>
              <div class="policy-info">
                <h4>Production Systems</h4>
                <p>Require approval for production system access</p>
              </div>
              <div class="policy-status active">Active</div>
            </div>
            <div class="policy-details">
              <div class="policy-setting">
                <span>Max Duration:</span>
                <span>4 hours</span>
              </div>
              <div class="policy-setting">
                <span>Approval Required:</span>
                <span>Yes</span>
              </div>
              <div class="policy-setting">
                <span>Recording:</span>
                <span>Mandatory</span>
              </div>
            </div>
          </div>
          
          <div class="policy-card">
            <div class="policy-header">
              <div class="policy-icon">💾</div>
              <div class="policy-info">
                <h4>Database Access</h4>
                <p>Time-limited database administrative access</p>
              </div>
              <div class="policy-status active">Active</div>
            </div>
            <div class="policy-details">
              <div class="policy-setting">
                <span>Max Duration:</span>
                <span>2 hours</span>
              </div>
              <div class="policy-setting">
                <span>Approval Required:</span>
                <span>Manager + DBA</span>
              </div>
              <div class="policy-setting">
                <span>Recording:</span>
                <span>Full Session</span>
              </div>
            </div>
          </div>
          
          <div class="policy-card">
            <div class="policy-header">
              <div class="policy-icon">🌐</div>
              <div class="policy-info">
                <h4>Network Infrastructure</h4>
                <p>Emergency network access with full monitoring</p>
              </div>
              <div class="policy-status active">Active</div>
            </div>
            <div class="policy-details">
              <div class="policy-setting">
                <span>Max Duration:</span>
                <span>1 hour</span>
              </div>
              <div class="policy-setting">
                <span>Approval Required:</span>
                <span>Security Team</span>
              </div>
              <div class="policy-setting">
                <span>Recording:</span>
                <span>Commands Only</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderSOCDashboard(): string {
  const activeAlerts = [
    { id: 'SOC-001', severity: 'critical', title: 'Advanced Persistent Threat Detected', source: 'EDR Agent', time: '2 min ago', status: 'investigating', analyst: 'Sarah Chen', category: 'Malware' },
    { id: 'SOC-002', severity: 'high', title: 'Suspicious PowerShell Activity', source: 'SIEM', time: '8 min ago', status: 'triaging', analyst: 'Mike Johnson', category: 'Suspicious Activity' },
    { id: 'SOC-003', severity: 'medium', title: 'Failed Login Attempts', source: 'Identity Protection', time: '15 min ago', status: 'monitoring', analyst: 'Auto-Assigned', category: 'Authentication' },
    { id: 'SOC-004', severity: 'high', title: 'Data Exfiltration Attempt', source: 'DLP', time: '23 min ago', status: 'escalated', analyst: 'Tom Wilson', category: 'Data Loss' },
    { id: 'SOC-005', severity: 'medium', title: 'Unusual Network Traffic', source: 'Network Monitor', time: '1 hour ago', status: 'resolved', analyst: 'Lisa Park', category: 'Network' }
  ]

  const socMetrics = {
    criticalAlerts: activeAlerts.filter(a => a.severity === 'critical').length,
    highAlerts: activeAlerts.filter(a => a.severity === 'high').length,
    avgResponseTime: '8 min',
    activeAnalysts: 12,
    alertsToday: 247,
    resolvedToday: 239
  }

  const threatIntelligence = [
    { threat: 'LockBit Ransomware', riskLevel: 'critical', lastSeen: '2 hours ago', ttp: 'T1486', indicators: 15 },
    { threat: 'APT29 Campaign', riskLevel: 'high', lastSeen: '6 hours ago', ttp: 'T1055', indicators: 8 },
    { threat: 'Phishing Campaign', riskLevel: 'medium', lastSeen: '1 day ago', ttp: 'T1566', indicators: 23 },
    { threat: 'Crypto Mining Botnet', riskLevel: 'medium', lastSeen: '2 days ago', ttp: 'T1496', indicators: 12 }
  ]

  return `
    <div class="soc-dashboard-interface">
      <div class="soc-header">
        <div class="soc-status">
          <div class="status-indicator active">
            <div class="status-pulse"></div>
            <span class="status-text">SOC ACTIVE</span>
          </div>
          <div class="soc-time">
            <div class="current-time">${new Date().toLocaleTimeString()}</div>
            <div class="timezone">EST - 24/7 Operations</div>
          </div>
        </div>
        
        <div class="soc-controls">
          <button class="action-btn primary">
            <span class="btn-icon">🚨</span>
            Create Alert
          </button>
          <button class="action-btn">
            <span class="btn-icon">📊</span>
            SOC Report
          </button>
          <button class="action-btn danger">
            <span class="btn-icon">📞</span>
            Escalate
          </button>
        </div>
      </div>
      
      <div class="soc-metrics">
        <div class="metric-card critical">
          <div class="metric-icon">🔴</div>
          <div class="metric-value">${socMetrics.criticalAlerts}</div>
          <div class="metric-label">Critical Alerts</div>
          <div class="metric-trend">Immediate Response</div>
        </div>
        <div class="metric-card warning">
          <div class="metric-icon">🟠</div>
          <div class="metric-value">${socMetrics.highAlerts}</div>
          <div class="metric-label">High Priority</div>
          <div class="metric-trend">Active Investigation</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">⏱️</div>
          <div class="metric-value">${socMetrics.avgResponseTime}</div>
          <div class="metric-label">Avg Response Time</div>
          <div class="metric-trend positive">Below SLA Target</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">👥</div>
          <div class="metric-value">${socMetrics.activeAnalysts}</div>
          <div class="metric-label">Active Analysts</div>
          <div class="metric-trend">Full Coverage</div>
        </div>
      </div>
      
      <div class="soc-main-content">
        <div class="alerts-section">
          <div class="alerts-header">
            <h3>Active Security Alerts</h3>
            <div class="alert-filters">
              <select class="severity-filter">
                <option value="all">All Severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <select class="status-filter">
                <option value="all">All Status</option>
                <option value="investigating">Investigating</option>
                <option value="triaging">Triaging</option>
                <option value="escalated">Escalated</option>
                <option value="resolved">Resolved</option>
              </select>
              <button class="refresh-alerts-btn">🔄</button>
            </div>
          </div>
          
          <div class="alerts-table">
            <div class="table-header">
              <div class="col">Alert ID</div>
              <div class="col">Severity</div>
              <div class="col">Title</div>
              <div class="col">Source</div>
              <div class="col">Time</div>
              <div class="col">Status</div>
              <div class="col">Analyst</div>
              <div class="col">Actions</div>
            </div>
            
            ${activeAlerts.map(alert => `
              <div class="alert-row ${alert.severity}">
                <div class="col alert-id">
                  <a href="#" class="alert-link">${alert.id}</a>
                </div>
                <div class="col">
                  <div class="severity-badge ${alert.severity}">
                    ${alert.severity === 'critical' ? '🔴' : alert.severity === 'high' ? '🟠' : '🟡'} 
                    ${alert.severity.toUpperCase()}
                  </div>
                </div>
                <div class="col alert-title">${alert.title}</div>
                <div class="col source-info">${alert.source}</div>
                <div class="col time-info">${alert.time}</div>
                <div class="col">
                  <div class="status-badge ${alert.status}">
                    ${alert.status === 'investigating' ? '🔍 Investigating' : 
                      alert.status === 'triaging' ? '⚖️ Triaging' :
                      alert.status === 'escalated' ? '⬆️ Escalated' :
                      alert.status === 'monitoring' ? '👀 Monitoring' :
                      '✅ Resolved'}
                  </div>
                </div>
                <div class="col analyst-info">${alert.analyst}</div>
                <div class="col">
                  <div class="alert-actions">
                    <button class="action-btn-sm primary" data-alert="${alert.id}">Investigate</button>
                    <button class="action-btn-sm" data-alert="${alert.id}">Details</button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
        
        <div class="soc-sidebar">
          <div class="threat-intelligence">
            <div class="threat-header">
              <h3>Threat Intelligence</h3>
              <button class="intel-refresh-btn">🔄</button>
            </div>
            
            <div class="threat-feed">
              ${threatIntelligence.map(intel => `
                <div class="threat-item ${intel.riskLevel}">
                  <div class="threat-info">
                    <div class="threat-name">${intel.threat}</div>
                    <div class="threat-details">
                      <span class="ttp-badge">${intel.ttp}</span>
                      <span class="indicators-count">${intel.indicators} IOCs</span>
                    </div>
                    <div class="threat-time">${intel.lastSeen}</div>
                  </div>
                  <div class="threat-level ${intel.riskLevel}">
                    ${intel.riskLevel === 'critical' ? '🔴' : intel.riskLevel === 'high' ? '🟠' : '🟡'}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
          
          <div class="analyst-activity">
            <h3>Analyst Activity</h3>
            <div class="activity-feed">
              <div class="activity-item">
                <div class="analyst-avatar">👤</div>
                <div class="activity-details">
                  <div class="activity-text">
                    <strong>Sarah Chen</strong> escalated alert SOC-001
                  </div>
                  <div class="activity-time">3 min ago</div>
                </div>
              </div>
              <div class="activity-item">
                <div class="analyst-avatar">👤</div>
                <div class="activity-details">
                  <div class="activity-text">
                    <strong>Mike Johnson</strong> started investigation on SOC-002
                  </div>
                  <div class="activity-time">10 min ago</div>
                </div>
              </div>
              <div class="activity-item">
                <div class="analyst-avatar">👤</div>
                <div class="activity-details">
                  <div class="activity-text">
                    <strong>Lisa Park</strong> resolved incident SOC-005
                  </div>
                  <div class="activity-time">1 hour ago</div>
                </div>
              </div>
            </div>
          </div>
          
          <div class="soc-performance">
            <h3>SOC Performance (24h)</h3>
            <div class="performance-metrics">
              <div class="perf-metric">
                <span class="perf-label">Alerts Processed</span>
                <span class="perf-value">${socMetrics.alertsToday}</span>
              </div>
              <div class="perf-metric">
                <span class="perf-label">Resolved</span>
                <span class="perf-value">${socMetrics.resolvedToday}</span>
              </div>
              <div class="perf-metric">
                <span class="perf-label">Resolution Rate</span>
                <span class="perf-value">${Math.round((socMetrics.resolvedToday / socMetrics.alertsToday) * 100)}%</span>
              </div>
              <div class="perf-metric">
                <span class="perf-label">Mean Time to Response</span>
                <span class="perf-value">8 min</span>
              </div>
            </div>
            
            <div class="performance-chart">
              <div class="chart-title">Alert Volume Trend</div>
              <div class="mini-chart">
                <div class="chart-bar" style="height: 60%"></div>
                <div class="chart-bar" style="height: 80%"></div>
                <div class="chart-bar" style="height: 40%"></div>
                <div class="chart-bar" style="height: 90%"></div>
                <div class="chart-bar" style="height: 70%"></div>
                <div class="chart-bar" style="height: 50%"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="soc-footer">
        <div class="shift-info">
          <div class="shift-details">
            <span class="shift-label">Current Shift:</span>
            <span class="shift-time">Day Shift (06:00-18:00 EST)</span>
            <span class="shift-lead">Lead: Sarah Chen</span>
          </div>
        </div>
        
        <div class="emergency-contacts">
          <button class="emergency-btn">📞 Emergency Escalation</button>
          <button class="emergency-btn">🚨 Incident Commander</button>
        </div>
      </div>
    </div>
  `
}

function renderExecutiveDashboard(): string {
  const executiveMetrics = {
    totalSecurityScore: 94,
    criticalRisks: 2,
    financialImpact: '$2.3M',
    complianceScore: 98,
    incidentsThisMonth: 15,
    incidentsResolvedPct: 93,
    avgResolutionTime: '4.2 hours',
    securityInvestmentROI: '340%'
  }

  const riskTrends = [
    { month: 'Jan', criticalRisks: 8, highRisks: 23, mediumRisks: 67 },
    { month: 'Feb', criticalRisks: 5, highRisks: 19, mediumRisks: 54 },
    { month: 'Mar', criticalRisks: 3, highRisks: 16, mediumRisks: 48 },
    { month: 'Apr', criticalRisks: 2, highRisks: 12, mediumRisks: 45 }
  ]

  const topRisks = [
    { category: 'Unpatched Systems', severity: 'critical', affected: '12 endpoints', impact: 'High', eta: '2 days' },
    { category: 'Privileged Access', severity: 'critical', affected: '5 accounts', impact: 'Critical', eta: '1 day' },
    { category: 'Data Exposure', severity: 'high', affected: '3 databases', impact: 'Medium', eta: '5 days' },
    { category: 'Network Security', severity: 'high', affected: '8 segments', impact: 'Medium', eta: '7 days' }
  ]

  const budgetAllocation = [
    { category: 'Endpoint Protection', allocation: 35, spending: 32, status: 'under' },
    { category: 'Network Security', allocation: 25, spending: 28, status: 'over' },
    { category: 'Identity Management', allocation: 20, spending: 19, status: 'under' },
    { category: 'Training & Awareness', allocation: 10, spending: 11, status: 'over' },
    { category: 'Incident Response', allocation: 10, spending: 10, status: 'on-track' }
  ]

  return `
    <div class="executive-dashboard">
      <div class="executive-header">
        <div class="executive-badge-large">
          <span class="executive-icon">📊</span>
          <div>
            <h2>Executive Security Dashboard</h2>
            <p>Strategic overview for C-level executives and board reporting</p>
          </div>
        </div>
      </div>

      <div class="executive-kpi-grid">
        <div class="executive-kpi-card security-score">
          <div class="kpi-icon">🎯</div>
          <div class="kpi-content">
            <div class="kpi-value">${executiveMetrics.totalSecurityScore}<span class="kpi-unit">%</span></div>
            <div class="kpi-label">Overall Security Score</div>
            <div class="kpi-trend positive">+2% from last month</div>
          </div>
          <div class="kpi-gauge">
            <div class="gauge-fill" style="width: ${executiveMetrics.totalSecurityScore}%"></div>
          </div>
        </div>

        <div class="executive-kpi-card critical-risks">
          <div class="kpi-icon">⚠️</div>
          <div class="kpi-content">
            <div class="kpi-value">${executiveMetrics.criticalRisks}</div>
            <div class="kpi-label">Critical Risks</div>
            <div class="kpi-trend negative">-3 from last month</div>
          </div>
        </div>

        <div class="executive-kpi-card financial">
          <div class="kpi-icon">💰</div>
          <div class="kpi-content">
            <div class="kpi-value">${executiveMetrics.financialImpact}</div>
            <div class="kpi-label">Protected Assets Value</div>
            <div class="kpi-trend positive">+12% growth</div>
          </div>
        </div>

        <div class="executive-kpi-card compliance">
          <div class="kpi-icon">📋</div>
          <div class="kpi-content">
            <div class="kpi-value">${executiveMetrics.complianceScore}<span class="kpi-unit">%</span></div>
            <div class="kpi-label">Compliance Score</div>
            <div class="kpi-trend positive">Audit ready</div>
          </div>
        </div>
      </div>

      <div class="executive-content-grid">
        <div class="executive-section risk-overview">
          <div class="section-header">
            <h3>📈 Risk Trends & Analysis</h3>
            <button class="export-btn">Export Report</button>
          </div>
          <div class="risk-trends-chart">
            <div class="chart-legend">
              <span class="legend-item critical">Critical</span>
              <span class="legend-item high">High</span>
              <span class="legend-item medium">Medium</span>
            </div>
            <div class="trend-bars">
              ${riskTrends.map(trend => `
                <div class="trend-month">
                  <div class="trend-bar">
                    <div class="bar-segment critical" style="height: ${trend.criticalRisks * 5}px"></div>
                    <div class="bar-segment high" style="height: ${trend.highRisks * 2}px"></div>
                    <div class="bar-segment medium" style="height: ${trend.mediumRisks}px"></div>
                  </div>
                  <div class="trend-label">${trend.month}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="executive-section top-risks">
          <div class="section-header">
            <h3>🚨 Top Priority Risks</h3>
            <span class="risk-count">${topRisks.length} items</span>
          </div>
          <div class="risks-list">
            ${topRisks.map(risk => `
              <div class="risk-item ${risk.severity}">
                <div class="risk-indicator ${risk.severity}"></div>
                <div class="risk-details">
                  <div class="risk-title">${risk.category}</div>
                  <div class="risk-meta">
                    <span class="risk-affected">${risk.affected}</span>
                    <span class="risk-impact">${risk.impact} Impact</span>
                  </div>
                </div>
                <div class="risk-eta">
                  <div class="eta-label">ETA</div>
                  <div class="eta-value">${risk.eta}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="executive-section incident-summary">
          <div class="section-header">
            <h3>🎯 Incident Response Performance</h3>
          </div>
          <div class="incident-metrics">
            <div class="incident-stat">
              <div class="stat-value">${executiveMetrics.incidentsThisMonth}</div>
              <div class="stat-label">Incidents This Month</div>
              <div class="stat-trend">-20% vs last month</div>
            </div>
            <div class="incident-stat">
              <div class="stat-value">${executiveMetrics.incidentsResolvedPct}<span class="stat-unit">%</span></div>
              <div class="stat-label">Resolution Rate</div>
              <div class="stat-trend">+5% improvement</div>
            </div>
            <div class="incident-stat">
              <div class="stat-value">${executiveMetrics.avgResolutionTime}</div>
              <div class="stat-label">Avg Resolution Time</div>
              <div class="stat-trend">-30 min improvement</div>
            </div>
          </div>
        </div>

        <div class="executive-section budget-allocation">
          <div class="section-header">
            <h3>💼 Security Budget Performance</h3>
            <div class="roi-highlight">ROI: ${executiveMetrics.securityInvestmentROI}</div>
          </div>
          <div class="budget-items">
            ${budgetAllocation.map(item => `
              <div class="budget-item">
                <div class="budget-category">${item.category}</div>
                <div class="budget-bars">
                  <div class="budget-bar allocated">
                    <div class="bar-fill" style="width: ${item.allocation * 3}px"></div>
                    <span class="bar-label">Allocated: ${item.allocation}%</span>
                  </div>
                  <div class="budget-bar spending">
                    <div class="bar-fill ${item.status}" style="width: ${item.spending * 3}px"></div>
                    <span class="bar-label">Spending: ${item.spending}%</span>
                  </div>
                </div>
                <div class="budget-status ${item.status}">
                  ${item.status === 'over' ? '⚠️ Over' : item.status === 'under' ? '✅ Under' : '✅ On Track'}
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="executive-section strategic-initiatives">
          <div class="section-header">
            <h3>🚀 Strategic Security Initiatives</h3>
          </div>
          <div class="initiatives-list">
            <div class="initiative-item">
              <div class="initiative-status in-progress"></div>
              <div class="initiative-content">
                <div class="initiative-title">Zero Trust Architecture Implementation</div>
                <div class="initiative-progress">
                  <div class="progress-bar">
                    <div class="progress-fill" style="width: 65%"></div>
                  </div>
                  <span class="progress-text">65% Complete</span>
                </div>
                <div class="initiative-timeline">Q2 2024 Target</div>
              </div>
            </div>
            <div class="initiative-item">
              <div class="initiative-status completed"></div>
              <div class="initiative-content">
                <div class="initiative-title">SOC 2 Type II Certification</div>
                <div class="initiative-status-text">✅ Completed</div>
                <div class="initiative-timeline">Achieved Q1 2024</div>
              </div>
            </div>
            <div class="initiative-item">
              <div class="initiative-status planned"></div>
              <div class="initiative-content">
                <div class="initiative-title">AI-Powered Threat Detection</div>
                <div class="initiative-status-text">📋 Planned</div>
                <div class="initiative-timeline">Q3 2024 Start</div>
              </div>
            </div>
          </div>
        </div>

        <div class="executive-section compliance-overview">
          <div class="section-header">
            <h3>📊 Regulatory Compliance Status</h3>
          </div>
          <div class="compliance-frameworks">
            <div class="compliance-item">
              <div class="compliance-framework">SOC 2 Type II</div>
              <div class="compliance-status compliant">✅ Compliant</div>
              <div class="compliance-next">Next audit: Dec 2024</div>
            </div>
            <div class="compliance-item">
              <div class="compliance-framework">ISO 27001</div>
              <div class="compliance-status compliant">✅ Compliant</div>
              <div class="compliance-next">Next review: Mar 2024</div>
            </div>
            <div class="compliance-item">
              <div class="compliance-framework">GDPR</div>
              <div class="compliance-status compliant">✅ Compliant</div>
              <div class="compliance-next">Continuous monitoring</div>
            </div>
            <div class="compliance-item">
              <div class="compliance-framework">PCI DSS</div>
              <div class="compliance-status partial">⚠️ Minor Gaps</div>
              <div class="compliance-next">Remediation: 15 days</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderIntrusionDetection(): string {
  const recentEvents = [
    { id: 'IDS-001', timestamp: new Date(Date.now() - 120000), severity: 'critical', category: 'network', source: '203.0.113.0', destination: '192.168.1.10', description: 'Banking trojan C2 communication detected', attackVector: 'Financial Malware', blocked: true },
    { id: 'IDS-002', timestamp: new Date(Date.now() - 300000), severity: 'high', category: 'process', source: 'powershell.exe', destination: 'localhost', description: 'Suspicious PowerShell execution detected', attackVector: 'Living off the Land', blocked: false },
    { id: 'IDS-003', timestamp: new Date(Date.now() - 450000), severity: 'medium', category: 'file', source: '192.168.1.15', destination: '192.168.1.20', description: 'Unauthorized file access attempt', attackVector: 'Data Exfiltration', blocked: true }
  ]

  const systemMetrics = {
    totalEvents: 1247,
    recentEvents: recentEvents.length,
    blockedEvents: recentEvents.filter(e => e.blocked).length,
    severityBreakdown: {
      critical: recentEvents.filter(e => e.severity === 'critical').length,
      high: recentEvents.filter(e => e.severity === 'high').length,
      medium: recentEvents.filter(e => e.severity === 'medium').length,
      low: 0
    }
  }

  return `
    <div class="intrusion-detection-interface">
      <div class="ids-header">
        <h2>🔍 Intrusion Detection System</h2>
        <div class="ids-controls">
          <button class="btn-primary" onclick="startIDS()">
            <span class="icon">▶️</span>
            Start Monitoring
          </button>
          <button class="btn-secondary" onclick="stopIDS()">
            <span class="icon">⏹️</span>
            Stop
          </button>
          <button class="btn-secondary" onclick="exportIDSLogs()">
            <span class="icon">📊</span>
            Export Logs
          </button>
        </div>
      </div>

      <div class="ids-metrics-grid">
        <div class="metric-card">
          <div class="metric-icon">📊</div>
          <div class="metric-value">${systemMetrics.totalEvents.toLocaleString()}</div>
          <div class="metric-label">Total Events</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">🔥</div>
          <div class="metric-value">${systemMetrics.recentEvents}</div>
          <div class="metric-label">Recent Events</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">🛡️</div>
          <div class="metric-value">${systemMetrics.blockedEvents}</div>
          <div class="metric-label">Blocked Threats</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">⚠️</div>
          <div class="metric-value">${systemMetrics.severityBreakdown.critical}</div>
          <div class="metric-label">Critical Events</div>
        </div>
      </div>

      <div class="ids-content-grid">
        <div class="ids-events-panel">
          <div class="panel-header">
            <h3>Recent Security Events</h3>
            <div class="panel-controls">
              <select class="filter-select">
                <option value="all">All Events</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
              </select>
            </div>
          </div>
          <div class="events-list">
            ${recentEvents.map(event => `
              <div class="event-item ${event.severity}">
                <div class="event-header">
                  <div class="event-severity severity-${event.severity}">
                    ${event.severity.toUpperCase()}
                  </div>
                  <div class="event-time">
                    ${formatTime(event.timestamp)}
                  </div>
                  <div class="event-status ${event.blocked ? 'blocked' : 'detected'}">
                    ${event.blocked ? '🛡️ BLOCKED' : '🔍 DETECTED'}
                  </div>
                </div>
                <div class="event-description">
                  <strong>${event.description}</strong>
                </div>
                <div class="event-details">
                  <div class="detail-item">
                    <span class="detail-label">Source:</span>
                    <span class="detail-value">${event.source}</span>
                  </div>
                  <div class="detail-item">
                    <span class="detail-label">Attack Vector:</span>
                    <span class="detail-value">${event.attackVector}</span>
                  </div>
                  <div class="detail-item">
                    <span class="detail-label">Category:</span>
                    <span class="detail-value">${event.category}</span>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="ids-analytics-panel">
          <div class="panel-header">
            <h3>Attack Analytics</h3>
          </div>
          <div class="analytics-content">
            <div class="severity-chart">
              <h4>Severity Distribution</h4>
              <div class="chart-bars">
                <div class="chart-bar critical" style="height: ${systemMetrics.severityBreakdown.critical * 20}px">
                  <span class="bar-label">Critical (${systemMetrics.severityBreakdown.critical})</span>
                </div>
                <div class="chart-bar high" style="height: ${systemMetrics.severityBreakdown.high * 20}px">
                  <span class="bar-label">High (${systemMetrics.severityBreakdown.high})</span>
                </div>
                <div class="chart-bar medium" style="height: ${systemMetrics.severityBreakdown.medium * 20}px">
                  <span class="bar-label">Medium (${systemMetrics.severityBreakdown.medium})</span>
                </div>
              </div>
            </div>

            <div class="attack-vectors">
              <h4>Top Attack Vectors</h4>
              <div class="vector-list">
                <div class="vector-item">
                  <span class="vector-name">Financial Malware</span>
                  <span class="vector-count">1</span>
                </div>
                <div class="vector-item">
                  <span class="vector-name">Living off the Land</span>
                  <span class="vector-count">1</span>
                </div>
                <div class="vector-item">
                  <span class="vector-name">Data Exfiltration</span>
                  <span class="vector-count">1</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderAttackMonitoring(): string {
  const monitoringMetrics = {
    activeAttacks: realtimeAttacks.length,
    blockedAttacks: attackStats.blockedAttacks,
    totalAttacks: attackStats.totalAttacks,
    blockRate: Math.round((attackStats.blockedAttacks / attackStats.totalAttacks) * 100),
    avgResponseTime: '2.3 seconds',
    criticalAlerts: realtimeAttacks.filter(a => a.severity === 'critical').length,
    highAlerts: realtimeAttacks.filter(a => a.severity === 'high').length,
    activeCountries: Object.keys(attackStats.attacksByCountry).length
  }

  const attackVectors = [
    { vector: 'Web Application Attacks', count: 234, trend: 'increasing', blocked: 228, effectiveness: 97 },
    { vector: 'Network Intrusion', count: 189, trend: 'stable', blocked: 185, effectiveness: 98 },
    { vector: 'Email Phishing', count: 156, trend: 'decreasing', blocked: 152, effectiveness: 97 },
    { vector: 'DNS Poisoning', count: 89, trend: 'increasing', blocked: 87, effectiveness: 98 },
    { vector: 'Brute Force', count: 267, trend: 'stable', blocked: 265, effectiveness: 99 },
    { vector: 'DDoS Attempts', count: 78, trend: 'decreasing', blocked: 76, effectiveness: 97 }
  ]

  const geographicThreats = Object.entries(attackStats.attacksByCountry)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 8)
    .map(([country, count]) => ({
      country,
      count,
      riskLevel: count > 300 ? 'critical' : count > 200 ? 'high' : count > 100 ? 'medium' : 'low',
      trend: Math.random() > 0.5 ? 'increasing' : 'decreasing'
    }))

  const attackTimeline = [
    { time: '00:00', count: 12 },
    { time: '04:00', count: 8 },
    { time: '08:00', count: 24 },
    { time: '12:00', count: 35 },
    { time: '16:00', count: 42 },
    { time: '20:00', count: 28 }
  ]

  const topTargets = [
    { target: 'Web Server (192.168.1.100)', attacks: 89, blocked: 87, ports: '80,443,8080' },
    { target: 'Database Server (192.168.1.200)', attacks: 67, blocked: 67, ports: '1433,3306,5432' },
    { target: 'Mail Server (192.168.1.150)', attacks: 45, blocked: 43, ports: '25,587,993' },
    { target: 'DNS Server (192.168.1.10)', attacks: 34, blocked: 34, ports: '53' },
    { target: 'File Server (192.168.1.250)', attacks: 23, blocked: 23, ports: '445,21,22' }
  ]

  return `
    <div class="attack-monitoring-interface">
      <div class="monitoring-header">
        <div class="monitoring-title">
          <h1>👁️ Advanced Attack Monitoring</h1>
          <div class="monitoring-status">
            <span class="status-indicator ${attackMonitoringActive ? 'monitoring' : 'paused'}">
              ${attackMonitoringActive ? '🟢 LIVE MONITORING' : '🔴 MONITORING PAUSED'}
            </span>
            <span class="attacks-today">${monitoringMetrics.totalAttacks} Attacks Today</span>
          </div>
        </div>
        
        <div class="monitoring-controls">
          <button class="action-btn primary" id="start-deep-scan">
            <span class="btn-icon">🔬</span>
            Deep Scan
          </button>
          <button class="action-btn" id="export-attack-data">
            <span class="btn-icon">📊</span>
            Export Data
          </button>
          <button class="action-btn" id="configure-monitoring">
            <span class="btn-icon">⚙️</span>
            Configure
          </button>
          <button class="action-btn ${attackMonitoringActive ? 'danger' : 'success'}" id="toggle-monitoring">
            <span class="btn-icon">${attackMonitoringActive ? '⏸️' : '▶️'}</span>
            ${attackMonitoringActive ? 'Pause' : 'Resume'}
          </button>
        </div>
      </div>

      <div class="monitoring-metrics-grid">
        <div class="metric-card critical">
          <div class="metric-icon">🚨</div>
          <div class="metric-content">
            <div class="metric-value">${monitoringMetrics.criticalAlerts}</div>
            <div class="metric-label">Critical Alerts</div>
            <div class="metric-trend">Immediate attention required</div>
          </div>
        </div>

        <div class="metric-card warning">
          <div class="metric-icon">⚠️</div>
          <div class="metric-content">
            <div class="metric-value">${monitoringMetrics.highAlerts}</div>
            <div class="metric-label">High Priority Alerts</div>
            <div class="metric-trend">Active investigation</div>
          </div>
        </div>

        <div class="metric-card success">
          <div class="metric-icon">🛡️</div>
          <div class="metric-content">
            <div class="metric-value">${monitoringMetrics.blockRate}%</div>
            <div class="metric-label">Block Rate</div>
            <div class="metric-trend">Excellent performance</div>
          </div>
        </div>

        <div class="metric-card info">
          <div class="metric-icon">⚡</div>
          <div class="metric-content">
            <div class="metric-value">${monitoringMetrics.avgResponseTime}</div>
            <div class="metric-label">Avg Response Time</div>
            <div class="metric-trend">Real-time blocking</div>
          </div>
        </div>
      </div>

      <div class="monitoring-tabs">
        <div class="tab active" data-tab="realtime">Real-Time Attacks</div>
        <div class="tab" data-tab="vectors">Attack Vectors</div>
        <div class="tab" data-tab="geographic">Geographic View</div>
        <div class="tab" data-tab="targets">Target Analysis</div>
        <div class="tab" data-tab="intelligence">Threat Intelligence</div>
      </div>

      <div class="tab-content active" id="realtime-tab">
        <div class="realtime-feed">
          <div class="feed-header">
            <div class="feed-title">
              <h3>🔴 Live Attack Feed</h3>
              <span class="feed-status ${attackMonitoringActive ? 'live' : 'paused'}">
                ${attackMonitoringActive ? 'LIVE' : 'PAUSED'}
              </span>
            </div>
            <div class="feed-controls">
              <select class="attack-filter">
                <option value="all">All Attacks</option>
                <option value="critical">Critical Only</option>
                <option value="high">High Severity</option>
                <option value="blocked">Blocked</option>
                <option value="allowed">Investigating</option>
              </select>
              <button class="feed-refresh">🔄</button>
            </div>
          </div>
          
          <div class="attack-stream">
            ${realtimeAttacks.slice(-15).reverse().map(attack => `
              <div class="attack-item ${attack.severity} ${attack.blocked ? 'blocked' : 'investigating'}">
                <div class="attack-timestamp">${formatTime(attack.timestamp)}</div>
                <div class="attack-indicator">
                  <div class="severity-dot ${attack.severity}"></div>
                  <div class="attack-type">${attack.attackType.replace('-', ' ').toUpperCase()}</div>
                </div>
                <div class="attack-details">
                  <div class="attack-source">
                    <span class="source-ip">${attack.sourceIP}</span>
                    <span class="source-location">${attack.sourceCity}, ${attack.sourceCountry}</span>
                  </div>
                  <div class="attack-target">
                    Target: ${attack.targetIP}:${attack.port} (${attack.protocol})
                  </div>
                </div>
                <div class="attack-status">
                  <div class="status-icon ${attack.blocked ? 'blocked' : 'investigating'}">
                    ${attack.blocked ? '🛡️' : '🔍'}
                  </div>
                  <div class="status-text">
                    ${attack.blocked ? 'BLOCKED' : 'INVESTIGATING'}
                  </div>
                </div>
                <div class="attack-actions">
                  <button class="action-btn-xs" data-attack="${attack.id}">Details</button>
                  <button class="action-btn-xs" data-attack="${attack.id}">Block</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="attack-timeline">
          <h3>📈 Attack Volume Timeline (24h)</h3>
          <div class="timeline-chart">
            <div class="timeline-bars">
              ${attackTimeline.map(point => `
                <div class="timeline-point">
                  <div class="timeline-bar" style="height: ${point.count * 3}px" title="${point.time}: ${point.count} attacks"></div>
                  <div class="timeline-label">${point.time}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="tab-content" id="vectors-tab">
        <div class="vectors-analysis">
          <h3>🎯 Attack Vector Analysis</h3>
          <div class="vectors-grid">
            ${attackVectors.map(vector => `
              <div class="vector-card">
                <div class="vector-header">
                  <div class="vector-name">${vector.vector}</div>
                  <div class="vector-trend ${vector.trend}">
                    ${vector.trend === 'increasing' ? '📈' : vector.trend === 'decreasing' ? '📉' : '➡️'}
                    ${vector.trend.toUpperCase()}
                  </div>
                </div>
                
                <div class="vector-metrics">
                  <div class="vector-stat">
                    <span class="stat-value">${vector.count}</span>
                    <span class="stat-label">Total Attempts</span>
                  </div>
                  <div class="vector-stat">
                    <span class="stat-value">${vector.blocked}</span>
                    <span class="stat-label">Blocked</span>
                  </div>
                  <div class="vector-stat">
                    <span class="stat-value">${vector.effectiveness}%</span>
                    <span class="stat-label">Effectiveness</span>
                  </div>
                </div>
                
                <div class="vector-chart">
                  <div class="effectiveness-bar">
                    <div class="effectiveness-fill" style="width: ${vector.effectiveness}%"></div>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="tab-content" id="geographic-tab">
        <div class="geographic-analysis">
          <h3>🌍 Geographic Threat Distribution</h3>
          <div class="threat-map-container">
            <div class="threat-summary">
              <div class="summary-stat">
                <span class="stat-value">${monitoringMetrics.activeCountries}</span>
                <span class="stat-label">Active Source Countries</span>
              </div>
              <div class="summary-stat">
                <span class="stat-value">${geographicThreats.reduce((sum, t) => sum + t.count, 0)}</span>
                <span class="stat-label">Total Geo-Located Attacks</span>
              </div>
            </div>
            
            <div class="geographic-threats-list">
              ${geographicThreats.map(threat => `
                <div class="geographic-threat ${threat.riskLevel}">
                  <div class="threat-country">
                    <div class="country-name">${threat.country}</div>
                    <div class="risk-level ${threat.riskLevel}">${threat.riskLevel.toUpperCase()} RISK</div>
                  </div>
                  <div class="threat-stats">
                    <div class="attack-count">${threat.count} attacks</div>
                    <div class="threat-percentage">${Math.round((threat.count / attackStats.totalAttacks) * 100)}% of total</div>
                  </div>
                  <div class="threat-trend ${threat.trend}">
                    ${threat.trend === 'increasing' ? '📈' : '📉'} ${threat.trend}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="tab-content" id="targets-tab">
        <div class="targets-analysis">
          <h3>🎯 High-Value Target Analysis</h3>
          <div class="targets-table">
            <div class="table-header">
              <div class="col">Target System</div>
              <div class="col">Total Attacks</div>
              <div class="col">Blocked</div>
              <div class="col">Success Rate</div>
              <div class="col">Targeted Ports</div>
              <div class="col">Risk Level</div>
              <div class="col">Actions</div>
            </div>
            
            ${topTargets.map(target => {
              const successRate = Math.round((target.blocked / target.attacks) * 100)
              const riskLevel = successRate < 95 ? 'high' : successRate < 98 ? 'medium' : 'low'
              
              return `
                <div class="target-row ${riskLevel}">
                  <div class="col target-info">
                    <div class="target-name">${target.target}</div>
                  </div>
                  <div class="col">
                    <span class="attack-count">${target.attacks}</span>
                  </div>
                  <div class="col">
                    <span class="blocked-count">${target.blocked}</span>
                  </div>
                  <div class="col">
                    <div class="success-rate ${riskLevel}">
                      ${successRate}%
                    </div>
                  </div>
                  <div class="col">
                    <code class="port-list">${target.ports}</code>
                  </div>
                  <div class="col">
                    <div class="risk-badge ${riskLevel}">
                      ${riskLevel === 'high' ? '🔴' : riskLevel === 'medium' ? '🟡' : '🟢'} 
                      ${riskLevel.toUpperCase()}
                    </div>
                  </div>
                  <div class="col">
                    <button class="action-btn-sm" data-target="${target.target}">Harden</button>
                    <button class="action-btn-sm" data-target="${target.target}">Monitor</button>
                  </div>
                </div>
              `
            }).join('')}
          </div>
        </div>
      </div>

      <div class="tab-content" id="intelligence-tab">
        <div class="intelligence-feeds">
          <h3>🧠 Threat Intelligence Integration</h3>
          <div class="intelligence-sources">
            <div class="intel-source">
              <div class="source-header">
                <div class="source-name">MITRE ATT&CK</div>
                <div class="source-status connected">🟢 Connected</div>
              </div>
              <div class="source-stats">
                <div class="stat-item">
                  <span class="stat-value">247</span>
                  <span class="stat-label">TTPs Mapped</span>
                </div>
                <div class="stat-item">
                  <span class="stat-value">12</span>
                  <span class="stat-label">Active Campaigns</span>
                </div>
              </div>
            </div>
            
            <div class="intel-source">
              <div class="source-header">
                <div class="source-name">Commercial Threat Feed</div>
                <div class="source-status connected">🟢 Connected</div>
              </div>
              <div class="source-stats">
                <div class="stat-item">
                  <span class="stat-value">1.2M</span>
                  <span class="stat-label">IOCs Updated</span>
                </div>
                <div class="stat-item">
                  <span class="stat-value">6h</span>
                  <span class="stat-label">Last Update</span>
                </div>
              </div>
            </div>
            
            <div class="intel-source">
              <div class="source-header">
                <div class="source-name">Internal Analytics</div>
                <div class="source-status processing">🟡 Processing</div>
              </div>
              <div class="source-stats">
                <div class="stat-item">
                  <span class="stat-value">89</span>
                  <span class="stat-label">Custom Rules</span>
                </div>
                <div class="stat-item">
                  <span class="stat-value">94%</span>
                  <span class="stat-label">Accuracy</span>
                </div>
              </div>
            </div>
          </div>

          <div class="intelligence-alerts">
            <h4>🚨 Intelligence-Driven Alerts</h4>
            <div class="intel-alerts-list">
              <div class="intel-alert critical">
                <div class="alert-indicator">🔴</div>
                <div class="alert-content">
                  <div class="alert-title">APT29 Infrastructure Detected</div>
                  <div class="alert-description">Known APT29 C2 server observed in network traffic</div>
                  <div class="alert-source">Source: Commercial Intel Feed</div>
                </div>
                <div class="alert-actions">
                  <button class="action-btn-sm danger">Block</button>
                  <button class="action-btn-sm">Investigate</button>
                </div>
              </div>
              
              <div class="intel-alert high">
                <div class="alert-indicator">🟠</div>
                <div class="alert-content">
                  <div class="alert-title">Suspicious Domain Registration</div>
                  <div class="alert-description">Recently registered domain matching phishing patterns</div>
                  <div class="alert-source">Source: Domain Intelligence</div>
                </div>
                <div class="alert-actions">
                  <button class="action-btn-sm warning">Monitor</button>
                  <button class="action-btn-sm">Details</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="monitoring-summary">
        <div class="summary-cards">
          <div class="summary-card">
            <div class="summary-title">System Health</div>
            <div class="summary-value good">Excellent</div>
            <div class="summary-detail">All monitoring systems operational</div>
          </div>
          
          <div class="summary-card">
            <div class="summary-title">Detection Confidence</div>
            <div class="summary-value high">97.8%</div>
            <div class="summary-detail">ML models performing optimally</div>
          </div>
          
          <div class="summary-card">
            <div class="summary-title">False Positive Rate</div>
            <div class="summary-value low">0.3%</div>
            <div class="summary-detail">Excellent signal-to-noise ratio</div>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderThreatHunting(): string {
  const huntingCampaigns = [
    { id: 'HUNT-001', name: 'APT29 Lateral Movement', status: 'active', priority: 'high', created: '2 days ago', progress: 75, findings: 12, analyst: 'Sarah Chen' },
    { id: 'HUNT-002', name: 'Ransomware Indicators Search', status: 'completed', priority: 'critical', created: '1 week ago', progress: 100, findings: 23, analyst: 'Mike Johnson' },
    { id: 'HUNT-003', name: 'Suspicious PowerShell Activity', status: 'in-progress', priority: 'medium', created: '3 days ago', progress: 45, findings: 8, analyst: 'Lisa Park' },
    { id: 'HUNT-004', name: 'Data Exfiltration Patterns', status: 'pending', priority: 'high', created: '1 day ago', progress: 0, findings: 0, analyst: 'Tom Wilson' }
  ]

  const iocs = [
    { type: 'IP', value: '192.168.100.45', confidence: 'high', source: 'Internal Analysis', lastSeen: '2 hours ago', campaigns: 3 },
    { type: 'Hash', value: 'a1b2c3d4e5f6...', confidence: 'medium', source: 'VirusTotal', lastSeen: '6 hours ago', campaigns: 1 },
    { type: 'Domain', value: 'malicious-site.com', confidence: 'high', source: 'Threat Intel Feed', lastSeen: '1 day ago', campaigns: 2 },
    { type: 'File Path', value: 'C:\\temp\\backdoor.exe', confidence: 'critical', source: 'EDR Detection', lastSeen: '30 min ago', campaigns: 1 }
  ]

  const huntingQueries = [
    { id: 'Q-001', name: 'Process Injection Detection', type: 'KQL', lastRun: '1 hour ago', results: 15, saved: true },
    { id: 'Q-002', name: 'Lateral Movement via WMI', type: 'Splunk', lastRun: '3 hours ago', results: 7, saved: true },
    { id: 'Q-003', name: 'Suspicious Network Connections', type: 'SQL', lastRun: '6 hours ago', results: 23, saved: false },
    { id: 'Q-004', name: 'Privilege Escalation Attempts', type: 'KQL', lastRun: '12 hours ago', results: 4, saved: true }
  ]

  return `
    <div class="threat-hunting-interface">
      <div class="hunting-header">
        <div class="hunting-title">
          <h1>Advanced Threat Hunting</h1>
          <div class="hunting-status">
            <span class="status-indicator hunting-active">🔍 HUNTING ACTIVE</span>
            <span class="active-campaigns">${huntingCampaigns.filter(c => c.status === 'active').length} Active Campaigns</span>
          </div>
        </div>
        
        <div class="hunting-controls">
          <button class="action-btn primary">
            <span class="btn-icon">🚀</span>
            New Hunt
          </button>
          <button class="action-btn">
            <span class="btn-icon">📝</span>
            Query Builder
          </button>
          <button class="action-btn">
            <span class="btn-icon">📊</span>
            Hunt Report
          </button>
        </div>
      </div>
      
      <div class="hunting-metrics">
        <div class="metric-card">
          <div class="metric-icon">🎯</div>
          <div class="metric-value">${huntingCampaigns.length}</div>
          <div class="metric-label">Active Hunts</div>
          <div class="metric-trend">2 new this week</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">🔍</div>
          <div class="metric-value">${huntingCampaigns.reduce((sum, c) => sum + c.findings, 0)}</div>
          <div class="metric-label">Total Findings</div>
          <div class="metric-trend">+15 today</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">🚨</div>
          <div class="metric-value">${iocs.length}</div>
          <div class="metric-label">IOCs Tracked</div>
          <div class="metric-trend">High confidence</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">📈</div>
          <div class="metric-value">89%</div>
          <div class="metric-label">Hunt Success Rate</div>
          <div class="metric-trend positive">Above target</div>
        </div>
      </div>
      
      <div class="hunting-tabs">
        <div class="tab active" data-tab="campaigns">Hunting Campaigns</div>
        <div class="tab" data-tab="queries">Query Builder</div>
        <div class="tab" data-tab="iocs">IOC Management</div>
        <div class="tab" data-tab="intelligence">Threat Intelligence</div>
      </div>
      
      <div class="tab-content active" id="campaigns-tab">
        <div class="campaigns-header">
          <div class="campaigns-filters">
            <select class="status-filter">
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
            </select>
            <select class="priority-filter">
              <option value="all">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <input type="text" placeholder="Search campaigns..." class="campaign-search">
          </div>
        </div>
        
        <div class="campaigns-grid">
          ${huntingCampaigns.map(campaign => `
            <div class="campaign-card ${campaign.priority}">
              <div class="campaign-header">
                <div class="campaign-id">${campaign.id}</div>
                <div class="campaign-status ${campaign.status}">
                  ${campaign.status === 'active' ? '🟢 Active' : 
                    campaign.status === 'completed' ? '✅ Completed' :
                    campaign.status === 'in-progress' ? '🟡 In Progress' :
                    '⏸️ Pending'}
                </div>
              </div>
              
              <div class="campaign-info">
                <h3 class="campaign-name">${campaign.name}</h3>
                <div class="campaign-priority priority-${campaign.priority}">
                  ${campaign.priority.toUpperCase()} PRIORITY
                </div>
              </div>
              
              <div class="campaign-progress">
                <div class="progress-header">
                  <span>Progress</span>
                  <span>${campaign.progress}%</span>
                </div>
                <div class="progress-bar">
                  <div class="progress-fill" style="width: ${campaign.progress}%"></div>
                </div>
              </div>
              
              <div class="campaign-stats">
                <div class="stat-item">
                  <span class="stat-value">${campaign.findings}</span>
                  <span class="stat-label">Findings</span>
                </div>
                <div class="stat-item">
                  <span class="stat-value">${campaign.created}</span>
                  <span class="stat-label">Created</span>
                </div>
                <div class="stat-item">
                  <span class="stat-analyst">${campaign.analyst}</span>
                  <span class="stat-label">Lead Analyst</span>
                </div>
              </div>
              
              <div class="campaign-actions">
                <button class="action-btn-sm primary" data-campaign="${campaign.id}">
                  ${campaign.status === 'active' || campaign.status === 'in-progress' ? 'View Details' : 'Review Results'}
                </button>
                <button class="action-btn-sm" data-campaign="${campaign.id}">Clone</button>
                ${campaign.status === 'pending' ? 
                  `<button class="action-btn-sm success" data-campaign="${campaign.id}">Start Hunt</button>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <div class="tab-content" id="queries-tab">
        <div class="query-builder-header">
          <h3>Threat Hunting Query Builder</h3>
          <div class="query-controls">
            <select class="query-template">
              <option value="">Select Template</option>
              <option value="lateral-movement">Lateral Movement</option>
              <option value="privilege-escalation">Privilege Escalation</option>
              <option value="data-exfiltration">Data Exfiltration</option>
              <option value="persistence">Persistence Mechanisms</option>
            </select>
            <button class="action-btn primary">Run Query</button>
          </div>
        </div>
        
        <div class="query-workspace">
          <div class="query-editor">
            <div class="editor-header">
              <span>Query Editor (KQL)</span>
              <div class="editor-controls">
                <button class="editor-btn">Format</button>
                <button class="editor-btn">Validate</button>
                <button class="editor-btn">Save</button>
              </div>
            </div>
            <div class="code-editor">
              <textarea class="query-textarea" placeholder="Enter your KQL query here...
Example:
DeviceProcessEvents
| where Timestamp > ago(24h)
| where ProcessCommandLine contains 'powershell'
| where ProcessCommandLine has_any('invoke-expression', 'downloadstring', 'system.net')
| project Timestamp, DeviceName, ProcessCommandLine, InitiatingProcessFileName
| order by Timestamp desc">
              </textarea>
            </div>
          </div>
          
          <div class="query-results">
            <div class="results-header">
              <span>Query Results</span>
              <div class="results-actions">
                <button class="results-btn">Export</button>
                <button class="results-btn">Create IOC</button>
              </div>
            </div>
            <div class="results-table">
              <div class="table-header">
                <div class="col">Timestamp</div>
                <div class="col">Device</div>
                <div class="col">Process</div>
                <div class="col">Command Line</div>
                <div class="col">Risk Score</div>
              </div>
              
              <div class="table-row high-risk">
                <div class="col">2024-12-01 14:23:15</div>
                <div class="col">WS-001</div>
                <div class="col">powershell.exe</div>
                <div class="col">powershell -enc SGVsbG8gV29ybGQ=</div>
                <div class="col">
                  <div class="risk-score high">85</div>
                </div>
              </div>
              
              <div class="table-row medium-risk">
                <div class="col">2024-12-01 14:18:42</div>
                <div class="col">WS-002</div>
                <div class="col">cmd.exe</div>
                <div class="col">cmd /c whoami /all</div>
                <div class="col">
                  <div class="risk-score medium">65</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div class="saved-queries">
          <h3>Saved Queries</h3>
          <div class="queries-list">
            ${huntingQueries.map(query => `
              <div class="query-item">
                <div class="query-info">
                  <div class="query-name">${query.name}</div>
                  <div class="query-type">${query.type}</div>
                </div>
                <div class="query-stats">
                  <span>Last run: ${query.lastRun}</span>
                  <span>${query.results} results</span>
                </div>
                <div class="query-actions">
                  <button class="action-btn-sm primary" data-query="${query.id}">Run</button>
                  <button class="action-btn-sm" data-query="${query.id}">Edit</button>
                  ${query.saved ? '<span class="saved-indicator">⭐</span>' : ''}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
      
      <div class="tab-content" id="iocs-tab">
        <div class="ioc-header">
          <div class="ioc-title">
            <h3>Indicators of Compromise (IOCs)</h3>
            <span class="ioc-count">${iocs.length} indicators tracked</span>
          </div>
          <div class="ioc-controls">
            <button class="action-btn primary">
              <span class="btn-icon">➕</span>
              Add IOC
            </button>
            <button class="action-btn">
              <span class="btn-icon">📥</span>
              Import Feed
            </button>
            <button class="action-btn">
              <span class="btn-icon">🔍</span>
              Bulk Search
            </button>
          </div>
        </div>
        
        <div class="ioc-filters">
          <select class="type-filter">
            <option value="all">All Types</option>
            <option value="IP">IP Addresses</option>
            <option value="Hash">File Hashes</option>
            <option value="Domain">Domains</option>
            <option value="URL">URLs</option>
            <option value="File Path">File Paths</option>
          </select>
          <select class="confidence-filter">
            <option value="all">All Confidence Levels</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <input type="text" placeholder="Search IOCs..." class="ioc-search">
        </div>
        
        <div class="ioc-table">
          <div class="table-header">
            <div class="col">Type</div>
            <div class="col">Value</div>
            <div class="col">Confidence</div>
            <div class="col">Source</div>
            <div class="col">Last Seen</div>
            <div class="col">Campaigns</div>
            <div class="col">Actions</div>
          </div>
          
          ${iocs.map(ioc => `
            <div class="ioc-row ${ioc.confidence}">
              <div class="col">
                <div class="ioc-type ${ioc.type.toLowerCase()}">
                  ${ioc.type === 'IP' ? '🌐' : 
                    ioc.type === 'Hash' ? '🔢' : 
                    ioc.type === 'Domain' ? '🏢' :
                    ioc.type === 'File Path' ? '📁' : '🔗'}
                  ${ioc.type}
                </div>
              </div>
              <div class="col ioc-value">
                <span class="value-text">${ioc.value}</span>
                <button class="copy-btn" title="Copy to clipboard">📋</button>
              </div>
              <div class="col">
                <div class="confidence-badge ${ioc.confidence}">
                  ${ioc.confidence === 'critical' ? '🔴 Critical' :
                    ioc.confidence === 'high' ? '🟠 High' :
                    ioc.confidence === 'medium' ? '🟡 Medium' : '🟢 Low'}
                </div>
              </div>
              <div class="col source-info">${ioc.source}</div>
              <div class="col time-info">${ioc.lastSeen}</div>
              <div class="col campaigns-count">${ioc.campaigns} campaigns</div>
              <div class="col">
                <div class="ioc-actions">
                  <button class="action-btn-sm primary" data-ioc="${ioc.value}">Hunt</button>
                  <button class="action-btn-sm" data-ioc="${ioc.value}">Details</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <div class="tab-content" id="intelligence-tab">
        <div class="intelligence-header">
          <h3>Threat Intelligence Integration</h3>
          <div class="intel-sources">
            <div class="source-status">
              <span class="source-name">MITRE ATT&CK</span>
              <span class="status-indicator online">🟢</span>
            </div>
            <div class="source-status">
              <span class="source-name">VirusTotal</span>
              <span class="status-indicator online">🟢</span>
            </div>
            <div class="source-status">
              <span class="source-name">Threat Feeds</span>
              <span class="status-indicator online">🟢</span>
            </div>
          </div>
        </div>
        
        <div class="intelligence-grid">
          <div class="intel-card">
            <div class="intel-header">
              <h4>MITRE ATT&CK Mapping</h4>
              <button class="intel-btn">View Full Matrix</button>
            </div>
            <div class="technique-list">
              <div class="technique-item">
                <span class="technique-id">T1055</span>
                <span class="technique-name">Process Injection</span>
                <span class="detection-count">12 detections</span>
              </div>
              <div class="technique-item">
                <span class="technique-id">T1486</span>
                <span class="technique-name">Data Encrypted for Impact</span>
                <span class="detection-count">3 detections</span>
              </div>
              <div class="technique-item">
                <span class="technique-id">T1566</span>
                <span class="technique-name">Phishing</span>
                <span class="detection-count">8 detections</span>
              </div>
            </div>
          </div>
          
          <div class="intel-card">
            <div class="intel-header">
              <h4>Threat Actor Profiles</h4>
              <button class="intel-btn">View All</button>
            </div>
            <div class="actor-list">
              <div class="actor-item">
                <span class="actor-name">APT29</span>
                <span class="actor-activity">Active</span>
                <span class="last-activity">2 days ago</span>
              </div>
              <div class="actor-item">
                <span class="actor-name">Lazarus Group</span>
                <span class="actor-activity">Monitoring</span>
                <span class="last-activity">1 week ago</span>
              </div>
              <div class="actor-item">
                <span class="actor-name">FIN7</span>
                <span class="actor-activity">Low Activity</span>
                <span class="last-activity">2 weeks ago</span>
              </div>
            </div>
          </div>
          
          <div class="intel-card">
            <div class="intel-header">
              <h4>Campaign Intelligence</h4>
              <button class="intel-btn">Generate Report</button>
            </div>
            <div class="campaign-intel">
              <div class="intel-metric">
                <span class="metric-value">15</span>
                <span class="metric-label">Active Campaigns</span>
              </div>
              <div class="intel-metric">
                <span class="metric-value">67</span>
                <span class="metric-label">TTPs Identified</span>
              </div>
              <div class="intel-metric">
                <span class="metric-value">234</span>
                <span class="metric-label">IOCs Enriched</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderIncidentResponse(): string {
  const incidents = [
    { id: 'INC-001', title: 'Ransomware Attack - Finance Dept', severity: 'critical', status: 'active', assigned: 'Security Team Alpha', created: '2 hours ago', priority: 'P1' },
    { id: 'INC-002', title: 'Data Exfiltration Attempt', severity: 'high', status: 'investigating', assigned: 'Mike Johnson', created: '6 hours ago', priority: 'P2' },
    { id: 'INC-003', title: 'Phishing Campaign Detection', severity: 'medium', status: 'contained', assigned: 'Sarah Chen', created: '1 day ago', priority: 'P3' },
    { id: 'INC-004', title: 'Unauthorized Access Attempt', severity: 'low', status: 'resolved', assigned: 'Tom Wilson', created: '3 days ago', priority: 'P4' }
  ]

  const playbooks = [
    { name: 'Ransomware Response', version: 'v2.1', lastUpdated: '1 week ago', status: 'active' },
    { name: 'Data Breach Investigation', version: 'v1.8', lastUpdated: '2 weeks ago', status: 'active' },
    { name: 'Phishing Incident Handling', version: 'v3.0', lastUpdated: '3 days ago', status: 'active' },
    { name: 'Insider Threat Response', version: 'v1.5', lastUpdated: '1 month ago', status: 'draft' }
  ]

  return `
    <div class="incident-response-interface">
      <div class="ir-header">
        <div class="ir-title">
          <h1>Incident Response Center</h1>
          <div class="ir-status">
            <span class="status-indicator ${incidents.some(i => i.severity === 'critical') ? 'critical' : 'normal'}">
              🚨 ${incidents.filter(i => i.status === 'active').length} Active Incidents
            </span>
          </div>
        </div>
        
        <div class="ir-controls">
          <button class="action-btn primary">
            <span class="btn-icon">📋</span>
            New Incident
          </button>
          <button class="action-btn">
            <span class="btn-icon">📚</span>
            Playbooks
          </button>
          <button class="action-btn">
            <span class="btn-icon">📊</span>
            IR Report
          </button>
        </div>
      </div>
      
      <div class="ir-metrics">
        <div class="metric-card">
          <div class="metric-icon">🚨</div>
          <div class="metric-value">${incidents.filter(i => i.status === 'active').length}</div>
          <div class="metric-label">Active Incidents</div>
          <div class="metric-trend">2 critical</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">⏱️</div>
          <div class="metric-value">12m</div>
          <div class="metric-label">Avg Response Time</div>
          <div class="metric-trend positive">15% improvement</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">✅</div>
          <div class="metric-value">${incidents.filter(i => i.status === 'resolved').length}</div>
          <div class="metric-label">Resolved Today</div>
          <div class="metric-trend">95% within SLA</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">📋</div>
          <div class="metric-value">${playbooks.filter(p => p.status === 'active').length}</div>
          <div class="metric-label">Active Playbooks</div>
          <div class="metric-trend">Updated weekly</div>
        </div>
      </div>
      
      <div class="ir-tabs">
        <div class="tab active" data-tab="incidents">Active Incidents</div>
        <div class="tab" data-tab="playbooks">Response Playbooks</div>
        <div class="tab" data-tab="timeline">Incident Timeline</div>
        <div class="tab" data-tab="communications">Communications</div>
      </div>
      
      <div class="tab-content active" id="incidents-tab">
        <div class="incidents-table">
          <div class="table-header">
            <div class="col">Incident ID</div>
            <div class="col">Title</div>
            <div class="col">Severity</div>
            <div class="col">Status</div>
            <div class="col">Assigned To</div>
            <div class="col">Created</div>
            <div class="col">Actions</div>
          </div>
          
          ${incidents.map(incident => `
            <div class="table-row ${incident.severity}">
              <div class="col">
                <span class="incident-id">${incident.id}</span>
                <span class="priority-badge ${incident.priority.toLowerCase()}">${incident.priority}</span>
              </div>
              <div class="col">
                <div class="incident-title">${incident.title}</div>
              </div>
              <div class="col">
                <span class="severity-badge ${incident.severity}">${incident.severity.toUpperCase()}</span>
              </div>
              <div class="col">
                <span class="status-badge ${incident.status}">${incident.status.toUpperCase()}</span>
              </div>
              <div class="col">${incident.assigned}</div>
              <div class="col">${incident.created}</div>
              <div class="col">
                <button class="action-btn small">View</button>
                <button class="action-btn small">Update</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `
}

function renderManagedSIEM(): string {
  const siemAlerts = [
    { id: 'SIEM-001', rule: 'Multiple Failed Login Attempts', severity: 'high', count: 47, source: 'Domain Controller', timeWindow: '5 minutes', status: 'investigating' },
    { id: 'SIEM-002', rule: 'Suspicious PowerShell Execution', severity: 'critical', count: 12, source: 'Endpoint Sensors', timeWindow: '15 minutes', status: 'triaging' },
    { id: 'SIEM-003', rule: 'Unusual Network Traffic', severity: 'medium', count: 23, source: 'Network Sensors', timeWindow: '1 hour', status: 'false_positive' },
    { id: 'SIEM-004', rule: 'Privilege Escalation Detected', severity: 'high', count: 3, source: 'Security Logs', timeWindow: '30 minutes', status: 'confirmed' }
  ]

  const dataSources = [
    { name: 'Windows Event Logs', status: 'connected', events: '2.3M', latency: '< 30s' },
    { name: 'Linux Syslog', status: 'connected', events: '1.8M', latency: '< 15s' },
    { name: 'Network Flow Data', status: 'connected', events: '5.2M', latency: '< 60s' },
    { name: 'Cloud Audit Logs', status: 'warning', events: '890K', latency: '< 45s' },
    { name: 'Application Logs', status: 'connected', events: '1.2M', latency: '< 20s' }
  ]

  return `
    <div class="siem-interface">
      <div class="siem-header">
        <div class="siem-title">
          <h1>Managed SIEM Platform</h1>
          <div class="siem-status">
            <span class="status-indicator active">🔍 MONITORING ACTIVE</span>
            <span class="data-ingestion">${dataSources.reduce((sum, ds) => sum + parseFloat(ds.events), 0).toFixed(1)}M Events/Day</span>
          </div>
        </div>
        
        <div class="siem-controls">
          <button class="action-btn primary">
            <span class="btn-icon">🔍</span>
            Search Logs
          </button>
          <button class="action-btn">
            <span class="btn-icon">📋</span>
            Create Rule
          </button>
          <button class="action-btn">
            <span class="btn-icon">📊</span>
            Dashboard
          </button>
        </div>
      </div>
      
      <div class="siem-metrics">
        <div class="metric-card">
          <div class="metric-icon">🚨</div>
          <div class="metric-value">${siemAlerts.filter(a => a.status !== 'false_positive').length}</div>
          <div class="metric-label">Active Alerts</div>
          <div class="metric-trend">12 high priority</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">📊</div>
          <div class="metric-value">${dataSources.length}</div>
          <div class="metric-label">Data Sources</div>
          <div class="metric-trend">${dataSources.filter(ds => ds.status === 'connected').length} connected</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">⚡</div>
          <div class="metric-value">99.8%</div>
          <div class="metric-label">Uptime</div>
          <div class="metric-trend positive">SLA met</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">🎯</div>
          <div class="metric-value">94%</div>
          <div class="metric-label">Detection Accuracy</div>
          <div class="metric-trend positive">Above baseline</div>
        </div>
      </div>
      
      <div class="siem-tabs">
        <div class="tab active" data-tab="alerts">Security Alerts</div>
        <div class="tab" data-tab="search">Log Search</div>
        <div class="tab" data-tab="rules">Detection Rules</div>
        <div class="tab" data-tab="sources">Data Sources</div>
      </div>
      
      <div class="tab-content active" id="alerts-tab">
        <div class="alerts-filters">
          <select class="severity-filter">
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select class="status-filter">
            <option value="all">All Statuses</option>
            <option value="investigating">Investigating</option>
            <option value="triaging">Triaging</option>
            <option value="confirmed">Confirmed</option>
            <option value="false_positive">False Positive</option>
          </select>
        </div>
        
        <div class="alerts-table">
          <div class="table-header">
            <div class="col">Alert ID</div>
            <div class="col">Detection Rule</div>
            <div class="col">Severity</div>
            <div class="col">Event Count</div>
            <div class="col">Source</div>
            <div class="col">Time Window</div>
            <div class="col">Status</div>
            <div class="col">Actions</div>
          </div>
          
          ${siemAlerts.map(alert => `
            <div class="table-row ${alert.severity}">
              <div class="col">
                <span class="alert-id">${alert.id}</span>
              </div>
              <div class="col">
                <div class="rule-name">${alert.rule}</div>
              </div>
              <div class="col">
                <span class="severity-badge ${alert.severity}">${alert.severity.toUpperCase()}</span>
              </div>
              <div class="col">
                <span class="event-count">${alert.count}</span>
              </div>
              <div class="col">${alert.source}</div>
              <div class="col">${alert.timeWindow}</div>
              <div class="col">
                <span class="status-badge ${alert.status}">${alert.status.replace('_', ' ').toUpperCase()}</span>
              </div>
              <div class="col">
                <button class="action-btn small">Investigate</button>
                <button class="action-btn small">Dismiss</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <div class="data-sources-overview">
        <h3>Data Source Health</h3>
        <div class="sources-grid">
          ${dataSources.map(source => `
            <div class="source-card ${source.status}">
              <div class="source-header">
                <div class="source-name">${source.name}</div>
                <div class="source-status ${source.status}">
                  ${source.status === 'connected' ? '🟢' : source.status === 'warning' ? '🟡' : '🔴'}
                </div>
              </div>
              <div class="source-metrics">
                <div class="source-events">${source.events} events/day</div>
                <div class="source-latency">Latency: ${source.latency}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `
}

function renderCompliance(): string {
  const frameworks = [
    { name: 'SOC 2 Type II', status: 'compliant', score: 98, lastAudit: '3 months ago', controls: 147, findings: 2 },
    { name: 'ISO 27001', status: 'compliant', score: 96, lastAudit: '6 months ago', controls: 114, findings: 4 },
    { name: 'PCI DSS', status: 'partial', score: 78, lastAudit: '2 months ago', controls: 78, findings: 12 },
    { name: 'GDPR', status: 'compliant', score: 94, lastAudit: '1 month ago', controls: 89, findings: 3 },
    { name: 'HIPAA', status: 'non-compliant', score: 65, lastAudit: '1 week ago', controls: 164, findings: 23 }
  ]

  const recentFindings = [
    { id: 'COMP-001', framework: 'PCI DSS', control: '2.1 - Default Passwords', severity: 'high', status: 'remediation', dueDate: '2 days', owner: 'IT Security' },
    { id: 'COMP-002', framework: 'HIPAA', control: '164.312(b) - Audit Controls', severity: 'critical', status: 'open', dueDate: 'overdue', owner: 'Compliance Team' },
    { id: 'COMP-003', framework: 'SOC 2', control: 'CC6.1 - Logical Access', severity: 'medium', status: 'testing', dueDate: '1 week', owner: 'Access Management' },
    { id: 'COMP-004', framework: 'ISO 27001', control: 'A.9.2.6 - Remote Access', severity: 'low', status: 'closed', dueDate: 'completed', owner: 'Network Team' }
  ]

  return `
    <div class="compliance-interface">
      <div class="compliance-header">
        <div class="compliance-title">
          <h1>Compliance Management</h1>
          <div class="compliance-status">
            <span class="status-indicator ${frameworks.filter(f => f.status === 'compliant').length >= 3 ? 'good' : 'warning'}">
              📋 ${frameworks.filter(f => f.status === 'compliant').length}/${frameworks.length} Frameworks Compliant
            </span>
          </div>
        </div>
        
        <div class="compliance-controls">
          <button class="action-btn primary">
            <span class="btn-icon">📊</span>
            Assessment Report
          </button>
          <button class="action-btn">
            <span class="btn-icon">📝</span>
            New Audit
          </button>
          <button class="action-btn">
            <span class="btn-icon">🔄</span>
            Sync Controls
          </button>
        </div>
      </div>
      
      <div class="compliance-metrics">
        <div class="metric-card">
          <div class="metric-icon">✅</div>
          <div class="metric-value">${frameworks.filter(f => f.status === 'compliant').length}</div>
          <div class="metric-label">Compliant Frameworks</div>
          <div class="metric-trend">${Math.round(frameworks.filter(f => f.status === 'compliant').length / frameworks.length * 100)}% compliant</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">🚨</div>
          <div class="metric-value">${recentFindings.filter(f => f.status !== 'closed').length}</div>
          <div class="metric-label">Open Findings</div>
          <div class="metric-trend">${recentFindings.filter(f => f.severity === 'critical').length} critical</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">📈</div>
          <div class="metric-value">${Math.round(frameworks.reduce((sum, f) => sum + f.score, 0) / frameworks.length)}%</div>
          <div class="metric-label">Overall Score</div>
          <div class="metric-trend positive">+3% this month</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">⏰</div>
          <div class="metric-value">${recentFindings.filter(f => f.dueDate === 'overdue').length}</div>
          <div class="metric-label">Overdue Items</div>
          <div class="metric-trend">Needs attention</div>
        </div>
      </div>
      
      <div class="compliance-tabs">
        <div class="tab active" data-tab="frameworks">Framework Status</div>
        <div class="tab" data-tab="findings">Audit Findings</div>
        <div class="tab" data-tab="controls">Control Testing</div>
        <div class="tab" data-tab="reports">Compliance Reports</div>
      </div>
      
      <div class="tab-content active" id="frameworks-tab">
        <div class="frameworks-grid">
          ${frameworks.map(framework => `
            <div class="framework-card ${framework.status}">
              <div class="framework-header">
                <div class="framework-name">${framework.name}</div>
                <div class="framework-status-badge ${framework.status}">
                  ${framework.status === 'compliant' ? '✅' : framework.status === 'partial' ? '⚠️' : '❌'}
                  ${framework.status.replace('-', ' ').toUpperCase()}
                </div>
              </div>
              
              <div class="framework-score">
                <div class="score-circle ${framework.score >= 90 ? 'excellent' : framework.score >= 70 ? 'good' : 'needs-improvement'}">
                  <span class="score-value">${framework.score}%</span>
                </div>
              </div>
              
              <div class="framework-details">
                <div class="detail-item">
                  <span class="detail-label">Controls:</span>
                  <span class="detail-value">${framework.controls}</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">Findings:</span>
                  <span class="detail-value">${framework.findings}</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">Last Audit:</span>
                  <span class="detail-value">${framework.lastAudit}</span>
                </div>
              </div>
              
              <div class="framework-actions">
                <button class="action-btn small">View Details</button>
                <button class="action-btn small">Schedule Audit</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <div class="findings-section">
        <h3>Recent Audit Findings</h3>
        <div class="findings-table">
          <div class="table-header">
            <div class="col">Finding ID</div>
            <div class="col">Framework</div>
            <div class="col">Control</div>
            <div class="col">Severity</div>
            <div class="col">Status</div>
            <div class="col">Due Date</div>
            <div class="col">Owner</div>
            <div class="col">Actions</div>
          </div>
          
          ${recentFindings.map(finding => `
            <div class="table-row ${finding.severity}">
              <div class="col">
                <span class="finding-id">${finding.id}</span>
              </div>
              <div class="col">${finding.framework}</div>
              <div class="col">
                <div class="control-name">${finding.control}</div>
              </div>
              <div class="col">
                <span class="severity-badge ${finding.severity}">${finding.severity.toUpperCase()}</span>
              </div>
              <div class="col">
                <span class="status-badge ${finding.status}">${finding.status.replace('_', ' ').toUpperCase()}</span>
              </div>
              <div class="col">
                <span class="due-date ${finding.dueDate === 'overdue' ? 'overdue' : ''}">${finding.dueDate}</span>
              </div>
              <div class="col">${finding.owner}</div>
              <div class="col">
                <button class="action-btn small">Update</button>
                <button class="action-btn small">Evidence</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `
}

function renderSecurityTraining(): string {
  const trainingPrograms = [
    { id: 'TRAIN-001', title: 'Phishing Awareness Training', type: 'mandatory', duration: '30 min', completion: 87, enrolled: 234, passed: 204, category: 'Awareness' },
    { id: 'TRAIN-002', title: 'Incident Response Procedures', type: 'role-based', duration: '2 hours', completion: 92, enrolled: 45, passed: 41, category: 'Technical' },
    { id: 'TRAIN-003', title: 'Data Classification & Handling', type: 'mandatory', duration: '45 min', completion: 73, enrolled: 234, passed: 171, category: 'Compliance' },
    { id: 'TRAIN-004', title: 'Secure Coding Practices', type: 'role-based', duration: '4 hours', completion: 68, enrolled: 28, passed: 19, category: 'Development' }
  ]

  const campaigns = [
    { id: 'CAMP-001', name: 'Q4 Security Awareness Campaign', status: 'active', startDate: '2024-10-01', endDate: '2024-12-31', progress: 65, participants: 234 },
    { id: 'CAMP-002', name: 'Phishing Simulation Exercise', status: 'completed', startDate: '2024-11-01', endDate: '2024-11-30', progress: 100, participants: 189 },
    { id: 'CAMP-003', name: 'New Hire Security Orientation', status: 'active', startDate: '2024-01-01', endDate: '2024-12-31', progress: 78, participants: 45 }
  ]

  const metrics = {
    overallCompletion: Math.round(trainingPrograms.reduce((sum, p) => sum + p.completion, 0) / trainingPrograms.length),
    totalEnrollments: trainingPrograms.reduce((sum, p) => sum + p.enrolled, 0),
    averageScore: 87,
    complianceRate: 91
  }

  return `
    <div class="training-interface">
      <div class="training-header">
        <div class="training-title">
          <h1>Security Training & Awareness</h1>
          <div class="training-status">
            <span class="status-indicator ${metrics.overallCompletion >= 80 ? 'good' : 'warning'}">
              🎓 ${metrics.overallCompletion}% Average Completion Rate
            </span>
          </div>
        </div>
        
        <div class="training-controls">
          <button class="action-btn primary">
            <span class="btn-icon">📚</span>
            Create Course
          </button>
          <button class="action-btn">
            <span class="btn-icon">🎯</span>
            Launch Campaign
          </button>
          <button class="action-btn">
            <span class="btn-icon">📊</span>
            Training Report
          </button>
        </div>
      </div>
      
      <div class="training-metrics">
        <div class="metric-card">
          <div class="metric-icon">📈</div>
          <div class="metric-value">${metrics.overallCompletion}%</div>
          <div class="metric-label">Overall Completion</div>
          <div class="metric-trend positive">+5% this quarter</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">👥</div>
          <div class="metric-value">${metrics.totalEnrollments}</div>
          <div class="metric-label">Total Enrollments</div>
          <div class="metric-trend">Across ${trainingPrograms.length} programs</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">🏆</div>
          <div class="metric-value">${metrics.averageScore}%</div>
          <div class="metric-label">Average Score</div>
          <div class="metric-trend positive">Above target</div>
        </div>
        <div class="metric-card">
          <div class="metric-icon">✅</div>
          <div class="metric-value">${metrics.complianceRate}%</div>
          <div class="metric-label">Compliance Rate</div>
          <div class="metric-trend">Meeting requirements</div>
        </div>
      </div>
      
      <div class="training-tabs">
        <div class="tab active" data-tab="programs">Training Programs</div>
        <div class="tab" data-tab="campaigns">Awareness Campaigns</div>
        <div class="tab" data-tab="analytics">Learning Analytics</div>
        <div class="tab" data-tab="certificates">Certifications</div>
      </div>
      
      <div class="tab-content active" id="programs-tab">
        <div class="programs-grid">
          ${trainingPrograms.map(program => `
            <div class="program-card ${program.type}">
              <div class="program-header">
                <div class="program-title">${program.title}</div>
                <div class="program-type ${program.type}">
                  ${program.type === 'mandatory' ? '🔒 MANDATORY' : '🎯 ROLE-BASED'}
                </div>
              </div>
              
              <div class="program-category">${program.category}</div>
              
              <div class="program-stats">
                <div class="stat-item">
                  <span class="stat-label">Duration:</span>
                  <span class="stat-value">${program.duration}</span>
                </div>
                <div class="stat-item">
                  <span class="stat-label">Enrolled:</span>
                  <span class="stat-value">${program.enrolled}</span>
                </div>
                <div class="stat-item">
                  <span class="stat-label">Passed:</span>
                  <span class="stat-value">${program.passed}</span>
                </div>
              </div>
              
              <div class="completion-progress">
                <div class="progress-bar">
                  <div class="progress-fill" style="width: ${program.completion}%"></div>
                </div>
                <div class="progress-label">${program.completion}% Complete</div>
              </div>
              
              <div class="program-actions">
                <button class="action-btn small">View Details</button>
                <button class="action-btn small">Manage</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <div class="campaigns-section">
        <h3>Active Training Campaigns</h3>
        <div class="campaigns-table">
          <div class="table-header">
            <div class="col">Campaign ID</div>
            <div class="col">Campaign Name</div>
            <div class="col">Status</div>
            <div class="col">Duration</div>
            <div class="col">Progress</div>
            <div class="col">Participants</div>
            <div class="col">Actions</div>
          </div>
          
          ${campaigns.map(campaign => `
            <div class="table-row ${campaign.status}">
              <div class="col">
                <span class="campaign-id">${campaign.id}</span>
              </div>
              <div class="col">
                <div class="campaign-name">${campaign.name}</div>
              </div>
              <div class="col">
                <span class="status-badge ${campaign.status}">${campaign.status.toUpperCase()}</span>
              </div>
              <div class="col">
                <div class="campaign-duration">
                  <div>${campaign.startDate}</div>
                  <div>${campaign.endDate}</div>
                </div>
              </div>
              <div class="col">
                <div class="campaign-progress">
                  <div class="progress-bar mini">
                    <div class="progress-fill" style="width: ${campaign.progress}%"></div>
                  </div>
                  <span>${campaign.progress}%</span>
                </div>
              </div>
              <div class="col">${campaign.participants}</div>
              <div class="col">
                <button class="action-btn small">View</button>
                <button class="action-btn small">Edit</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <div class="training-insights">
        <h3>Training Insights</h3>
        <div class="insights-grid">
          <div class="insight-card">
            <div class="insight-title">Top Performing Program</div>
            <div class="insight-value">Incident Response Procedures</div>
            <div class="insight-detail">92% completion rate</div>
          </div>
          <div class="insight-card">
            <div class="insight-title">Needs Improvement</div>
            <div class="insight-value">Secure Coding Practices</div>
            <div class="insight-detail">68% completion rate</div>
          </div>
          <div class="insight-card">
            <div class="insight-title">Upcoming Deadlines</div>
            <div class="insight-value">3 Programs</div>
            <div class="insight-detail">Due within 30 days</div>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderRansomwareProtection(): string {
  // Use security data from main process
  const detectionStatus = {
    engines: securityData.engines,
    protection: securityData.protectionStatus
  }

  const activeThreats = securityData.activeThreats

  const protectedAssets = [
    { type: 'Critical Databases', count: 47, status: 'protected', lastBackup: '2 hours ago', integrity: 100 },
    { type: 'Document Repositories', count: 234, status: 'protected', lastBackup: '1 hour ago', integrity: 100 },
    { type: 'Application Data', count: 156, status: 'protected', lastBackup: '30 min ago', integrity: 100 },
    { type: 'System Configurations', count: 89, status: 'protected', lastBackup: '15 min ago', integrity: 100 },
    { type: 'User Files', count: 1847, status: 'protected', lastBackup: '5 min ago', integrity: 100 }
  ]

  const detectionTechniques = [
    { 
      name: 'File System Monitoring',
      description: 'Real-time detection of suspicious file operations',
      accuracy: 99.8,
      active: true,
      detections: 234
    },
    { 
      name: 'Process Behavior Analysis',
      description: 'ML-powered analysis of process execution patterns',
      accuracy: 99.9,
      active: true,
      detections: 189
    },
    { 
      name: 'Network Traffic Inspection',
      description: 'Deep packet inspection for C2 communications',
      accuracy: 98.7,
      active: true,
      detections: 67
    },
    { 
      name: 'Crypto-Mining Detection',
      description: 'Detection of unauthorized cryptocurrency mining',
      accuracy: 99.2,
      active: true,
      detections: 45
    },
    { 
      name: 'Shadow Copy Protection',
      description: 'Prevention of backup deletion attempts',
      accuracy: 100,
      active: true,
      detections: 23
    },
    { 
      name: 'Registry Monitoring',
      description: 'Real-time protection of critical registry keys',
      accuracy: 99.5,
      active: true,
      detections: 156
    }
  ]

  const ransomwareFamilies = [
    { name: 'WannaCry/WannaCrypt', detections: 45, blocked: 45, trend: 'stable' },
    { name: 'Ryuk', detections: 23, blocked: 22, trend: 'increasing' },
    { name: 'LockBit', detections: 34, blocked: 34, trend: 'decreasing' },
    { name: 'BlackCat/ALPHV', detections: 12, blocked: 12, trend: 'stable' },
    { name: 'Conti', detections: 18, blocked: 18, trend: 'decreasing' },
    { name: 'REvil/Sodinokibi', detections: 8, blocked: 8, trend: 'stable' }
  ]

  const totalThreats = Object.values(detectionStatus.engines).reduce((sum, engine: any) => sum + engine.threats, 0)
  const avgAccuracy = Object.values(detectionStatus.engines).reduce((sum: number, engine: any) => sum + engine.accuracy, 0) / Object.keys(detectionStatus.engines).length

  return `
    <div class="ransomware-protection-interface">
      <div class="ransomware-header">
        <div class="ransomware-title">
          <h1>🚫 Advanced Ransomware Protection</h1>
          <div class="protection-status">
            <span class="status-indicator protected">
              🛡️ MAXIMUM PROTECTION ACTIVE
            </span>
            <span class="threat-count">${totalThreats} Threats Detected Today</span>
          </div>
        </div>
        
        <div class="ransomware-controls">
          <button class="action-btn primary">
            <span class="btn-icon">🔬</span>
            Deep Scan
          </button>
          <button class="action-btn">
            <span class="btn-icon">⚙️</span>
            Configure Engines
          </button>
          <button class="action-btn">
            <span class="btn-icon">📊</span>
            Threat Report
          </button>
          <button class="action-btn emergency">
            <span class="btn-icon">🚨</span>
            Emergency Response
          </button>
        </div>
      </div>
      
      <div class="protection-overview">
        <div class="protection-grid">
          <div class="protection-card critical">
            <div class="card-header">
              <div class="card-icon">🧠</div>
              <div class="card-title">AI/ML Detection Engine</div>
              <div class="status-badge active">ACTIVE</div>
            </div>
            <div class="card-metrics">
              <div class="metric-large">${detectionStatus.engines.aiMl.threats}</div>
              <div class="metric-label">Threats Detected</div>
              <div class="accuracy-meter">
                <div class="accuracy-fill" style="width: ${detectionStatus.engines.aiMl.accuracy}%"></div>
                <span class="accuracy-text">${detectionStatus.engines.aiMl.accuracy}% Accuracy</span>
              </div>
            </div>
          </div>
          
          <div class="protection-card high">
            <div class="card-header">
              <div class="card-icon">👁️</div>
              <div class="card-title">Behavioral Analysis</div>
              <div class="status-badge active">LIVE</div>
            </div>
            <div class="card-metrics">
              <div class="metric-large">${detectionStatus.engines.behavioral.threats}</div>
              <div class="metric-label">Suspicious Behaviors</div>
              <div class="accuracy-meter">
                <div class="accuracy-fill" style="width: ${detectionStatus.engines.behavioral.accuracy}%"></div>
                <span class="accuracy-text">${detectionStatus.engines.behavioral.accuracy}% Accuracy</span>
              </div>
            </div>
          </div>
          
          <div class="protection-card medium">
            <div class="card-header">
              <div class="card-icon">🔍</div>
              <div class="card-title">Heuristic Scanner</div>
              <div class="status-badge active">ACTIVE</div>
            </div>
            <div class="card-metrics">
              <div class="metric-large">${detectionStatus.engines.heuristic.threats}</div>
              <div class="metric-label">Heuristic Matches</div>
              <div class="accuracy-meter">
                <div class="accuracy-fill" style="width: ${detectionStatus.engines.heuristic.accuracy}%"></div>
                <span class="accuracy-text">${detectionStatus.engines.heuristic.accuracy}% Accuracy</span>
              </div>
            </div>
          </div>
          
          <div class="protection-card signature">
            <div class="card-header">
              <div class="card-icon">📝</div>
              <div class="card-title">Signature Engine</div>
              <div class="status-badge active">UPDATED</div>
            </div>
            <div class="card-metrics">
              <div class="metric-large">${detectionStatus.engines.signature.threats}</div>
              <div class="metric-label">Signature Matches</div>
              <div class="accuracy-meter">
                <div class="accuracy-fill" style="width: ${detectionStatus.engines.signature.accuracy}%"></div>
                <span class="accuracy-text">${detectionStatus.engines.signature.accuracy}% Accuracy</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="ransomware-tabs">
        <div class="tab active" data-tab="threats">Active Threats</div>
        <div class="tab" data-tab="protection">Protection Status</div>
        <div class="tab" data-tab="techniques">Detection Techniques</div>
        <div class="tab" data-tab="families">Threat Families</div>
        <div class="tab" data-tab="response">Incident Response</div>
      </div>
      
      <div class="tab-content active" id="threats-tab">
        <div class="threats-header">
          <div class="threats-summary">
            <div class="summary-item critical">
              <span class="summary-count">${activeThreats.filter((t: any) => t.severity === 'critical').length}</span>
              <span class="summary-label">Critical Threats</span>
            </div>
            <div class="summary-item blocked">
              <span class="summary-count">${activeThreats.filter((t: any) => t.status === 'blocked').length}</span>
              <span class="summary-label">Blocked</span>
            </div>
            <div class="summary-item contained">
              <span class="summary-count">${activeThreats.filter((t: any) => t.status === 'contained').length}</span>
              <span class="summary-label">Contained</span>
            </div>
            <div class="summary-item accuracy">
              <span class="summary-count">${avgAccuracy.toFixed(1)}%</span>
              <span class="summary-label">Avg Accuracy</span>
            </div>
          </div>
        </div>
        
        <div class="threats-table">
          <div class="table-header">
            <div class="col">Threat ID</div>
            <div class="col">Ransomware Family</div>
            <div class="col">Severity</div>
            <div class="col">Status</div>
            <div class="col">Detection Engine</div>
            <div class="col">Confidence</div>
            <div class="col">Source</div>
            <div class="col">Actions Taken</div>
            <div class="col">Timeline</div>
          </div>
          
          ${activeThreats.map((threat: any) => `
            <div class="table-row ${threat.severity} ${threat.status}">
              <div class="col">
                <span class="threat-id">${threat.id}</span>
              </div>
              <div class="col">
                <div class="threat-name">${threat.name}</div>
              </div>
              <div class="col">
                <span class="severity-badge ${threat.severity}">
                  ${threat.severity === 'critical' ? '🔴' : '🟡'} ${threat.severity.toUpperCase()}
                </span>
              </div>
              <div class="col">
                <span class="status-badge ${threat.status}">
                  ${threat.status === 'blocked' ? '🚫' : threat.status === 'contained' ? '🔒' : '🔍'} 
                  ${threat.status.toUpperCase()}
                </span>
              </div>
              <div class="col">
                <div class="detection-engine">${threat.detection}</div>
              </div>
              <div class="col">
                <div class="confidence-meter">
                  <div class="confidence-fill" style="width: ${threat.confidence}%"></div>
                  <span class="confidence-text">${threat.confidence}%</span>
                </div>
              </div>
              <div class="col">
                <code class="source-file">${threat.source}</code>
              </div>
              <div class="col">
                <div class="actions-list">
                  ${threat.actions.map((action: any) => `
                    <div class="action-item">✓ ${action}</div>
                  `).join('')}
                </div>
              </div>
              <div class="col">
                <div class="threat-timestamp">${threat.timestamp}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <div class="protection-techniques">
        <h3>🔬 Advanced Detection Techniques</h3>
        <div class="techniques-grid">
          ${detectionTechniques.map(technique => `
            <div class="technique-card ${technique.active ? 'active' : 'inactive'}">
              <div class="technique-header">
                <div class="technique-name">${technique.name}</div>
                <div class="technique-status">
                  ${technique.active ? '🟢 ACTIVE' : '🔴 INACTIVE'}
                </div>
              </div>
              <div class="technique-description">${technique.description}</div>
              <div class="technique-metrics">
                <div class="metric-row">
                  <span class="metric-label">Accuracy:</span>
                  <span class="metric-value">${technique.accuracy}%</span>
                </div>
                <div class="metric-row">
                  <span class="metric-label">Detections Today:</span>
                  <span class="metric-value">${technique.detections}</span>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <div class="asset-protection">
        <h3>🛡️ Protected Asset Categories</h3>
        <div class="assets-table">
          <div class="table-header">
            <div class="col">Asset Type</div>
            <div class="col">Count</div>
            <div class="col">Protection Status</div>
            <div class="col">Last Backup</div>
            <div class="col">Integrity</div>
            <div class="col">Actions</div>
          </div>
          
          ${protectedAssets.map(asset => `
            <div class="table-row protected">
              <div class="col">
                <div class="asset-type">${asset.type}</div>
              </div>
              <div class="col">
                <span class="asset-count">${asset.count}</span>
              </div>
              <div class="col">
                <span class="protection-badge ${asset.status}">
                  🛡️ ${asset.status.toUpperCase()}
                </span>
              </div>
              <div class="col">
                <div class="backup-time">${asset.lastBackup}</div>
              </div>
              <div class="col">
                <div class="integrity-meter">
                  <div class="integrity-fill" style="width: ${asset.integrity}%"></div>
                  <span class="integrity-text">${asset.integrity}%</span>
                </div>
              </div>
              <div class="col">
                <button class="action-btn small">Verify</button>
                <button class="action-btn small">Backup Now</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <div class="threat-families-overview">
        <h3>🦠 Ransomware Family Intelligence</h3>
        <div class="families-grid">
          ${ransomwareFamilies.map(family => `
            <div class="family-card">
              <div class="family-header">
                <div class="family-name">${family.name}</div>
                <div class="family-trend ${family.trend}">
                  ${family.trend === 'increasing' ? '📈' : family.trend === 'decreasing' ? '📉' : '➡️'}
                  ${family.trend.toUpperCase()}
                </div>
              </div>
              <div class="family-stats">
                <div class="stat-item">
                  <span class="stat-value">${family.detections}</span>
                  <span class="stat-label">Detections</span>
                </div>
                <div class="stat-item">
                  <span class="stat-value">${family.blocked}</span>
                  <span class="stat-label">Blocked</span>
                </div>
                <div class="stat-item">
                  <span class="stat-value">${Math.round((family.blocked / family.detections) * 100)}%</span>
                  <span class="stat-label">Success Rate</span>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      
      <div class="emergency-response">
        <h3>🚨 Emergency Response Protocols</h3>
        <div class="response-actions">
          <div class="response-action critical">
            <div class="action-icon">🔥</div>
            <div class="action-details">
              <div class="action-title">Immediate Isolation</div>
              <div class="action-description">Instantly isolate infected endpoints from network</div>
            </div>
            <button class="action-btn emergency">ACTIVATE</button>
          </div>
          
          <div class="response-action high">
            <div class="action-icon">💾</div>
            <div class="action-details">
              <div class="action-title">Emergency Backup</div>
              <div class="action-description">Trigger immediate backup of all critical systems</div>
            </div>
            <button class="action-btn primary">START BACKUP</button>
          </div>
          
          <div class="response-action medium">
            <div class="action-icon">🔄</div>
            <div class="action-details">
              <div class="action-title">System Rollback</div>
              <div class="action-description">Rollback to last known good configuration</div>
            </div>
            <button class="action-btn">INITIATE</button>
          </div>
        </div>
      </div>
      
      <div class="realtime-monitoring">
        <h3>📊 Real-Time Monitoring Dashboard</h3>
        <div class="monitoring-charts">
          <div class="chart-container">
            <div class="chart-title">Threat Detection Rate (Last 24h)</div>
            <div class="chart-placeholder">
              📈 Live threat detection visualization would be displayed here
            </div>
          </div>
          
          <div class="chart-container">
            <div class="chart-title">Protection Efficacy</div>
            <div class="chart-placeholder">
              🎯 Real-time protection success rate metrics
            </div>
          </div>
        </div>
      </div>
    </div>
  `
}

// Type definitions for Electron API
declare global {
  interface Window {
    electronAPI?: {
      getSecurityData: () => Promise<any>
      onSecurityUpdate: (callback: (data: any) => void) => void
      startProtection: () => Promise<boolean>
      stopProtection: () => Promise<boolean>
    }
  }
}

// Initialize security IPC communication
function initializeSecurityIPC() {
  // Check if we're in Electron environment
  if (window.electronAPI) {
    // Request initial security data
    window.electronAPI.getSecurityData().then((data: any) => {
      if (data) {
        securityData = data
        if (currentView === 'ransomware-protection') {
          renderApp()
        }
      }
    })
    
    // Listen for security updates
    window.electronAPI.onSecurityUpdate((data: any) => {
      securityData = data
      if (currentView === 'ransomware-protection') {
        renderApp()
      }
    })
  }
}

// Initialize the app
loadTheme()
initializeAttackData()
initializeSecurityIPC()
renderApp()

// Start attack simulation
setTimeout(simulateAttacks, 5000)
