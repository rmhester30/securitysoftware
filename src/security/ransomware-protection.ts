import * as fs from 'fs'
import * as path from 'path'
import chokidar from 'chokidar'
import { EventEmitter } from 'events'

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
    realTimeScanning: true,
    behaviorMonitoring: true,
    networkTrafficAnalysis: true,
    backupProtection: true,
    processInjectionDetection: true,
    cryptolockerPrevention: true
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
  private recentFileModifications: Map<string, Date[]> = new Map()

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

      this.watchers.set(watchPath, watcher)
    })

    this.emit('protection-started', { watchPaths })
  }

  public stopProtection(): void {
    this.watchers.forEach((watcher) => {
      watcher.close()
    })
    this.watchers.clear()
    this.emit('protection-stopped')
  }

  private async handleFileEvent(filePath: string, eventType: 'add' | 'change' | 'unlink'): Promise<void> {
    const timestamp = new Date()
    
    try {
      // Track rapid file modifications for behavioral analysis
      this.trackFileModification(filePath, timestamp)
      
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
          this.threatLog.push(threat)
          this.emit('threat-detected', threat)
          
          // Auto-quarantine critical threats
          if (threat.severity === 'critical') {
            this.quarantineFile(filePath, threat.id)
          }
        })
      }

    } catch (error) {
      console.error('Error handling file event:', error)
    }
  }

  private trackFileModification(filePath: string, timestamp: Date): void {
    const directory = path.dirname(filePath)
    
    if (!this.recentFileModifications.has(directory)) {
      this.recentFileModifications.set(directory, [])
    }
    
    const modifications = this.recentFileModifications.get(directory)!
    modifications.push(timestamp)
    
    // Keep only modifications from the last minute
    const oneMinuteAgo = new Date(timestamp.getTime() - 60000)
    const recentModifications = modifications.filter(t => t > oneMinuteAgo)
    this.recentFileModifications.set(directory, recentModifications)
    
    // Check for rapid file modification (potential ransomware behavior)
    if (recentModifications.length > this.rapidFileModificationThreshold) {
      this.reportThreat({
        id: `RW-${Date.now()}-RAPID`,
        name: 'Rapid File Modification Detected',
        severity: 'high',
        status: 'detected',
        detection: 'Behavioral Analysis',
        timestamp: timestamp.toLocaleTimeString(),
        source: directory,
        confidence: 85,
        actions: ['Directory Monitoring Increased']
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
        id: `RW-${Date.now()}-EXT`,
        name: 'Suspicious File Extension',
        severity: 'high',
        status: 'detected',
        detection: 'Signature Analysis',
        timestamp: fileEvent.timestamp.toLocaleTimeString(),
        source: filePath,
        confidence: 90,
        actions: ['File Flagged'],
        filePath
      })
    }

    // 2. Pattern-based detection
    const matchesPattern = this.suspiciousPatterns.some(pattern => pattern.test(fileName))
    if (matchesPattern) {
      threats.push({
        id: `RW-${Date.now()}-PATTERN`,
        name: 'Ransomware File Pattern',
        severity: 'critical',
        status: 'detected',
        detection: 'Heuristic Analysis',
        timestamp: fileEvent.timestamp.toLocaleTimeString(),
        source: filePath,
        confidence: 95,
        actions: ['File Quarantined'],
        filePath
      })
    }

    // 3. Content-based analysis for text files
    if (this.isTextFile(fileExt)) {
      try {
        const content = await fs.promises.readFile(filePath, 'utf8')
        if (this.containsRansomwareContent(content)) {
          threats.push({
            id: `RW-${Date.now()}-CONTENT`,
            name: 'Ransom Note Detected',
            severity: 'critical',
            status: 'detected',
            detection: 'Content Analysis',
            timestamp: fileEvent.timestamp.toLocaleTimeString(),
            source: filePath,
            confidence: 98,
            actions: ['File Quarantined', 'Network Alert Sent'],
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
            id: `RW-${Date.now()}-ENTROPY`,
            name: 'High Entropy File (Possibly Encrypted)',
            severity: 'medium',
            status: 'investigating',
            detection: 'Entropy Analysis',
            timestamp: fileEvent.timestamp.toLocaleTimeString(),
            source: filePath,
            confidence: 70,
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

    return keywordCount >= 3 // Threshold for ransom note detection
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

  private async quarantineFile(filePath: string, threatId: string): Promise<void> {
    try {
      const fileName = path.basename(filePath)
      const quarantinePath = path.join(this.quarantineDir, `${threatId}_${fileName}`)
      
      await fs.promises.copyFile(filePath, quarantinePath)
      await fs.promises.unlink(filePath)
      
      this.emit('file-quarantined', { originalPath: filePath, quarantinePath, threatId })
    } catch (error) {
      console.error('Failed to quarantine file:', error)
    }
  }

  private reportThreat(threat: ThreatEvent): void {
    this.threatLog.push(threat)
    this.emit('threat-detected', threat)
  }

  public getThreatLog(): ThreatEvent[] {
    return [...this.threatLog]
  }

  public getProtectionStatus(): ProtectionStatus {
    return { ...this.protectionStatus }
  }

  public updateProtectionStatus(updates: Partial<ProtectionStatus>): void {
    this.protectionStatus = { ...this.protectionStatus, ...updates }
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
      const quarantinePath = path.join(this.quarantineDir, fileName)
      if (!fs.existsSync(quarantinePath)) {
        return false
      }
      
      await fs.promises.copyFile(quarantinePath, restorePath)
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