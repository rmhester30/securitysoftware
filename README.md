# EntGradeSec – Enterprise Security Software

EntGradeSec is an Electron-based enterprise security application that provides AI-powered threat detection, multi-factor authentication, and advanced encryption capabilities.

---

## 📥 Download

### Option 1: Download Pre-Built Installers (Recommended)

Pre-built installers are automatically generated via GitHub Actions and attached to each [GitHub Release](../../releases).

| Platform | File | Notes |
|----------|------|-------|
| macOS (Intel) | `EntGradeSec-x.x.x.dmg` | macOS 10.13+ |
| macOS (Apple Silicon) | `EntGradeSec-x.x.x-arm64.dmg` | macOS 11.0+ |
| Windows | `EntGradeSec Setup x.x.x.exe` | Windows 10+ (x64) |

To build installers yourself, see the [Build Installers](#build-installers) section below.

### Option 2: Download Source Code

**Clone with Git:**
```bash
git clone https://github.com/rmhester30/securitysoftware.git
cd securitysoftware
```

**Download ZIP:**  
Click **Code → Download ZIP** on the [repository homepage](../../) and extract the archive.

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) ^20.19.0 or >=22.12.0
- [npm](https://www.npmjs.com/) v8 or later

### Install Dependencies

```bash
npm install
```

### Configure Environment

Copy the example environment file and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env` with your authentication provider details (Auth0, Okta, or Active Directory).

### Run in Development Mode

```bash
npm run electron-dev
```

### Build the Web Assets

```bash
npm run build
```

### Run the Electron App

```bash
npm run electron
```

---

## 🏗️ Build Installers

To produce distributable installer files, use the platform-specific commands below.

> **Note:** Build the installer on the platform you are targeting (e.g., build the Windows installer on a Windows machine).

```bash
# macOS
npm run dist-mac

# Windows
npm run dist-win

# Linux
npm run dist
```

Alternatively, trigger the **Build Installers** GitHub Actions workflow from the **Actions** tab to build in the cloud.  
See [BUILD_INSTALLERS.md](BUILD_INSTALLERS.md) for step-by-step instructions.

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Unit tests only
npm run test:unit

# Authentication tests
npm run test:auth

# AI module tests
npm run test:ai

# Security tests
npm run test:security

# Tests with coverage report
npm run test:coverage
```

---

## 🔐 Authentication Setup

The application supports the following authentication providers:

| Provider | Environment Variables |
|----------|-----------------------|
| Auth0 | `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET` |
| Okta | `OKTA_DOMAIN`, `OKTA_CLIENT_ID`, `OKTA_CLIENT_SECRET` |
| Active Directory | `AD_DOMAIN`, `AD_URL`, `AD_USERNAME`, `AD_PASSWORD` |

See [.env.example](.env.example) for all available configuration options.

> ⚠️ **Important:** If using local authentication, change the default `admin` / `admin123` credentials immediately after first launch.

---

## 📁 Project Structure

```
securitysoftware/
├── src/
│   ├── ai/          # AI threat detection modules
│   ├── auth/        # Authentication providers
│   └── security/    # Core security features
├── tests/           # Unit, integration, and security tests
├── electron.cjs     # Electron main process
├── preload.cjs      # Electron preload script
└── vite.config.ts   # Vite build configuration
```

---

## 🔒 Security

- Run `npm audit --production` to check for known dependency vulnerabilities.
- See [SECURITY-AUDIT.md](SECURITY-AUDIT.md) for the full security audit report.

---

## 📚 Additional Documentation

| Document | Description |
|----------|-------------|
| [QUICK_START.md](QUICK_START.md) | Quick start and recent fixes summary |
| [BUILD_INSTALLERS.md](BUILD_INSTALLERS.md) | How to build platform installers |
| [DISTRIBUTION_PACKAGE.md](DISTRIBUTION_PACKAGE.md) | Distribution and release guide |
| [DEPLOYMENT_READY.md](DEPLOYMENT_READY.md) | Deployment readiness checklist |

---

## 📄 License

See the repository for license information.
