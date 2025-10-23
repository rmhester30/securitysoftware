import { EventEmitter } from 'events'
import crypto from 'crypto'

/**
 * Distributed AI Threat Intelligence Network
 *
 * Enables secure, privacy-preserving threat intelligence sharing
 * across multiple EntGradeSec installations worldwide.
 *
 * Features:
 * - Federated learning without exposing raw data
 * - Anonymized threat indicator sharing
 * - Distributed consensus on threat classifications
 * - Real-time global threat feed
 * - Privacy-preserving analytics
 */

export interface ThreatIndicator {
  id: string
  type: 'ip' | 'domain' | 'hash' | 'url' | 'email' | 'pattern' | 'behavior'
  value: string
  category: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  confidence: number
  firstSeen: Date
  lastSeen: Date
  occurrences: number
  sourceCount: number
  tags: string[]
  metadata?: Record<string, any>
}

export interface ThreatReport {
  id: string
  nodeId: string // Anonymous node identifier
  indicators: ThreatIndicator[]
  threatType: string
  timestamp: Date
  geography?: string // Regional info (country level only)
  signature: string // Cryptographic proof of authenticity
}

export interface GlobalThreatIntelligence {
  indicators: ThreatIndicator[]
  emergingThreats: Array<{
    type: string
    trend: 'increasing' | 'stable' | 'decreasing'
    velocity: number
    affectedRegions: string[]
  }>
  threatLandscape: {
    topThreats: string[]
    riskLevel: 'low' | 'medium' | 'high' | 'critical'
    lastUpdated: Date
  }
}

export interface NetworkNode {
  id: string
  publicKey: string
  region: string
  lastSeen: Date
  reputation: number
  contributionScore: number
}

export interface NetworkConfig {
  enabled: boolean
  nodeId?: string
  region?: string
  shareThreats: boolean
  receiveThreats: boolean
  anonymizationLevel: 'full' | 'partial' | 'minimal'
  syncInterval: number // milliseconds
  maxIndicatorsPerSync: number
  federatedLearning: boolean
  privateKey?: string
  publicKey?: string
}

const defaultConfig: NetworkConfig = {
  enabled: true,
  shareThreats: true,
  receiveThreats: true,
  anonymizationLevel: 'full',
  syncInterval: 300000, // 5 minutes
  maxIndicatorsPerSync: 1000,
  federatedLearning: true
}

export class ThreatIntelligenceNetwork extends EventEmitter {
  private config: NetworkConfig
  private localIndicators: Map<string, ThreatIndicator> = new Map()
  private globalIndicators: Map<string, ThreatIndicator> = new Map()
  private knownNodes: Map<string, NetworkNode> = new Map()
  private syncTimer?: NodeJS.Timeout
  private privateKey: string
  private publicKey: string
  private nodeId: string

  constructor(config?: Partial<NetworkConfig>) {
    super()
    this.config = { ...defaultConfig, ...config }

    // Generate cryptographic keys for secure communication
    if (!this.config.privateKey || !this.config.publicKey) {
      const { privateKey, publicKey } = this.generateKeyPair()
      this.privateKey = privateKey
      this.publicKey = publicKey
    } else {
      this.privateKey = this.config.privateKey
      this.publicKey = this.config.publicKey
    }

    // Generate anonymous node ID
    this.nodeId =
      this.config.nodeId || crypto.createHash('sha256').update(this.publicKey).digest('hex').substring(0, 16)

    this.config.region = this.config.region || this.detectRegion()
  }

  /**
   * Start the threat intelligence network
   */
  public async start(): Promise<void> {
    if (!this.config.enabled) {
      this.emit('network-disabled')
      return
    }

    this.emit('starting')

    // Initialize network connection
    await this.connectToNetwork()

    // Start periodic sync
    if (this.config.syncInterval > 0) {
      this.syncTimer = setInterval(() => this.syncWithNetwork(), this.config.syncInterval)
    }

    // Perform initial sync
    await this.syncWithNetwork()

    this.emit('started', {
      nodeId: this.nodeId,
      region: this.config.region
    })
  }

