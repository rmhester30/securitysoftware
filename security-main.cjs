const fs = require('fs');
const path = require('path');
const chokidar = require('chokidar');
const { EventEmitter } = require('events');
const os = require('os');
const { randomUUID } = require('crypto');

class RansomwareProtectionService extends EventEmitter {
  constructor(quarantineDirectory = './quarantine') {
    super();
    this.watchers = new Map();
    this.threatLog = [];
    this.quarantineDir = path.resolve(quarantineDirectory);
    this.protectionStatus = {
      realTimeScanning: false,
      behaviorMonitoring: true,
      networkTrafficAnalysis: false,
      backupProtection: false,
      processInjectionDetection: false,
      cryptolockerPrevention: false
    };
    
    this.suspiciousExtensions = new Set([
      '.encrypt', '.locked', '.crypto', '.encrypted', '.vault', '.onion',
      '.wannacry', '.petya', '.cerber', '.locky', '.dharma', '.ryuk',
      '.lockbit', '.conti', '.maze', '.revil', '.sodinokibi'
    ]);
    
    this.suspiciousPatterns = [
      /\.[\w]{2,8}\.encrypted$/,
      /\.[\w]{2,8}\.locked$/,
      /\.[\w]{2,8}\.crypto$/,
      /HOW_TO_DECRYPT/i,
      /DECRYPT_INSTRUCTION/i,
      /RANSOM_NOTE/i,
      /YOUR_FILES_ARE_ENCRYPTED/i
    ];

    this.rapidFileModificationThreshold = 50;
    this.recentFileModifications = new Map();
    this.canaries = new Set();
    this.lastBurst = new Map();
    this.readyWatchers = new Set();
    this.monitoringErrors = new Map();
    this.startedAt = null;
    this.policy = { mode: 'monitor', automaticContainment: false };
    
    this.ensureQuarantineDirectory();
  }

  registerCanary(filePath) { this.canaries.add(path.resolve(filePath)); }
  unregisterCanary(filePath) { this.canaries.delete(path.resolve(filePath)); }

  ensureQuarantineDirectory() {
    if (!fs.existsSync(this.quarantineDir)) {
      fs.mkdirSync(this.quarantineDir, { recursive: true });
    }
  }

  startProtection(watchPaths = [os.homedir()]) {
    if (!this.startedAt) this.startedAt = Date.now();
    watchPaths.forEach(watchPath => {
      if (this.watchers.has(watchPath)) {
        return;
      }

      const watcher = chokidar.watch(watchPath, {
        ignored: [
          /(^|[\/\\])\../, 
          /node_modules/,
          this.quarantineDir,
          /\.git/,
          /\.vscode/,
          /\.idea/
        ],
        persistent: true,
        ignoreInitial: true,
        followSymlinks: false,
        depth: 5 
      });

      watcher
        .on('add', (filePath) => this.handleFileEvent(filePath, 'add'))
        .on('change', (filePath) => this.handleFileEvent(filePath, 'change'))
        .on('unlink', (filePath) => this.handleFileEvent(filePath, 'unlink'))
        .on('ready', () => {
          if (this.watchers.get(watchPath) !== watcher) return;
          this.readyWatchers.add(watchPath);
          this.protectionStatus.realTimeScanning = this.readyWatchers.size === this.watchers.size && this.monitoringErrors.size === 0;
          this.emit('monitoring-state-changed');
        })
        .on('error', error => {
          if (this.watchers.get(watchPath) !== watcher) return;
          this.readyWatchers.delete(watchPath);
          this.monitoringErrors.set(watchPath, String(error));
          this.protectionStatus.realTimeScanning = false;
          this.emit('monitoring-error', { watchPath, error: String(error) });
        });

      this.watchers.set(watchPath, watcher);
      this.protectionStatus.realTimeScanning = false;
    });

    this.emit('protection-started', { watchPaths });
  }

  stopProtection() {
    this.watchers.forEach((watcher) => {
      watcher.close();
    });
    this.watchers.clear();
    this.readyWatchers.clear();
    this.monitoringErrors.clear();
    this.startedAt = null;
    this.recentFileModifications.clear();
    this.lastBurst.clear();
    this.protectionStatus.realTimeScanning = false;
    this.emit('protection-stopped');
  }

  async handleFileEvent(filePath, eventType) {
    const timestamp = new Date();
    
    try {
      this.trackFileModification(filePath, timestamp);
      if (this.canaries.has(path.resolve(filePath))) {
        this.reportThreat({ id: randomUUID(), name: 'Ransomware canary changed', severity: 'critical', status: 'detected', detection: 'Behavioral Canary', timestamp: timestamp.toISOString(), source: filePath, confidence: 80, actions: ['Investigate originating process', 'Review authorized containment'], filePath });
      }
      
      if (eventType === 'unlink') {
        return;
      }

      const stats = await fs.promises.stat(filePath).catch(() => null);
      if (!stats || !stats.isFile()) {
        return;
      }

      const fileEvent = {
        path: filePath,
        event: eventType,
        timestamp,
        size: stats.size
      };

      const threats = await this.analyzeFile(filePath, fileEvent);
      
      if (threats.length > 0) {
        threats.forEach(threat => {
          this.reportThreat(threat); // Observe only; never remove user data based on file heuristics.
        });
      }

    } catch (error) {
      console.error('Error handling file event:', error);
    }
  }

