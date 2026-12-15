import * as fs from 'fs'
import * as path from 'path'
import chokidar from 'chokidar'
import { EventEmitter } from 'events'
import { randomUUID } from 'crypto'

export interface ThreatEvent {
  id: string
  name: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  status: 'detected' | 'blocked' | 'investigating' | 'quarantined' | 'contained'
  detection: string
  timestamp: string
  source: string
  confidence: number
  actions: string[]
  filePath?: string
}

export interface FileSystemEvent {
  path: string
  event: 'add' | 'change' | 'unlink'
  timestamp: Date
  size?: number
  hash?: string
}

export interface ProtectionStatus {
  realTimeScanning: boolean
  behaviorMonitoring: boolean
  networkTrafficAnalysis: boolean
  backupProtection: boolean
  processInjectionDetection: boolean
  cryptolockerPrevention: boolean
}

export class RansomwareProtectionService extends EventEmitter {
  private watchers: Map<string, any> = new Map()
  private threatLog: ThreatEvent[] = []
  private quarantineDir: string
  private protectionStatus: ProtectionStatus = {
    realTimeScanning: false,
    behaviorMonitoring: true,
    networkTrafficAnalysis: false,
    backupProtection: false,
    processInjectionDetection: false,
    cryptolockerPrevention: false
  }
  
  private suspiciousExtensions = new Set([
    '.encrypt', '.locked', '.crypto', '.encrypted', '.vault', '.onion',
    '.wannacry', '.petya', '.cerber', '.locky', '.dharma', '.ryuk',
    '.lockbit', '.conti', '.maze', '.revil', '.sodinokibi'
  ])
  
  private suspiciousPatterns = [
    /\.[\w]{2,8}\.encrypted$/,
    /\.[\w]{2,8}\.locked$/,
    /\.[\w]{2,8}\.crypto$/,
    /HOW_TO_DECRYPT/i,
    /DECRYPT_INSTRUCTION/i,
    /RANSOM_NOTE/i,
    /YOUR_FILES_ARE_ENCRYPTED/i
  ]

  private rapidFileModificationThreshold = 50 // files per minute
  private recentFileModifications = new Map<string, Map<string, number>>()
  private canaries = new Set<string>()
  private lastBurst = new Map<string, number>()

  /** Register an existing, dedicated decoy file; never creates or modifies user files. */
  public registerCanary(filePath: string): void {
    this.canaries.add(path.resolve(filePath))
  }

  public unregisterCanary(filePath: string): void {
    this.canaries.delete(path.resolve(filePath))
  }

  constructor(quarantineDirectory: string = './quarantine') {
    super()
    this.quarantineDir = path.resolve(quarantineDirectory)
    this.ensureQuarantineDirectory()
  }

  private ensureQuarantineDirectory(): void {
    if (!fs.existsSync(this.quarantineDir)) {
      fs.mkdirSync(this.quarantineDir, { recursive: true })
    }
  }

  public startProtection(watchPaths: string[] = [process.env.HOME || '/']): void {
    watchPaths.forEach(watchPath => {
      if (this.watchers.has(watchPath)) {
        return // Already watching this path
      }

      const watcher = chokidar.watch(watchPath, {
        ignored: [
          /(^|\/)\./, // ignore dotfiles (start of path or after slash)
          /node_modules/,
          this.quarantineDir,
          /\.git/,
          /\.vscode/,
          /\.idea/
        ],
        persistent: true,
        ignoreInitial: true,
        followSymlinks: false,
        depth: 10 // Limit recursion depth for performance
      })

      watcher
        .on('add', (filePath) => this.handleFileEvent(filePath, 'add'))
        .on('change', (filePath) => this.handleFileEvent(filePath, 'change'))
        .on('unlink', (filePath) => this.handleFileEvent(filePath, 'unlink'))
        .on('ready', () => { if (this.watchers.get(watchPath) === watcher) this.protectionStatus.realTimeScanning = true })
        .on('error', (error) => {
          this.protectionStatus.realTimeScanning = false
          this.emit('monitoring-error', { watchPath, error: String(error) })
        })

      this.watchers.set(watchPath, watcher)
    })

    this.protectionStatus.realTimeScanning = false
    this.emit('protection-started', { watchPaths })
  }

  public stopProtection(): void {
    this.watchers.forEach((watcher) => {
      watcher.close()
    })
    this.watchers.clear()
    this.recentFileModifications.clear()
    this.lastBurst.clear()
    this.protectionStatus.realTimeScanning = false
    this.emit('protection-stopped')
  }

  private async handleFileEvent(filePath: string, eventType: 'add' | 'change' | 'unlink'): Promise<void> {
    const timestamp = new Date()
    
    try {
      // Track rapid file modifications for behavioral analysis
      if (!this.protectionStatus.behaviorMonitoring) return
      this.trackFileModification(filePath, timestamp)
      if (this.canaries.has(path.resolve(filePath))) {
        this.reportThreat({ id: randomUUID(), name: 'Ransomware canary changed', severity: 'critical', status: 'detected', detection: 'Behavioral Canary', timestamp: timestamp.toISOString(), source: filePath, confidence: 80, actions: ['Investigate originating process', 'Review authorized containment'], filePath })
      }
      
      // Skip if file no longer exists (for unlink events)
      if (eventType === 'unlink') {
        return
      }

      const stats = await fs.promises.stat(filePath).catch(() => null)
      if (!stats || !stats.isFile()) {
        return
      }

      const fileEvent: FileSystemEvent = {
        path: filePath,
        event: eventType,
        timestamp,
        size: stats.size
      }

      // Perform threat analysis
      const threats = await this.analyzeFile(filePath, fileEvent)
      
      if (threats.length > 0) {
        threats.forEach(threat => {
          this.reportThreat(threat)
          // Filesystem notifications do not establish process identity or authorization.
          // Never remove or quarantine user data based on these heuristics.
        })
      }

    } catch (error) {
      console.error('Error handling file event:', error)
    }
  }