  /**
   * Stop the network
   */
  public stop(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer)
      this.syncTimer = undefined
    }

    this.emit('stopped')
  }

  /**
   * Share a threat indicator with the network
   */
  public async shareIndicator(indicator: Omit<ThreatIndicator, 'id' | 'firstSeen' | 'lastSeen' | 'occurrences' | 'sourceCount'>): Promise<void> {
    if (!this.config.shareThreats) {
      return
    }

    // Anonymize the indicator
    const anonymizedIndicator = this.anonymizeIndicator({
      id: crypto.randomUUID(),
      firstSeen: new Date(),
      lastSeen: new Date(),
      occurrences: 1,
      sourceCount: 1,
      ...indicator
    })

    // Store locally
    this.localIndicators.set(anonymizedIndicator.id, anonymizedIndicator)

    // Share with network
    await this.publishToNetwork(anonymizedIndicator)

    this.emit('indicator-shared', anonymizedIndicator)
  }

  /**
   * Share a complete threat report
   */
  public async shareReport(
    indicators: ThreatIndicator[],
    threatType: string
  ): Promise<void> {
    if (!this.config.shareThreats) {
      return
    }

    const report: ThreatReport = {
      id: crypto.randomUUID(),
      nodeId: this.nodeId,
      indicators: indicators.map(i => this.anonymizeIndicator(i)),
      threatType,
      timestamp: new Date(),
      geography: this.config.anonymizationLevel === 'minimal' ? this.config.region : undefined,
      signature: ''
    }

    // Sign the report
    report.signature = this.signReport(report)

    // Share with network
    await this.publishReportToNetwork(report)

    this.emit('report-shared', report)
  }

  /**
   * Get global threat intelligence
   */
  public async getGlobalIntelligence(): Promise<GlobalThreatIntelligence> {
    const indicators = Array.from(this.globalIndicators.values())

    // Analyze emerging threats
    const emergingThreats = this.analyzeEmergingThreats(indicators)

    // Calculate threat landscape
    const threatLandscape = this.calculateThreatLandscape(indicators)

    return {
      indicators,
      emergingThreats,
      threatLandscape
    }
  }

  /**
   * Query specific indicators
   */
  public queryIndicators(params: {
    type?: ThreatIndicator['type']
    category?: string
    severity?: ThreatIndicator['severity']
    minConfidence?: number
    limit?: number
  }): ThreatIndicator[] {
    let indicators = Array.from(this.globalIndicators.values())

    if (params.type) {
      indicators = indicators.filter(i => i.type === params.type)
    }

    if (params.category) {
      indicators = indicators.filter(i => i.category === params.category)
    }

    if (params.severity) {
      indicators = indicators.filter(i => i.severity === params.severity)
    }

    if (params.minConfidence !== undefined) {
      const minConfidence = params.minConfidence
      indicators = indicators.filter(i => i.confidence >= minConfidence)
    }

    // Sort by confidence and occurrences
    indicators.sort((a, b) => {
      const scoreA = a.confidence * Math.log(a.occurrences + 1)
      const scoreB = b.confidence * Math.log(b.occurrences + 1)
      return scoreB - scoreA
    })

    if (params.limit) {
      indicators = indicators.slice(0, params.limit)
    }

    return indicators
  }

  /**
   * Check if an indicator is known globally
   */
  public async checkIndicator(value: string, type: ThreatIndicator['type']): Promise<ThreatIndicator | null> {
    const hash = this.hashValue(value)

    for (const indicator of this.globalIndicators.values()) {
      if (indicator.type === type && this.hashValue(indicator.value) === hash) {
        return indicator
      }
    }

    return null
  }

  /**
   * Contribute to federated learning
   */
  public async contributeFederatedModel(
    modelUpdates: Record<string, any>
  ): Promise<void> {
    if (!this.config.federatedLearning) {
      return
    }

    // Anonymize and aggregate model updates
    const anonymizedUpdates = this.anonymizeModelUpdates(modelUpdates)

    // Share with network for federated averaging
    await this.publishModelUpdates(anonymizedUpdates)

    this.emit('federated-contribution', {
      updateSize: Object.keys(modelUpdates).length
    })
  }

  /**
   * Receive federated model updates from network
   */
  public async receiveFederatedUpdates(): Promise<Record<string, any>> {
    if (!this.config.federatedLearning) {
      return {}
    }

    // Fetch aggregated model updates from network
    const updates = await this.fetchFederatedUpdates()

    this.emit('federated-updates-received', {
      updateSize: Object.keys(updates).length
    })

    return updates
  }

  /**
   * Get network statistics
   */
  public getNetworkStats(): {
    connectedNodes: number
    localIndicators: number
    globalIndicators: number
    lastSync: Date | null
    contributionScore: number
  } {
    return {
      connectedNodes: this.knownNodes.size,
      localIndicators: this.localIndicators.size,
      globalIndicators: this.globalIndicators.size,
      lastSync: null, // Will be updated during sync
      contributionScore: 0 // Calculated based on contributions
    }
  }

  // Private methods

  private generateKeyPair(): { privateKey: string; publicKey: string } {
    const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: {
        type: 'spki',
        format: 'pem'
      },
      privateKeyEncoding: {
        type: 'pkcs8',
        format: 'pem'
      }
    })

    return { privateKey, publicKey }
  }

  private detectRegion(): string {
    // In production, this would use geolocation or configuration
    // For now, return a generic region
    return 'UNKNOWN'
  }

  private anonymizeIndicator(indicator: ThreatIndicator): ThreatIndicator {
    const level = this.config.anonymizationLevel

    if (level === 'full') {
      // Hash sensitive values
      return {
        ...indicator,
        value: this.hashValue(indicator.value),
        metadata: undefined // Remove all metadata
      }
    } else if (level === 'partial') {
      // Hash sensitive values but keep some metadata
      return {
        ...indicator,
        value: this.hashValue(indicator.value),
        metadata: indicator.metadata ? this.anonymizeMetadata(indicator.metadata) : undefined
      }
    } else {
      // Minimal anonymization
      return indicator
    }
  }

  private hashValue(value: string): string {
    return crypto.createHash('sha256').update(value).digest('hex')
  }

  private anonymizeMetadata(metadata: Record<string, any>): Record<string, any> {
    // Remove personally identifiable information
    const anonymized: Record<string, any> = {}

    for (const [key, value] of Object.entries(metadata)) {
      if (key.match(/user|email|name|ip|address/i)) {
        continue // Skip PII
      }
      anonymized[key] = value
    }

    return anonymized
  }

  private signReport(report: ThreatReport): string {
    const data = JSON.stringify({
      id: report.id,
      nodeId: report.nodeId,
      indicators: report.indicators,
      threatType: report.threatType,
      timestamp: report.timestamp
    })

    const sign = crypto.createSign('SHA256')
    sign.update(data)
    sign.end()

    return sign.sign(this.privateKey, 'hex')
  }

  private verifyReport(report: ThreatReport, publicKey: string): boolean {
    const data = JSON.stringify({
      id: report.id,
      nodeId: report.nodeId,
      indicators: report.indicators,
      threatType: report.threatType,
      timestamp: report.timestamp
    })

    const verify = crypto.createVerify('SHA256')
    verify.update(data)
    verify.end()

    return verify.verify(publicKey, report.signature, 'hex')
  }

  private async connectToNetwork(): Promise<void> {
    // In production, this would connect to distributed network nodes
    // For now, simulate network connection
    this.emit('network-connected', {
      nodeId: this.nodeId,
      networkSize: 0
    })
  }

  private async syncWithNetwork(): Promise<void> {
    this.emit('sync-started')

    try {
      // Fetch new indicators from network
      const newIndicators = await this.fetchFromNetwork()

      // Merge with global indicators
      for (const indicator of newIndicators) {
        this.mergeIndicator(indicator)
      }

      // Share local indicators
      if (this.config.shareThreats) {
        await this.publishLocalIndicators()
      }

      this.emit('sync-completed', {
        indicatorsReceived: newIndicators.length,
        indicatorsShared: this.localIndicators.size
      })
    } catch (error) {
      this.emit('sync-failed', error)
    }
  }

  private mergeIndicator(indicator: ThreatIndicator): void {
    const existing = this.globalIndicators.get(indicator.id)

    if (existing) {
      // Update existing indicator
      existing.lastSeen = indicator.lastSeen
      existing.occurrences += indicator.occurrences
      existing.sourceCount += indicator.sourceCount
      existing.confidence = Math.max(existing.confidence, indicator.confidence)

      // Merge tags
      for (const tag of indicator.tags) {
        if (!existing.tags.includes(tag)) {
          existing.tags.push(tag)
        }
      }
    } else {
      // Add new indicator
      this.globalIndicators.set(indicator.id, indicator)
    }
  }

  private async fetchFromNetwork(): Promise<ThreatIndicator[]> {
    // In production, this would fetch from distributed database/P2P network
    // For now, return empty array (simulated)
    return []
  }

  private async publishToNetwork(indicator: ThreatIndicator): Promise<void> {
    // In production, publish to distributed network
    this.emit('indicator-published', indicator)
  }

  private async publishReportToNetwork(report: ThreatReport): Promise<void> {
    // In production, publish to distributed network
    this.emit('report-published', report)
  }

  private async publishLocalIndicators(): Promise<void> {
    const indicators = Array.from(this.localIndicators.values()).slice(0, this.config.maxIndicatorsPerSync)

    for (const indicator of indicators) {
      await this.publishToNetwork(indicator)
    }
  }

  private anonymizeModelUpdates(updates: Record<string, any>): Record<string, any> {
    // Add differential privacy noise to model updates
    const anonymized: Record<string, any> = {}

    for (const [key, value] of Object.entries(updates)) {
      if (typeof value === 'number') {
        // Add Laplace noise for differential privacy
        const noise = this.laplaceNoise(0, 0.1)
        anonymized[key] = value + noise
      } else {
        anonymized[key] = value
      }
    }

    return anonymized
  }

  private laplaceNoise(mu: number, b: number): number {
    const u = Math.random() - 0.5
    return mu - b * Math.sign(u) * Math.log(1 - 2 * Math.abs(u))
  }

  private async publishModelUpdates(updates: Record<string, any>): Promise<void> {
    // In production, share with federated learning network
    this.emit('model-updates-published', updates)
  }

  private async fetchFederatedUpdates(): Promise<Record<string, any>> {
    // In production, fetch aggregated updates from network
    return {}
  }

  private analyzeEmergingThreats(indicators: ThreatIndicator[]): Array<{
    type: string
    trend: 'increasing' | 'stable' | 'decreasing'
    velocity: number
    affectedRegions: string[]
  }> {
    // Group by type
    const byType = new Map<string, ThreatIndicator[]>()

    for (const indicator of indicators) {
      const existing = byType.get(indicator.category) || []
      existing.push(indicator)
      byType.set(indicator.category, existing)
    }

    // Analyze trends
    const emergingThreats = []

    for (const [type, typeIndicators] of byType.entries()) {
      // Calculate velocity (new threats per day)
      const recent = typeIndicators.filter(
        i => Date.now() - i.firstSeen.getTime() < 86400000 // Last 24 hours
      )

      const velocity = recent.length

      // Determine trend
      let trend: 'increasing' | 'stable' | 'decreasing' = 'stable'
      if (velocity > 10) trend = 'increasing'
      else if (velocity < 2) trend = 'decreasing'

      emergingThreats.push({
        type,
        trend,
        velocity,
        affectedRegions: [] // Would be populated from indicator metadata
      })
    }

    return emergingThreats.sort((a, b) => b.velocity - a.velocity)
  }

  private calculateThreatLandscape(indicators: ThreatIndicator[]): {
    topThreats: string[]
    riskLevel: 'low' | 'medium' | 'high' | 'critical'
    lastUpdated: Date
  } {
    // Count threats by category
    const threatCounts = new Map<string, number>()

    for (const indicator of indicators) {
      const count = threatCounts.get(indicator.category) || 0
      threatCounts.set(indicator.category, count + 1)
    }

    // Get top threats
    const topThreats = Array.from(threatCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([type]) => type)

    // Calculate overall risk level
    const criticalCount = indicators.filter(i => i.severity === 'critical').length
    const highCount = indicators.filter(i => i.severity === 'high').length

    let riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low'

    if (criticalCount > 100 || highCount > 500) {
      riskLevel = 'critical'
    } else if (criticalCount > 50 || highCount > 200) {
      riskLevel = 'high'
    } else if (criticalCount > 10 || highCount > 50) {
      riskLevel = 'medium'
    }

    return {
      topThreats,
      riskLevel,
      lastUpdated: new Date()
    }
  }
}