# EntGradeSec API Reference

## 📋 Table of Contents

- [Core Functions](#core-functions)
- [Rendering Functions](#rendering-functions)
- [Utility Functions](#utility-functions)
- [Event Handlers](#event-handlers)
- [State Management](#state-management)
- [Type Definitions](#type-definitions)

## 🔧 Core Functions

### `renderApp(): void`

**Description**: Main application renderer that generates the complete UI structure and initializes event listeners.

**Functionality**:
- Renders the sidebar navigation with all security modules
- Creates the main content area with dynamic page headers
- Injects the current view content based on active module
- Sets up all interactive event listeners

**Implementation**:
```typescript
function renderApp(): void {
  document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
    <div class="entgrade-app">
      // Complete application structure
    </div>
  `
  setupEventListeners()
}
```

**Called by**: Application initialization and view changes

---

### `renderCurrentView(): string`

**Description**: View router that returns the appropriate module content based on current application state.

**Parameters**: None (uses global `currentView` state)

**Returns**: `string` - HTML content for the active security module

**Supported Views**:
- `dashboard` - Security overview and metrics
- `realtime` - Real-time protection status
- `scanner` - Virus scanning interface
- `firewall` - Firewall management
- `network` - Network monitoring
- `threats` - Threat intelligence
- `quarantine` - Quarantine management
- `reports` - Security reporting
- `settings` - Application configuration

**Implementation**:
```typescript
function renderCurrentView(): string {
  switch (currentView) {
    case 'dashboard': return renderDashboard()
    case 'realtime': return renderRealtime()
    // ... other cases
    default: return renderDashboard()
  }
}
```

---

### `setupEventListeners(): void`

**Description**: Configures all interactive elements with appropriate event handlers.

**Event Types Handled**:
- **Navigation Events**: Sidebar menu clicks for view switching
- **Action Events**: Scan buttons, settings toggles, action buttons
- **Modal Events**: Progress dialogs, confirmation prompts

**Implementation**:
```typescript
function setupEventListeners(): void {
  // Navigation system
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', handleNavigationClick)
  })
  
  // Action buttons
  document.getElementById('full-scan')?.addEventListener('click', 
    () => showScanProgress('Full System Scan'))
  // ... other listeners
}
```

---

## 🎨 Rendering Functions

### `renderDashboard(): string`

**Description**: Generates the main security dashboard with real-time metrics, threat activity charts, and quick actions.

**Components Rendered**:
- **Metric Cards**: System status, threats blocked, protection rate, response time
- **Threat Activity Chart**: 24-hour threat visualization with bar chart
- **Security Events Feed**: Real-time security event stream
- **Quick Actions Panel**: Primary security actions (scan, update, quarantine)

**Data Elements**:
```typescript
// Metrics displayed
- System Status: "SECURE" with last scan timestamp
- Threats Blocked: "247" with trend indicator
- Protection Rate: "99.8%" with industry benchmark
- Response Time: "1.2ms" with performance rating
```

**Returns**: Complete dashboard HTML structure with embedded data

---

### `renderRealtime(): string`

**Description**: Real-time protection module interface with active monitoring status and protection modules.

**Components**:
- **Protection Status Circle**: Large animated status indicator
- **Protection Modules Grid**: File system, web, and email protection
- **Toggle Controls**: Enable/disable switches for each protection type
- **Statistics Display**: Real-time activity counters

**Module Configuration**:
```typescript
// Protection modules
{
  fileSystem: { active: true, filesScanned: 12847 },
  webProtection: { active: true, threatsBlocked: 23 },
  emailProtection: { active: true, emailsProcessed: 156 }
}
```

---

### `renderScanner(): string`

**Description**: Virus scanning interface with multiple scan types and scan history.

**Scan Types Available**:
- **Full System Scan**: Comprehensive system analysis (~45 minutes)
- **Quick Scan**: Fast critical areas check (~5 minutes) 
- **Custom Scan**: User-selected files/folders (variable time)
- **Boot Scan**: Pre-Windows startup scan (next restart)

**History Tracking**:
```typescript
// Recent scan records
{
  type: "Full System Scan",
  result: "Clean", 
  timestamp: "2 hours ago",
  filesScanned: 247891
}
```

---

### `renderFirewall(): string`

**Description**: Firewall management interface with status, statistics, and rules management.

**Key Metrics**:
- **Connections Blocked**: Real-time counter
- **Block Rate Percentage**: Success rate statistics  
- **Active Rules Count**: Current rule set size

**Rules Management**:
- Rule listing with allow/block status
- Add/edit/delete rule capabilities
- IP range and port configuration
- Traffic direction controls

---

### `renderNetwork(): string`

**Description**: Network activity monitor with real-time connection tracking.

**Features**:
- **Connection Status**: Overall network security state
- **Activity Table**: Live process connections with:
  - Process names (e.g., chrome.exe)
  - Traffic direction (inbound/outbound)
  - Destination addresses and ports
  - Allow/block status indicators

**Data Format**:
```typescript
// Network activity entries
{
  process: "chrome.exe",
  direction: "Outbound",
  address: "google.com:443", 
  status: "Allowed"
}
```

---

### `renderThreats(): string`

**Description**: Threat intelligence feed with global security alerts and threat level indicators.

**Components**:
- **Threat Level Indicator**: Current global threat status
- **Intelligence Feed**: Latest security alerts with:
  - Severity levels (Critical, High, Medium, Low)
  - CVE references and vulnerability details
  - Campaign information and IOCs
  - Timestamps and source attribution

**Alert Types**:
- Zero-day exploits and vulnerabilities
- Ransomware campaigns and variants
- Malware family updates
- Threat actor attributions

---

### `renderQuarantine(): string`

**Description**: Quarantine management system for isolated threats.

**Functionality**:
- **Quarantine Statistics**: Item count and storage usage
- **Isolated Items List**: Quarantined files with metadata
- **Action Controls**: Restore or permanently delete options
- **File Information**: Original paths, quarantine timestamps

**Item Structure**:
```typescript
// Quarantined item data
{
  filename: "trojan.exe",
  originalPath: "C:\\Users\\Downloads\\trojan.exe",
  quarantineDate: "Today 2:15 PM",
  threatType: "Trojan.Win32.Malware",
  fileSize: "2.1 MB"
}
```

---

### `renderReports(): string`

**Description**: Security reporting and analytics interface.

**Report Types**:
- **Security Summary**: Overall system health metrics
- **Threat Analysis**: Detailed threat breakdowns
- **Performance Report**: System performance impact

**Time Periods**:
- Last 7 days, 30 days, 3 months
- Custom date ranges
- Real-time data aggregation

---

### `renderSettings(): string`

**Description**: Application configuration and settings management.

**Settings Categories**:
- **General**: Startup behavior, notifications
- **Protection**: Real-time monitoring toggles
- **Scanning**: Scan schedules and exclusions
- **Updates**: Automatic update preferences
- **Advanced**: Debug options and system integration

---

## 🔧 Utility Functions

### `getPageTitle(): string`

**Description**: Returns the display title for the currently active security module.

**Parameters**: Uses global `currentView` state

**Return Values**:
```typescript
const titles = {
  dashboard: 'Security Dashboard',
  realtime: 'Real-time Protection', 
  scanner: 'Virus Scanner',
  firewall: 'Firewall Protection',
  network: 'Network Monitor',
  threats: 'Threat Intelligence',
  quarantine: 'Quarantine Manager', 
  reports: 'Security Reports',
  settings: 'Settings & Configuration'
}
```

**Default**: Returns 'Dashboard' if view not found

---

### `getPageSubtitle(): string`

**Description**: Provides contextual descriptions for each security module.

**Purpose**: Helps users understand the functionality of each section

**Return Values**:
```typescript
const subtitles = {
  dashboard: 'System overview and security status',
  realtime: 'Active threat monitoring and prevention',
  scanner: 'On-demand malware detection and removal',
  // ... other subtitles
}
```

---

## 🎬 Event Handlers

### `showScanProgress(scanType: string): void`

**Description**: Creates and manages an animated progress modal for security scans.

**Parameters**:
- `scanType: string` - Type of scan being performed (e.g., "Full System Scan")

**Functionality**:
- **Modal Creation**: Generates overlay with progress interface
- **Animation**: Rotating scan icon with CSS animations
- **Progress Simulation**: Realistic file counter and progress bar
- **User Interaction**: Cancel button and click-outside-to-close
- **Completion Handling**: Success message and modal cleanup

**Progress Simulation**:
```typescript
// Realistic progress simulation
let progress = 0
let filesScanned = 0

const interval = setInterval(() => {
  progress += Math.random() * 5
  filesScanned += Math.floor(Math.random() * 100)
  
  // Update UI elements
  progressFill.style.width = `${progress}%`
  currentFile.textContent = `C:\\Windows\\System32\\file${filesScanned}.dll`
}, 200)
```

**Modal Structure**:
- Backdrop overlay with blur effect
- Centered content container
- Animated scan icon (rotating)
- Progress bar with smooth transitions
- File counter and current file display
- Cancel button with confirmation

---

### Navigation Event Handler

**Description**: Handles sidebar navigation clicks and view switching.

**Implementation**:
```typescript
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault()
    const view = (e.currentTarget as HTMLElement).dataset.view
    if (view && view !== currentView) {
      currentView = view
      renderApp() // Re-render with new view
    }
  })
})
```

**Behavior**:
- Prevents default link navigation
- Extracts view identifier from data attribute
- Updates global state if view is different
- Triggers complete app re-render for new content

---

## 📊 State Management

### Global State Variables

#### `currentView: string`

**Description**: Tracks the currently active security module

**Default Value**: `'dashboard'`

**Valid Values**:
- `dashboard`, `realtime`, `scanner`, `firewall`
- `network`, `threats`, `quarantine`, `reports`, `settings`

**Usage**: Used by rendering system to determine active module content

---

## 📝 Type Definitions

### View Types

```typescript
type SecurityView = 
  | 'dashboard'
  | 'realtime' 
  | 'scanner'
  | 'firewall'
  | 'network'
  | 'threats'
  | 'quarantine'
  | 'reports'
  | 'settings'