  private trackFileModification(filePath: string, timestamp: Date): void {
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

  private async analyzeFile(filePath: string, fileEvent: FileSystemEvent): Promise<ThreatEvent[]> {
    const threats: ThreatEvent[] = []
    const fileName = path.basename(filePath)
    const fileExt = path.extname(filePath).toLowerCase()

    // 1. Extension-based detection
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
      })
    }

    // 2. Pattern-based detection
    const matchesPattern = this.suspiciousPatterns.some(pattern => pattern.test(fileName))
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
      })
    }

    // 3. Content-based analysis for text files
    if (this.isTextFile(fileExt) && fileEvent.size !== undefined && fileEvent.size <= 65536) {
      try {
        const content = await fs.promises.readFile(filePath, 'utf8')
        if (this.containsRansomwareContent(content)) {
          threats.push({
            id: randomUUID(),
            name: 'Ransom Note Detected',
            severity: 'critical',
            status: 'detected',
            detection: 'Content Analysis',
            timestamp: fileEvent.timestamp.toISOString(),
            source: filePath,
            confidence: 65,
            actions: ['Review suspected ransom note'],
            filePath
          })
        }
      } catch (error) {
        // File might be locked or inaccessible
      }
    }

    // 4. File entropy analysis for binary files
    if (fileEvent.size && fileEvent.size > 0 && fileEvent.size < 10 * 1024 * 1024) { // Max 10MB
      try {
        const entropy = await this.calculateFileEntropy(filePath)
        if (entropy > 7.5) { // High entropy suggests encryption
          threats.push({
            id: randomUUID(),
            name: 'High Entropy File (Possibly Encrypted)',
            severity: 'medium',
            status: 'investigating',
            detection: 'Entropy Analysis',
            timestamp: fileEvent.timestamp.toISOString(),
            source: filePath,
            confidence: 30,
            actions: ['File Analyzed'],
            filePath
          })
        }
      } catch (error) {
        // Handle entropy calculation errors
      }
    }

    return threats
  }

  private isTextFile(extension: string): boolean {
    const textExtensions = ['.txt', '.md', '.html', '.htm', '.xml', '.json', '.log', '.readme']
    return textExtensions.includes(extension)
  }

  private containsRansomwareContent(content: string): boolean {
    const ransomwareKeywords = [
      'your files have been encrypted',
      'bitcoin',
      'cryptocurrency',
      'ransom',
      'decrypt',
      'payment',
      'tor browser',
      'onion address',
      'personal id',
      'deadline'
    ]

    const lowerContent = content.toLowerCase()
    const keywordCount = ransomwareKeywords.filter(keyword => 
      lowerContent.includes(keyword)
    ).length

    return lowerContent.includes('your files have been encrypted') && keywordCount >= 3
  }

  private async calculateFileEntropy(filePath: string): Promise<number> {
    const buffer = await fs.promises.readFile(filePath)
    const frequency: { [key: number]: number } = {}
    
    // Count byte frequencies
    for (const byte of buffer) {
      frequency[byte] = (frequency[byte] || 0) + 1
    }
    
    // Calculate entropy
    let entropy = 0
    const length = buffer.length
    
    for (const count of Object.values(frequency)) {
      const probability = count / length
      entropy -= probability * Math.log2(probability)
    }
    
    return entropy
  }

  private reportThreat(threat: ThreatEvent): void {
    this.threatLog.push(threat)
    if (this.threatLog.length > 10000) this.threatLog.shift()
    this.emit('threat-detected', threat)
  }

  public getThreatLog(): ThreatEvent[] {
    return [...this.threatLog]
  }

  public getProtectionStatus(): ProtectionStatus {
    return { ...this.protectionStatus }
  }

  public updateProtectionStatus(updates: Partial<ProtectionStatus>): void {
    // Unsupported capabilities must not be advertised as active.
    if (typeof updates.behaviorMonitoring === 'boolean') this.protectionStatus.behaviorMonitoring = updates.behaviorMonitoring
    this.emit('protection-status-updated', this.protectionStatus)
  }

  public getQuarantinedFiles(): string[] {
    try {
      return fs.readdirSync(this.quarantineDir)
    } catch (error) {
      return []
    }
  }

  public async restoreQuarantinedFile(fileName: string, restorePath: string): Promise<boolean> {
    try {
      if (!fileName || fileName !== path.basename(fileName) || fileName === '.' || fileName === '..') return false
      const quarantinePath = path.join(this.quarantineDir, fileName)
      if (!fs.existsSync(quarantinePath) || !(await fs.promises.lstat(quarantinePath)).isFile()) {
        return false
      }
      
      await fs.promises.copyFile(quarantinePath, restorePath, fs.constants.COPYFILE_EXCL)
      await fs.promises.unlink(quarantinePath)
      
      this.emit('file-restored', { fileName, restorePath })
      return true
    } catch (error) {
      console.error('Failed to restore file:', error)
      return false
    }
  }

  public destroy(): void {
    this.stopProtection()
    this.removeAllListeners()
  }
}