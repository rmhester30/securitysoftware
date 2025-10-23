# EntGradeSec Development Guide

## 🚀 Getting Started

This guide covers development setup, coding standards, contribution guidelines, and best practices for the EntGradeSec project.

## 📋 Table of Contents

- [Development Setup](#development-setup)
- [Project Structure](#project-structure)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Testing Guidelines](#testing-guidelines)
- [Build Process](#build-process)
- [Contributing](#contributing)
- [Troubleshooting](#troubleshooting)

---

## 💻 Development Setup

### Prerequisites

#### Required Software
- **Node.js**: Version 16.x or later
- **npm**: Version 8.x or later (comes with Node.js)
- **Git**: For version control
- **Code Editor**: VSCode recommended

#### Optional Tools
- **Electron Devtools**: For debugging Electron applications
- **TypeScript**: Global installation for CLI tools

### Installation Steps

1. **Clone the Repository**
```bash
git clone https://github.com/entgradesec/entgradesec.git
cd entgradesec
```

2. **Install Dependencies**
```bash
# Install all project dependencies
npm install

# Verify installation
npm list --depth=0
```

3. **Verify Setup**
```bash
# Check TypeScript compilation
npm run build

# Start development server
npm run dev
```

### Environment Configuration

#### Development Environment Variables
Create a `.env.development` file:
```bash
# Development settings
NODE_ENV=development
ELECTRON_DEV=true
DEV_SERVER_PORT=5173

# Debug settings
DEBUG_MODE=true
SHOW_DEV_TOOLS=true
```

#### VSCode Configuration
Recommended `.vscode/settings.json`:
```json
{
  "typescript.preferences.importModuleSpecifier": "relative",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "files.associations": {
    "*.css": "css"
  }
}
```

---

## 📁 Project Structure

### Directory Overview
```
entgradesec/
├── src/                    # Source code
│   ├── main.ts            # Main application logic
│   ├── style.css          # Global styles
│   ├── counter.ts         # Utility functions
│   └── vite-env.d.ts      # TypeScript definitions
├── public/                # Static assets
│   └── vite.svg           # Public images
├── build/                 # Build assets
│   ├── icon.icns          # App icons
│   └── dmg-background.png # Installer assets
├── docs/                  # Documentation
│   ├── README.md          # Project overview
│   ├── API.md             # API documentation
│   ├── ARCHITECTURE.md    # Architecture guide
│   └── STYLING.md         # Styling guide
├── dist/                  # Built application
├── release/               # Packaged releases
├── electron.cjs           # Electron main process
├── preload.cjs           # Electron preload script
├── package.json          # Project configuration
├── vite.config.ts        # Build configuration
└── tsconfig.json         # TypeScript configuration
```

### Key Files

#### `src/main.ts`
- **Purpose**: Main application logic and UI rendering
- **Responsibilities**: State management, view routing, event handling
- **Architecture**: Functional programming with template literals

#### `src/style.css`
- **Purpose**: Complete application styling
- **Architecture**: Component-based CSS with custom properties
- **Design System**: Professional dark theme with consistent tokens

#### `electron.cjs`
- **Purpose**: Electron main process configuration
- **Responsibilities**: Window management, security policies, system integration
- **Security**: Implements security best practices

#### `preload.cjs`
- **Purpose**: Secure bridge between main and renderer processes
- **API Exposure**: Minimal, controlled API surface

---

## 🔄 Development Workflow

### Daily Development

#### 1. Start Development Environment
```bash
# Terminal 1: Start Vite dev server
npm run dev

# Terminal 2: Start Electron app
npm run electron-dev
```

#### 2. Development Commands
```bash
# TypeScript type checking
npx tsc --noEmit

# Build for production
npm run build

# Package for macOS
npm run dist-mac

# Clean build artifacts
rm -rf dist release
```

#### 3. Hot Reload Development
- **Vite Dev Server**: Automatic reload on file changes
- **Electron App**: Manual restart required for main process changes
- **Renderer Process**: Hot reload enabled for `src/` changes

### Code Organization

#### Adding New Security Modules

1. **Create Render Function**
```typescript
// In src/main.ts
function renderNewModule(): string {
  return `
    <div class="new-module-interface">
      <div class="module-header">
        <h2>New Security Module</h2>
      </div>
      <div class="module-content">
        <!-- Module-specific content -->
      </div>
    </div>
  `
}
```

2. **Update View Router**
```typescript
function renderCurrentView(): string {
  switch (currentView) {
    // ... existing cases
    case 'newmodule': return renderNewModule()
    default: return renderDashboard()
  }
}
```

3. **Add Navigation Entry**
```typescript
// In renderApp() sidebar section
<a href="#" class="nav-item" data-view="newmodule">
  <span class="nav-icon">🔧</span>
  <span class="nav-text">New Module</span>
</a>
```

4. **Create Module Styles**
```css
/* In src/style.css */
.new-module-interface {
  max-width: 1200px;
  margin: 0 auto;
}

.new-module-interface .module-header {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 24px;
}
```

---

## 📝 Coding Standards

### TypeScript Guidelines

#### Function Definitions
```typescript
// ✅ Good: Clear function signature with return type
function renderSecurityModule(moduleType: string): string {
  return `<div class="${moduleType}-interface">...</div>`
}

// ✅ Good: Event handler with proper typing
function handleScanClick(event: MouseEvent): void {
  const button = event.currentTarget as HTMLButtonElement
  const scanType = button.dataset.scanType || 'quick'
  showScanProgress(scanType)
}

// ❌ Avoid: Implicit any types
function processData(data) {
  return data.map(item => item.value)
}
```

#### Variable Declarations
```typescript
// ✅ Good: Descriptive names with proper types
const securityMetrics: SecurityMetrics = {
  threatsBlocked: 247,
  protectionRate: 99.8,
  lastScanTime: new Date()
}

// ✅ Good: Const assertions for immutable data
const MODULE_CONFIG = {
  dashboard: { title: 'Security Dashboard', icon: '📊' },
  scanner: { title: 'Virus Scanner', icon: '🔍' }
} as const

// ❌ Avoid: Generic names
const data = []
const info = {}
```

#### HTML Template Patterns
```typescript
// ✅ Good: Structured template with semantic HTML
function renderMetricCard(metric: MetricData): string {
  return `
    <div class="metric-card ${metric.status}">
      <div class="metric-icon">${metric.icon}</div>
      <div class="metric-content">
        <div class="metric-value">${metric.value}</div>
        <div class="metric-label">${metric.label}</div>
        <div class="metric-trend">${metric.trend}</div>
      </div>
    </div>
  `
}

// ❌ Avoid: Inline styles and unclear structure
function renderCard(data): string {
  return `<div style="padding: 20px">${data.text}</div>`
}
```

### CSS Guidelines

#### Component Naming
```css
/* ✅ Good: BEM-inspired component naming */
.security-dashboard { }
.security-dashboard__header { }
.security-dashboard__content { }
.security-dashboard--loading { }

/* ✅ Good: Consistent state classes */
.nav-item.is-active { }
.metric-card.is-secure { }
.scan-progress.is-visible { }

/* ❌ Avoid: Generic names */
.container { }
.box { }
.item { }
```

#### CSS Custom Properties Usage
```css
/* ✅ Good: Consistent token usage */
.metric-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: var(--space-lg);
  box-shadow: var(--shadow-sm);
}

/* ✅ Good: Component-specific properties */
.progress-bar {
  --progress-height: 8px;
  --progress-radius: 4px;
  
  height: var(--progress-height);
  border-radius: var(--progress-radius);
  background: var(--bg-tertiary);
}

/* ❌ Avoid: Hard-coded values */
.card {
  background: #1e2a3a;
  padding: 24px;
  border-radius: 12px;
}
```

### Code Organization

#### File Structure Guidelines
- **Single Responsibility**: Each function handles one specific task
- **Clear Separation**: UI rendering separate from business logic
- **Consistent Patterns**: Similar functions follow identical structure
- **Documentation**: Complex functions include JSDoc comments

#### Comment Standards
```typescript
/**
 * Renders the security dashboard with real-time metrics
 * @returns HTML string containing dashboard layout
 */
function renderDashboard(): string {
  // Render metric cards with current security data
  const metricsHtml = renderSecurityMetrics()
  
  // Render activity feed with recent events  
  const activityHtml = renderSecurityEvents()
  
  return `
    <div class="dashboard-grid">
      ${metricsHtml}
      ${activityHtml}
    </div>
  `
}
```

---

## 🧪 Testing Guidelines

### Manual Testing Checklist

#### UI/UX Testing
- [ ] All navigation items work correctly
- [ ] Hover states and transitions function smoothly  
- [ ] Responsive design works on different screen sizes
- [ ] Modal dialogs open/close properly
- [ ] Progress animations display correctly
- [ ] Color contrast meets accessibility standards

#### Functionality Testing
- [ ] Scan progress simulation works end-to-end
- [ ] View switching updates content and navigation state
- [ ] Event listeners attach after DOM updates
- [ ] Modal cleanup prevents memory leaks
- [ ] Error states handled gracefully

#### Cross-Platform Testing
- [ ] Application builds successfully
- [ ] DMG installer creates properly
- [ ] App launches without JavaScript errors
- [ ] Icons and branding display correctly
- [ ] Performance is acceptable on target hardware

### Unit Testing Setup (Future)

#### Jest Configuration
```javascript
// jest.config.js (when implemented)
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/src/__tests__/setup.ts'],
  moduleNameMapping: {
    '\\.(css|less|scss)$': 'identity-obj-proxy'
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts'
  ]
}
```

#### Example Test Structure
```typescript
// src/__tests__/rendering.test.ts (future implementation)
import { renderDashboard, renderScanner } from '../main'

describe('Rendering Functions', () => {
  test('renderDashboard returns valid HTML', () => {
    const html = renderDashboard()
    expect(html).toContain('dashboard-grid')
    expect(html).toContain('metric-card')
  })
  
  test('renderScanner includes scan options', () => {
    const html = renderScanner()
    expect(html).toContain('Full System Scan')
    expect(html).toContain('Quick Scan')
  })
})
```

---

## 🔨 Build Process

### Build Commands

#### Development Builds
```bash
# TypeScript compilation only
npx tsc

# Vite build (optimized)
npm run build

# Watch mode for development
npm run dev
```

#### Production Builds
```bash
# Clean build from scratch
rm -rf dist release
npm run build
npm run dist-mac
```

#### Build Verification
```bash
# Check TypeScript types
npx tsc --noEmit

# Verify build output
ls -la dist/

# Test built application
open release/EntGradeSec-0.0.0.dmg
```

### Build Configuration

#### Vite Configuration
```typescript
// vite.config.ts
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',                    // Relative paths for Electron
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      output: {
        manualChunks: undefined    // Single chunk for Electron
      }
    }
  }
})
```

#### Electron Builder Configuration
```json
{
  "build": {
    "appId": "com.entgradesec.app",
    "productName": "EntGradeSec",
    "mac": {
      "target": "dmg",
      "icon": "build/icon.icns",
      "category": "public.app-category.business"
    },
    "dmg": {
      "title": "EntGradeSec Enterprise",
      "background": "build/dmg-background.png"
    }
  }
}
```

---

## 🤝 Contributing

### Contribution Workflow

#### 1. Setup Development Environment
```bash
# Fork repository and clone
git clone https://github.com/yourusername/entgradesec.git
cd entgradesec

# Install dependencies
npm install

# Create feature branch
git checkout -b feature/new-security-module
```

#### 2. Development Process
- Follow existing code patterns and styling
- Write clear, descriptive commit messages
- Test changes thoroughly before committing
- Update documentation for new features

#### 3. Pull Request Process
```bash
# Ensure code builds successfully
npm run build

# Commit changes with clear messages
git add .
git commit -m "feat: add network traffic analysis module

- Implement real-time network monitoring
- Add connection status indicators  
- Create traffic filtering interface
- Update navigation with new module"

# Push to your fork
git push origin feature/new-security-module
```

### Code Review Guidelines

#### Pull Request Requirements
- [ ] Code follows established patterns
- [ ] TypeScript types are properly defined
- [ ] CSS follows design system tokens
- [ ] Documentation updated for new features
- [ ] Manual testing completed
- [ ] Build succeeds without errors

#### Review Checklist
- **Functionality**: Does it work as intended?
- **Code Quality**: Is it readable and maintainable?
- **Performance**: Does it impact app performance?
- **Security**: Are there any security concerns?
- **Documentation**: Are changes properly documented?

---

## 🐛 Troubleshooting

### Common Development Issues

#### Build Errors

**TypeScript Compilation Errors**
```bash
# Check for type errors
npx tsc --noEmit

# Common fixes:
# - Add proper type annotations
# - Update import statements
# - Check for missing dependencies
```

**Vite Build Issues**
```bash
# Clear Vite cache
rm -rf node_modules/.vite

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

**Electron Packaging Issues**
```bash
# Check electron-builder configuration
npx electron-builder --help

# Common issues:
# - Missing icon files in build/
# - Invalid package.json configuration
# - Platform-specific build requirements
```

#### Runtime Issues

**JavaScript Errors in Electron**
- Check browser DevTools in Electron app (View → Toggle Developer Tools)
- Verify all event listeners are properly attached
- Ensure DOM elements exist before adding listeners

**Modal Not Showing**
```typescript
// Check modal element creation and insertion
const modal = document.createElement('div')
modal.className = 'scan-modal'
document.body.appendChild(modal) // Ensure this line executes
```

**Styling Issues**
- Verify CSS custom properties are defined
- Check for typos in class names
- Ensure proper CSS cascade order

### Performance Issues

#### Slow Rendering
- Check for inefficient DOM queries
- Verify event listeners are not duplicated
- Consider caching frequently accessed elements

#### Memory Leaks
```typescript
// Ensure proper cleanup in modals
function showScanProgress(scanType: string): void {
  const interval = setInterval(updateProgress, 200)
  
  function cleanup() {
    clearInterval(interval)  // Critical: clear intervals
    modal.remove()           // Remove from DOM
  }
}
```

### Debug Mode Setup

#### Enable Electron DevTools
```typescript
// In electron.cjs during development
const mainWindow = new BrowserWindow({
  webPreferences: {
    devTools: process.env.NODE_ENV === 'development'
  }
})

// Auto-open DevTools in development
if (process.env.NODE_ENV === 'development') {
  mainWindow.webContents.openDevTools()
}
```

#### Logging for Development
```typescript
// Add debug logging
function renderCurrentView(): string {
  if (process.env.NODE_ENV === 'development') {
    console.log(`Rendering view: ${currentView}`)
  }
  
  switch (currentView) {
    // ... view rendering
  }
}
```

---

## 📚 Additional Resources

### Documentation Links
- [Electron Documentation](https://www.electronjs.org/docs)
- [Vite Documentation](https://vitejs.dev/guide/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [CSS Custom Properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties)

### Development Tools
- **VSCode Extensions**: TypeScript, ESLint, Prettier
- **Electron DevTools**: For debugging Electron apps
- **Chrome DevTools**: For web technology debugging

### Community and Support
- **GitHub Issues**: Project-specific issues and feature requests
- **Stack Overflow**: General development questions
- **Electron Discord**: Community support for Electron

---

*This development guide provides comprehensive information for contributing to and maintaining the EntGradeSec project. Follow these guidelines to ensure consistent, high-quality development.* 🚀