# Building Windows .exe Installer with GitHub Actions

## Overview

Since Wine doesn't work on Apple Silicon Macs, we've set up GitHub Actions to automatically build the Windows installer in the cloud using a real Windows machine.

## How It Works

The workflow (`.github/workflows/build-installers.yml`) will:
1. Build on a real Windows machine (GitHub-provided)
2. Create `EntGradeSec Setup 0.0.0.exe` installer
3. Also rebuild macOS installers for consistency
4. Upload all installers as downloadable artifacts
5. Optionally create a GitHub Release with all files

## Method 1: Manual Trigger (Quick, No Tags)

This is the fastest way to get your Windows .exe installer NOW.

### Steps:

1. **Push this workflow to GitHub**:
   ```bash
   git add .github/workflows/build-installers.yml
   git commit -m "Add GitHub Actions workflow for Windows installer"
   git push origin main
   ```

2. **Go to GitHub Actions**:
   - Open your repository on GitHub
   - Click "Actions" tab
   - Click "Build Installers" workflow
   - Click "Run workflow" button (top right)
   - Click the green "Run workflow" button in the dropdown
   - Wait 5-10 minutes for build to complete

3. **Download Your Installers**:
   - Click on the completed workflow run
   - Scroll to "Artifacts" section at bottom
   - Download `windows-installer.zip` - Contains your .exe!
   - Download `macos-installers.zip` - Updated DMG files

## Method 2: Create a Release Tag (Professional)

This creates a proper GitHub Release with all installers attached.

### Steps:

1. **Update version in package.json**:
   ```bash
   # Edit package.json, change "version": "0.0.0" to "0.0.1"
   npm version 0.0.1 --no-git-tag-version
   ```

2. **Commit and create tag**:
   ```bash
   git add package.json
   git commit -m "Bump version to 0.0.1"
   git tag v0.0.1
   git push origin main
   git push origin v0.0.1
   ```

3. **GitHub automatically builds**:
   - GitHub Actions detects the tag
   - Builds Windows and macOS installers
   - Creates a GitHub Release at: `https://github.com/yourname/securitysoftware/releases/tag/v0.0.1`
   - Uploads all installers to the release

4. **Download or share**:
   - Go to Releases page
   - Download installers for yourself
   - Or share the release URL with users

## What You'll Get

After the workflow completes, you'll have:

### Windows
- `EntGradeSec Setup 0.0.0.exe` (~120 MB) - Full installer with wizard
- `EntGradeSec-0.0.0-win.zip` (~123 MB) - Portable version

### macOS
- `EntGradeSec-0.0.0.dmg` (108 MB) - Intel Macs
- `EntGradeSec-0.0.0-arm64.dmg` (110 MB) - Apple Silicon

### Bonus
- `checksums.txt` - SHA256 checksums for security verification

## First Time Setup

Before running the workflow, make sure your GitHub repository exists:

```bash
# If you haven't pushed to GitHub yet:
git remote add origin https://github.com/yourusername/securitysoftware.git
git push -u origin main
```

## Troubleshooting

### "No such repository" error
Make sure you've created the repository on GitHub and pushed your code.

### Build fails
Check the Actions logs on GitHub. Common issues:
- Missing dependencies (we use `npm ci`)
- Build errors (same errors you'd see locally)

### Can't find the exe
Look in the "Artifacts" section at the bottom of the workflow run page.

## Time Estimates

- **Manual trigger**: 5-10 minutes to build
- **Tag-based release**: 5-10 minutes + time to create tag
- **Download**: 1-2 minutes depending on your internet

## Cost

GitHub Actions is FREE for public repositories!
For private repos: 2,000 minutes/month free (each build uses ~10 minutes)

## Next Steps After You Have the .exe

1. Test the installer on a real Windows machine
2. Verify it installs correctly
3. Test the installed application works
4. Distribute to users via:
   - GitHub Releases (easiest)
   - Your own website
   - Download server

## Quick Start Command

Get your Windows .exe in 10 minutes:

```bash
# 1. Commit the workflow
git add .github/workflows/build-installers.yml BUILD_INSTALLERS.md
git commit -m "Add automated Windows installer build"
git push origin main

# 2. Go to GitHub.com > Your Repo > Actions > Build Installers > Run workflow
# 3. Wait 10 minutes
# 4. Download from Artifacts section
```

That's it! You'll have your `EntGradeSec Setup 0.0.0.exe` ready to distribute!