```

### Event Severity Levels

```typescript
type ThreatSeverity = 'critical' | 'high' | 'medium' | 'low'

type SecurityEvent = {
  severity: ThreatSeverity
  title: string
  description: string
  timestamp: string
  type: string
}
```

### Scan Types

```typescript
type ScanType = 
  | 'Full System Scan'
  | 'Quick Scan'  
  | 'Custom Scan'
  | 'Boot Scan'

type ScanResult = {
  type: ScanType
  status: 'completed' | 'in_progress' | 'cancelled'
  filesScanned: number
  threatsFound: number
  duration: string
}
```

---

## 🔍 Function Call Hierarchy

```
Application Initialization
├── renderApp()
│   ├── renderCurrentView()
│   │   └── render[Module]() functions
│   └── setupEventListeners()
│       ├── Navigation handlers
│       ├── Action button handlers  
│       └── Modal event handlers
│
User Interactions
├── Navigation clicks → currentView update → renderApp()
├── Scan buttons → showScanProgress()
└── Modal interactions → cleanup handlers
```

---

## 🚀 Performance Considerations

### Rendering Optimization
- **Single Page Application**: Minimal DOM manipulation
- **Template Literals**: Fast HTML generation
- **Event Delegation**: Efficient event handling
- **CSS Animations**: Hardware-accelerated transitions

### Memory Management
- **Event Cleanup**: Modal removal clears intervals
- **DOM References**: Temporary element references
- **State Isolation**: Minimal global state footprint

---

## 🔒 Security Implementation

### Content Security Policy
```typescript
// HTML meta tag in dist/index.html
<meta http-equiv="Content-Security-Policy" 
      content="default-src 'self'; script-src 'self'; 
               style-src 'self' 'unsafe-inline';">
```

### Electron Security
- **Context Isolation**: Enabled in main process
- **Node Integration**: Disabled for renderer
- **Sandbox Mode**: Enabled for additional security
- **Preload Script**: Minimal API exposure

---

*This documentation covers the complete API surface of the EntGradeSec application. For implementation examples and advanced usage patterns, see the [Development Guide](./DEVELOPMENT.md).* 📚