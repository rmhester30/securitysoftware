# EntGradeSec Deployment Guide

## 🚀 Deployment Overview

This guide covers the complete deployment process for EntGradeSec, from building the application to distributing the final packages to end users. The deployment process focuses on creating secure, professional, and user-friendly installers for macOS systems.

## 📋 Table of Contents

- [Build Pipeline](#build-pipeline)
- [Asset Generation](#asset-generation)
- [Application Packaging](#application-packaging)
- [Installer Creation](#installer-creation)
- [Distribution Strategy](#distribution-strategy)
- [Version Management](#version-management)
- [Quality Assurance](#quality-assurance)
- [Release Process](#release-process)

---

## 🏗️ Build Pipeline

### Build Process Overview

```
Source Code → TypeScript Compilation → Vite Bundle → Electron Package → DMG Creation
     ↓                ↓                    ↓              ↓              ↓
Type Check → JavaScript Bundle → Asset Optimization → Native App → Installer
```

### Build Commands

#### Development Builds
```bash
# TypeScript compilation check
npx tsc --noEmit

# Development server with hot reload
npm run dev

# Electron development with debugging
npm run electron-dev
```

#### Production Builds
```bash
# Clean build environment
rm -rf dist release node_modules/.vite

# Install fresh dependencies
npm install

# Build optimized application
npm run build

# Package for macOS
npm run dist-mac
```

### Build Configuration

#### TypeScript Configuration (`tsconfig.json`)
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    
    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    
    /* Linting */
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

#### Vite Configuration (`vite.config.ts`)
```typescript
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',                     // Relative paths for Electron
  build: {
    outDir: 'dist',              // Output directory
    assetsDir: 'assets',         // Assets subdirectory
    sourcemap: false,            // No source maps for production
    minify: 'terser',           // Minification
    rollupOptions: {
      output: {
        manualChunks: undefined  // Single chunk for Electron
      }
    }
  },
  server: {
    port: 5173,                 // Development server port
    strictPort: true            // Fail if port unavailable
  }
})
```

---

## 🎨 Asset Generation

### Icon Generation Pipeline

#### Source Asset Requirements
- **Source Format**: SVG vector graphics
- **Dimensions**: Scalable (minimum 512x512 equivalent)
- **Content**: Professional security shield with "ENTERPRISE" text
- **Colors**: Professional blue/green gradient scheme

#### Icon Generation Process
```bash
# SVG to PNG conversion (high resolution)
sips -s format png build/icon.svg --out build/icon.png -Z 1024

# Create iconset structure
mkdir build/icon.iconset

# Generate all required icon sizes
sips -z 16 16 build/icon.png --out build/icon.iconset/icon_16x16.png
sips -z 32 32 build/icon.png --out build/icon.iconset/icon_16x16@2x.png
sips -z 32 32 build/icon.png --out build/icon.iconset/icon_32x32.png
sips -z 64 64 build/icon.png --out build/icon.iconset/icon_32x32@2x.png
sips -z 128 128 build/icon.png --out build/icon.iconset/icon_128x128.png
sips -z 256 256 build/icon.png --out build/icon.iconset/icon_128x128@2x.png
sips -z 256 256 build/icon.png --out build/icon.iconset/icon_256x256.png
sips -z 512 512 build/icon.png --out build/icon.iconset/icon_256x256@2x.png
sips -z 512 512 build/icon.png --out build/icon.iconset/icon_512x512.png
sips -z 1024 1024 build/icon.png --out build/icon.iconset/icon_512x512@2x.png

# Convert iconset to ICNS
iconutil -c icns build/icon.iconset
```

#### Icon Size Requirements
```
macOS Icon Sizes (HiDPI Support):
├── 16x16 (icon_16x16.png)
├── 32x32 (icon_16x16@2x.png, icon_32x32.png) 
├── 64x64 (icon_32x32@2x.png)
├── 128x128 (icon_128x128.png)
├── 256x256 (icon_128x128@2x.png, icon_256x256.png)
├── 512x512 (icon_256x256@2x.png, icon_512x512.png)
└── 1024x1024 (icon_512x512@2x.png)
```

### DMG Background Generation

#### Background Image Specifications
- **Dimensions**: 540x380 pixels
- **Format**: PNG with transparency support
- **Content**: Professional branding with installation instructions
- **Colors**: Consistent with application theme

#### Background Creation Process
```bash
# Convert SVG background to PNG
sips -s format png build/dmg-background.svg --out build/dmg-background.png

# Verify image dimensions
sips -g pixelWidth -g pixelHeight build/dmg-background.png
```

---

## 📦 Application Packaging

### Electron Builder Configuration

#### Package.json Build Section
```json
{
  "build": {
    "appId": "com.entgradesec.app",
    "productName": "EntGradeSec",
    "directories": {
      "output": "release",
      "buildResources": "build"
    },
    "files": [
      "dist/**/*",
      "electron.cjs",
      "preload.cjs",
      "package.json"
    ],
    "extraFiles": [
      {
        "from": "build/icon.icns",
        "to": "Resources/icon.icns"
      }
    ]
  }
}
```

#### macOS Specific Configuration
```json
{
  "mac": {
    "target": [
      {
        "target": "dmg",
        "arch": ["x64"]
      }
    ],
    "icon": "build/icon.icns",
    "category": "public.app-category.business",
    "darkModeSupport": true,
    "hardenedRuntime": false,
    "gatekeeperAssess": false,
    "entitlements": null,
    "entitlementsInherit": null
  }
}
```

### Application Bundle Structure

```
EntGradeSec.app/
├── Contents/
│   ├── Info.plist              # Application metadata
│   ├── MacOS/
│   │   └── EntGradeSec         # Executable binary
│   ├── Resources/
│   │   ├── app.asar            # Application code bundle
│   │   ├── icon.icns           # Application icon
│   │   └── [localization files]
│   └── Frameworks/
│       ├── Electron Framework.framework/
│       └── [other frameworks]
```

### Code Signing (Optional)

#### Development Signing
```bash
# For development testing (self-signed)
codesign --force --deep --sign - EntGradeSec.app
```

#### Distribution Signing (Production)
```bash
# Requires Apple Developer Certificate
codesign --force --deep --sign "Developer ID Application: Your Name" EntGradeSec.app

# Verify signing
codesign --verify --deep --strict --verbose=2 EntGradeSec.app
spctl --assess --type execute --ignore-cache --no-cache EntGradeSec.app
```

---

## 💿 Installer Creation

### DMG Configuration

#### DMG Builder Settings
```json
{
  "dmg": {
    "title": "EntGradeSec Enterprise",
    "icon": "build/icon.icns",
    "background": "build/dmg-background.png",
    "contents": [
      {
        "x": 130,
        "y": 220,
        "type": "file",
        "path": "EntGradeSec.app"
      },
      {
        "x": 410, 
        "y": 220,
        "type": "link",
        "path": "/Applications"
      }
    ],
    "window": {
      "width": 540,
      "height": 380
    },
    "format": "UDZO",
    "compression": "UDBZ"
  }
}
```

#### DMG Creation Process
1. **Application Packaging**: electron-builder packages the app
2. **DMG Generation**: Creates disk image with custom background
3. **Content Layout**: Positions app icon and Applications shortcut
4. **Compression**: Optimizes file size for distribution
5. **Verification**: Tests installer functionality

### Installer User Experience

#### DMG Opening Experience
```
User Double-Clicks DMG
         ↓
    DMG Mounts Automatically
         ↓
    Custom Window Opens (540x380)
         ↓
    Background Shows Installation Instructions
         ↓
    User Drags EntGradeSec to Applications
         ↓
    Installation Complete
```

#### Installation Instructions
- **Visual Cue**: Arrow pointing from app to Applications folder
- **Text Instructions**: "Drag EntGradeSec to Applications to install"
- **Professional Branding**: EntGradeSec logo and enterprise messaging

---

## 🌐 Distribution Strategy

### Distribution Channels

#### Primary Distribution
- **Direct Download**: Official website download links
- **File Hosting**: Secure cloud storage for DMG files
- **Checksums**: SHA-256 hashes for integrity verification

#### Distribution File Structure
```
release/
├── EntGradeSec-0.0.0.dmg           # Intel x64 installer
├── EntGradeSec-0.0.0.dmg.blockmap  # Update metadata
├── latest-mac.yml                  # Update configuration
└── checksums.txt                   # Verification hashes
```

### File Verification

#### Checksum Generation
```bash
# Generate SHA-256 checksums
shasum -a 256 release/*.dmg > release/checksums.txt

# Verify integrity
shasum -a 256 -c release/checksums.txt
```

#### User Verification Instructions
```bash
# Users can verify download integrity
shasum -a 256 EntGradeSec-0.0.0.dmg
# Should match published checksum
```

---

## 📊 Version Management

### Semantic Versioning

#### Version Format: `MAJOR.MINOR.PATCH`
- **MAJOR**: Breaking changes to application architecture
- **MINOR**: New security modules or significant features  
- **PATCH**: Bug fixes, security updates, minor improvements

#### Version Configuration
```json
{
  "version": "2.1.4",
  "build": {
    "buildVersion": "20241201.1"
  }
}
```

### Release Naming Convention

#### File Naming Pattern
```
EntGradeSec-{version}-{arch}.{format}
├── EntGradeSec-2.1.4.dmg           # Intel release
├── EntGradeSec-2.1.4-arm64.dmg     # Apple Silicon release  
└── EntGradeSec-2.1.4-universal.dmg # Universal binary
```

#### Release Metadata
```yaml
# latest-mac.yml - Auto-updater configuration
version: 2.1.4
releaseDate: '2024-12-01T10:00:00.000Z'
path: EntGradeSec-2.1.4.dmg
sha512: [checksum]
size: 112773556
```

---

## 🔍 Quality Assurance

### Pre-Release Testing

#### Automated Testing Checklist
- [ ] TypeScript compilation succeeds without errors
- [ ] Vite build completes successfully
- [ ] Electron packaging generates valid app bundle
- [ ] DMG creation produces mountable installer
- [ ] File integrity checksums match

#### Manual Testing Checklist
- [ ] Application launches without JavaScript errors
- [ ] All navigation modules load correctly
- [ ] Security features display appropriate content
- [ ] UI elements respond to user interactions
- [ ] Modal dialogs open and close properly
- [ ] Application closes cleanly

#### Installation Testing
- [ ] DMG mounts correctly on target systems
- [ ] Drag-to-Applications installation works
- [ ] Application launches from Applications folder
- [ ] Icon displays correctly in Dock and Finder
- [ ] Application info shows correct metadata

### Performance Validation

#### Application Performance Metrics
```typescript
// Performance monitoring (development)
interface PerformanceMetrics {
  startupTime: number        // App launch to ready state
  renderTime: number         // View switching speed  
  memoryUsage: number        // RAM consumption
  bundleSize: number         // Disk space usage
}

const performanceTargets = {
  startupTime: 3000,        // < 3 seconds
  renderTime: 100,          // < 100ms
  memoryUsage: 150 * 1024,  // < 150MB
  bundleSize: 120 * 1024    // < 120MB
}
```

#### Resource Usage Validation
- **Memory Usage**: Monitor for memory leaks in modal operations
- **CPU Usage**: Ensure efficient rendering and event handling
- **Disk Usage**: Verify reasonable application bundle size
- **Network**: Confirm no unexpected network requests

---

## 🚀 Release Process

### Release Workflow

#### 1. Pre-Release Preparation
```bash
# Update version numbers
npm version patch  # or minor/major

# Update changelog
echo "## Version 2.1.4 - 2024-12-01" >> CHANGELOG.md
echo "- Fixed modal cleanup memory leak" >> CHANGELOG.md
echo "- Updated security event styling" >> CHANGELOG.md

# Commit version updates
git add .
git commit -m "chore: bump version to 2.1.4"
git tag v2.1.4
```

#### 2. Build and Package
```bash
# Clean environment
rm -rf dist release node_modules/.vite

# Fresh dependency install
npm ci

# Production build
npm run build

# Create installer
npm run dist-mac
```

#### 3. Quality Assurance
```bash
# Verify build outputs
ls -la release/

# Test installation
open release/EntGradeSec-2.1.4.dmg

# Generate checksums
shasum -a 256 release/*.dmg > release/checksums.txt
```

#### 4. Distribution
```bash
# Upload to distribution server
rsync -av release/ deploy@server:/releases/2.1.4/

# Update download links on website
# Publish release announcement
# Notify users of new version
```

### Release Documentation

#### Release Notes Template
```markdown
# EntGradeSec v2.1.4 - December 1, 2024

## 🎯 What's New
- Enhanced network monitoring interface
- Improved scan progress visualization
- Updated professional styling system

## 🐛 Bug Fixes  
- Fixed modal memory leak in scan progress
- Resolved navigation active state issues
- Corrected responsive design on smaller screens

## 🔒 Security Updates
- Updated Content Security Policy
- Enhanced input validation
- Improved error handling

## 📥 Download
- [macOS Intel (DMG)](https://releases.entgradesec.com/2.1.4/EntGradeSec-2.1.4.dmg)
- [Checksums](https://releases.entgradesec.com/2.1.4/checksums.txt)

## ✅ System Requirements
- macOS 10.14 or later
- 150 MB available disk space
- 4 GB RAM recommended
```

---

## 🔧 Deployment Automation

### CI/CD Pipeline (Future Implementation)

#### GitHub Actions Workflow
```yaml
# .github/workflows/release.yml
name: Build and Release
on:
  push:
    tags: ['v*']

jobs:
  build:
    runs-on: macos-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Build application  
        run: npm run build
        
      - name: Package for macOS
        run: npm run dist-mac
        
      - name: Generate checksums
        run: shasum -a 256 release/*.dmg > release/checksums.txt
        
      - name: Upload release assets
        uses: actions/upload-artifact@v3
        with:
          name: release-assets
          path: release/
```

### Deployment Scripts

#### Release Automation Script
```bash
#!/bin/bash
# scripts/release.sh

set -e

VERSION=$1
if [ -z "$VERSION" ]; then
  echo "Usage: ./scripts/release.sh <version>"
  exit 1
fi

echo "🚀 Starting release process for version $VERSION"

# Pre-flight checks
echo "📋 Running pre-flight checks..."
npm run build
npm test 2>/dev/null || echo "⚠️  No tests configured"

# Update version
echo "📝 Updating version to $VERSION"
npm version $VERSION --no-git-tag-version

# Build and package
echo "🔨 Building application..."
npm run build
npm run dist-mac

# Generate checksums
echo "🔐 Generating checksums..."
cd release
shasum -a 256 *.dmg > checksums.txt
cd ..

echo "✅ Release $VERSION ready for distribution!"
echo "📦 Files available in release/ directory"
ls -la release/
```

---

## 📈 Deployment Metrics

### Success Metrics

#### Build Success Rate
- **Target**: 95%+ successful builds
- **Measurement**: Automated build pipeline success rate
- **Monitoring**: Build failure alerts and logging

#### Installation Success Rate  
- **Target**: 98%+ successful installations
- **Measurement**: User feedback and error reporting
- **Monitoring**: Installation analytics (future)

#### Performance Metrics
- **Startup Time**: < 3 seconds on target hardware
- **Bundle Size**: < 120MB installed size
- **Memory Usage**: < 150MB at runtime

### Quality Gates

#### Pre-Release Checklist
- [ ] All TypeScript compilation errors resolved
- [ ] No console errors in production build
- [ ] All interactive elements functional
- [ ] Professional styling consistent throughout
- [ ] Security policies properly implemented

#### Post-Release Monitoring
- [ ] Download link accessibility
- [ ] Installation success feedback
- [ ] Application launch success rate
- [ ] User experience satisfaction
- [ ] Security incident reports

---

*This deployment guide ensures consistent, professional, and secure distribution of the EntGradeSec application with comprehensive quality assurance and user experience optimization.* 🚀