  trackFileModification(filePath, timestamp) {
    const directory = path.dirname(path.resolve(filePath))
    const now = timestamp.getTime()
    const cutoff = now - 60_000
    // Bound state and expire inactive directories.
    for (const [dir, files] of this.recentFileModifications) {
      for (const [file, time] of files) if (time <= cutoff) files.delete(file)
      if (!files.size) { this.recentFileModifications.delete(dir); this.lastBurst.delete(dir) }
    }
    if (!this.recentFileModifications.has(directory) && this.recentFileModifications.size >= 1024) {
      const oldest = this.recentFileModifications.keys().next().value
      if (oldest !== undefined) { this.recentFileModifications.delete(oldest); this.lastBurst.delete(oldest) }
    }
    const files = this.recentFileModifications.get(directory) ?? new Map<string, number>()
    files.set(path.resolve(filePath), now)
    if (files.size > 256) {
      const oldest = files.keys().next().value
      if (oldest !== undefined) files.delete(oldest)
    }
    this.recentFileModifications.set(directory, files)
    if (files.size >= this.rapidFileModificationThreshold && now - (this.lastBurst.get(directory) ?? -Infinity) >= 60_000) {
      this.lastBurst.set(directory, now)
      this.reportThreat({
        id: randomUUID(), name: 'Rapid distinct file modifications', severity: 'high',
        status: 'detected', detection: 'Behavioral Analysis', timestamp: timestamp.toISOString(),
        source: directory, confidence: 60, actions: ['Investigate file activity', 'Correlate endpoint process telemetry']
      })
    }
  }

  async analyzeFile(filePath, fileEvent) {
    const threats = [];
    const fileName = path.basename(filePath);
    const fileExt = path.extname(filePath).toLowerCase();

    if (this.suspiciousExtensions.has(fileExt)) {
      threats.push({
        id: randomUUID(),
        name: 'Suspicious File Extension',
        severity: 'high',
        status: 'detected',
        detection: 'Signature Analysis',
        timestamp: fileEvent.timestamp.toISOString(),
        source: filePath,
        confidence: 60,
        actions: ['File Flagged'],
        filePath
      });
    }

    const matchesPattern = this.suspiciousPatterns.some(pattern => pattern.test(fileName));
    if (matchesPattern) {
      threats.push({
        id: randomUUID(),
        name: 'Ransomware File Pattern',
        severity: 'critical',
        status: 'detected',
        detection: 'Heuristic Analysis',
        timestamp: fileEvent.timestamp.toISOString(),
        source: filePath,
        confidence: 65,
        actions: ['Review suspicious filename'],
        filePath
      });
    }

    return threats;
  }

  reportThreat(threat) {
    this.threatLog.push(threat);
    if (this.threatLog.length > 10000) this.threatLog.shift();
    this.emit('threat-detected', threat);
  }

  getThreatLog() {
    return [...this.threatLog];
  }

  getProtectionStatus() {
    return { ...this.protectionStatus };
  }

  getContainmentPlan(threatId) {
    const threat = this.threatLog.find(item => item.id === threatId);
    if (!threat) return null;
    return {
      threatId, mode: this.policy.mode, status: 'review-required',
      executable: false, reason: 'Filesystem alerts do not identify the responsible process or establish enforcement authorization.',
      steps: ['Preserve incident evidence', 'Verify responsible process and endpoint using trusted EDR telemetry', 'Review affected assets and business dependencies', 'Authorize containment through an authenticated security control', 'Verify outcome and recovery readiness']
    };
  }

  getRealtimeStats() {
    const threatLog = this.getThreatLog();
    const recentThreats = threatLog.filter(threat => {
      const threatTime = new Date(threat.timestamp).getTime();
      const fiveMinutesAgo = Date.now() - (5 * 60 * 1000);
      return threatTime > fiveMinutesAgo;
    });

    const engines = {
      behavioral: { 
        status: this.protectionStatus.realTimeScanning ? 'active' : 'inactive', 
        threats: threatLog.filter(t => t.detection.includes('Behavioral')).length, 
        accuracy: null, 
        lastUpdate: 'Not benchmarked' 
      },
      signature: { 
        status: this.protectionStatus.realTimeScanning ? 'active' : 'inactive', 
        threats: threatLog.filter(t => t.detection.includes('Signature')).length, 
        accuracy: null, 
        lastUpdate: 'Not benchmarked' 
      },
      heuristic: { 
        status: this.protectionStatus.realTimeScanning ? 'active' : 'inactive', 
        threats: threatLog.filter(t => t.detection.includes('Heuristic')).length, 
        accuracy: null, 
        lastUpdate: 'Not benchmarked' 
      },
      aiMl: { 
        status: 'not implemented', 
        threats: threatLog.filter(t => t.detection.includes('AI') || t.detection.includes('ML')).length, 
        accuracy: null, 
        lastUpdate: 'Not benchmarked' 
      },
      honeypot: { 
        status: this.canaries.size && this.protectionStatus.realTimeScanning ? 'active' : 'inactive', 
        threats: threatLog.filter(t => t.detection === 'Behavioral Canary').length, 
        accuracy: null, 
        lastUpdate: 'Not benchmarked' 
      }
    };

    return {
      engines,
      activeThreats: recentThreats,
      monitor: { mode: this.policy.mode, watchedPaths: [...this.watchers.keys()], readyPaths: [...this.readyWatchers], canaryCount: this.canaries.size, errors: [...this.monitoringErrors.values()], automaticContainment: false },
      protectionStatus: {
        ...this.protectionStatus,
        isActive: this.watchers.size > 0,
        uptime: this.startedAt ? Date.now() - this.startedAt : 0
      }
    };
  }

  destroy() {
    this.stopProtection();
    this.removeAllListeners();
  }
}

module.exports = { RansomwareProtectionService };