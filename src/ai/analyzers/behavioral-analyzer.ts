/**
 * Behavioral Analyzer - AI-Powered User and System Behavior Analysis
 *
 * Features:
 * - Real-time behavioral profiling
 * - Machine learning-based anomaly detection
 * - User Entity Behavior Analytics (UEBA)
 * - Adaptive learning from normal behavior patterns
 * - Context-aware threat assessment
 */

import { EventEmitter } from 'events'
import * as crypto from 'crypto'

export interface BehaviorProfile {
  userId: string
  normalPatterns: BehaviorPattern[]
  riskScore: number
  lastUpdated: Date
  anomaliesDetected: number
}

export interface BehaviorPattern {
  type: string
  frequency: number
  timeOfDay: number[]
  locations: string[]
  devices: string[]
  actions: string[]
  confidence: number
}

export interface BehaviorEvent {
  userId: string
  action: string
  timestamp: Date
  location?: string
  device?: string
  context: any
}

export class BehavioralAnalyzer extends EventEmitter {
  private profiles: Map<string, BehaviorProfile> = new Map()
  private eventHistory: Map<string, BehaviorEvent[]> = new Map()
  private isActive: boolean = false

  // Neural network weights (simplified representation)
  private weights: Map<string, number[]> = new Map()
  private learningRate: number = 0.01

  // Feature extractors
  private featureExtractors: Map<string, (event: any) => number[]> = new Map()

  constructor() {
    super()
  }

  public async initialize(): Promise<void> {
    // Initialize feature extractors
    this.initializeFeatureExtractors()

    // Load pre-trained models
    await this.loadModels()

    // Initialize baseline profiles
    this.initializeBaselineProfiles()

    this.emit('initialized')
  }

  /**
   * Start behavioral analysis
   */
  public start(): void {
    this.isActive = true

    // Start continuous learning
    this.startContinuousLearning()

    this.emit('started')
  }

  /**
   * Stop behavioral analysis
   */
  public stop(): void {
    this.isActive = false
    this.emit('stopped')
  }

  /**
   * Analyze an event and return behavior risk score
   */
  public async analyze(event: any): Promise<number> {
    if (!event.userId) {
      return 0.5 // Unknown user - medium risk
    }

    // Get or create profile
    let profile = this.profiles.get(event.userId)
    if (!profile) {
      profile = this.createProfile(event.userId)
      this.profiles.set(event.userId, profile)
    }

    // Extract features from event
    const features = this.extractFeatures(event)

    // Calculate anomaly score using neural network
    const anomalyScore = this.calculateAnomalyScore(features, profile)

    // Check against behavioral patterns
    const patternScore = this.checkPatterns(event, profile)

    // Contextual analysis
    const contextScore = await this.analyzeContext(event, profile)

    // Temporal analysis
    const temporalScore = this.analyzeTemporalPattern(event, profile)

    // Peer group analysis
    const peerScore = await this.analyzePeerGroup(event, profile)

    // Composite risk score
    const riskScore = this.calculateCompositeScore({
      anomaly: anomalyScore,
      pattern: patternScore,
      context: contextScore,
      temporal: temporalScore,
      peer: peerScore
    })

    // Update profile
    await this.updateProfile(event, profile, riskScore)

    // Store event in history
    this.storeEvent(event)

    this.emit('analysis-complete', { event, riskScore, profile })

    return riskScore
  }

  /**
   * Learn from security event feedback
   */
  public async learn(event: any): Promise<void> {
    const userId = event.userId
    if (!userId) return

    const profile = this.profiles.get(userId)
    if (!profile) return

    // Extract features
    const features = this.extractFeatures(event)

    // Determine if this was a true positive or false positive
    const label = event.severity === 'critical' ? 1 : 0

    // Update neural network weights using backpropagation
    this.updateWeights(features, label)

    // Update behavioral patterns
    this.updatePatterns(event, profile)

    this.emit('learned', { userId, event })
  }

  /**
   * Extract features from event
   */
  private extractFeatures(event: any): number[] {
    const features: number[] = []

    // Time-based features
    const hour = new Date(event.timestamp || Date.now()).getHours()
    features.push(hour / 24) // Normalize to 0-1

    const dayOfWeek = new Date(event.timestamp || Date.now()).getDay()
    features.push(dayOfWeek / 7)

    // Action type features
    features.push(this.encodeAction(event.action))

    // Location features
    features.push(this.encodeLocation(event.location))

    // Device features
    features.push(this.encodeDevice(event.device))

    // Frequency features
    features.push(this.calculateFrequency(event.userId, event.action))

    // Sequence features
    features.push(this.analyzeSequence(event))

    // Volume features
    features.push(this.calculateVolume(event))

    // Run custom feature extractors
    for (const [name, extractor] of this.featureExtractors) {
      try {
        const customFeatures = extractor(event)
        features.push(...customFeatures)
      } catch (error) {
        // Skip failed extractors
      }
    }

    return features
  }

  /**
   * Calculate anomaly score using neural network
   */
  private calculateAnomalyScore(features: number[], profile: BehaviorProfile): number {
    // Get weights for this user (or use default)
    let weights = this.weights.get(profile.userId)
    if (!weights || weights.length !== features.length) {
      weights = Array(features.length).fill(1 / features.length)
    }

    // Calculate weighted sum
    let score = 0
    for (let i = 0; i < features.length; i++) {
      score += features[i] * weights[i]
    }

    // Apply sigmoid activation
    score = 1 / (1 + Math.exp(-score))

    return score
  }

  /**
   * Check against known behavioral patterns
   */
  private checkPatterns(event: any, profile: BehaviorProfile): number {
    let matchScore = 0
    let totalPatterns = profile.normalPatterns.length

    if (totalPatterns === 0) {
      return 0.5 // No patterns yet - neutral
    }

    for (const pattern of profile.normalPatterns) {
      // Check if event matches this pattern
      const matches = this.matchesPattern(event, pattern)
      if (matches) {
        matchScore += pattern.confidence
      }
    }

    // High match = low risk, low match = high risk
    return 1 - (matchScore / totalPatterns)
  }

  /**
   * Analyze context of the event
   */
  private async analyzeContext(event: any, profile: BehaviorProfile): Promise<number> {
    let riskScore = 0
    let factors = 0

    // Geographic context
    if (event.location) {
      const normalLocations = this.getNormalLocations(profile)
      if (!normalLocations.includes(event.location)) {
        riskScore += 0.7
      }
      factors++
    }

    // Time context
    const hour = new Date(event.timestamp || Date.now()).getHours()
    const normalHours = this.getNormalHours(profile)
    if (!normalHours.includes(hour)) {
      riskScore += 0.6
    }
    factors++

    // Device context
    if (event.device) {
      const normalDevices = this.getNormalDevices(profile)
      if (!normalDevices.includes(event.device)) {
        riskScore += 0.8
      }
      factors++
    }

    // Velocity detection (impossible travel)
    if (event.location && profile.normalPatterns.length > 0) {
      const lastLocation = this.getLastLocation(profile.userId)
      if (lastLocation && this.isImpossibleTravel(lastLocation, event.location, event.timestamp)) {
        riskScore += 1.0
        factors++
      }
    }

    return factors > 0 ? riskScore / factors : 0.5
  }

  /**
   * Analyze temporal patterns
   */
  private analyzeTemporalPattern(event: any, profile: BehaviorProfile): number {
    const history = this.eventHistory.get(profile.userId) || []
    if (history.length < 10) {
      return 0.3 // Not enough history - low risk
    }

    // Calculate time between events
    const recentEvents = history.slice(-10)
    const timeDiffs = []

    for (let i = 1; i < recentEvents.length; i++) {
      const diff = recentEvents[i].timestamp.getTime() - recentEvents[i - 1].timestamp.getTime()
      timeDiffs.push(diff)
    }

    const avgTimeDiff = timeDiffs.reduce((a, b) => a + b, 0) / timeDiffs.length
    const stdDev = this.calculateStdDev(timeDiffs, avgTimeDiff)

    // Current time difference
    const currentDiff = Date.now() - recentEvents[recentEvents.length - 1].timestamp.getTime()

    // Z-score
    const zScore = Math.abs((currentDiff - avgTimeDiff) / (stdDev || 1))

    // High z-score indicates unusual timing
    return Math.min(zScore / 3, 1.0) // Normalize to 0-1
  }

  /**
   * Analyze peer group behavior
   */
  private async analyzePeerGroup(event: any, profile: BehaviorProfile): Promise<number> {
    // Find similar users (same department, role, etc.)
    const peers = this.findPeers(profile)

    if (peers.length === 0) {
      return 0.5 // No peers - neutral
    }

    // Check if action is common among peers
    let peersWithSimilarAction = 0

    for (const peerProfile of peers) {
      const peerHistory = this.eventHistory.get(peerProfile.userId) || []
      const hasSimilarAction = peerHistory.some(e =>
        e.action === event.action &&
        Math.abs(e.timestamp.getTime() - event.timestamp.getTime()) < 3600000 // Within 1 hour
      )

      if (hasSimilarAction) {
        peersWithSimilarAction++
      }
    }

    const peerScore = peersWithSimilarAction / peers.length

    // Low peer score = unusual for peer group = high risk
    return 1 - peerScore
  }

  /**
   * Calculate composite risk score
   */
  private calculateCompositeScore(scores: {
    anomaly: number
    pattern: number
    context: number
    temporal: number
    peer: number
  }): number {
    // Weighted combination
    const weights = {
      anomaly: 0.3,
      pattern: 0.25,
      context: 0.25,
      temporal: 0.1,
      peer: 0.1
    }

    return (
      scores.anomaly * weights.anomaly +
      scores.pattern * weights.pattern +
      scores.context * weights.context +
      scores.temporal * weights.temporal +
      scores.peer * weights.peer
    )
  }

  /**
   * Update neural network weights
   */
  private updateWeights(features: number[], label: number): void {
    // Simple gradient descent
    let weights = this.weights.get('global') || Array(features.length).fill(0.5)

    // Calculate prediction
    let prediction = 0
    for (let i = 0; i < features.length; i++) {
      prediction += features[i] * weights[i]
    }
    prediction = 1 / (1 + Math.exp(-prediction))

    // Calculate error
    const error = label - prediction

    // Update weights
    for (let i = 0; i < features.length; i++) {
      weights[i] += this.learningRate * error * features[i]
    }

    this.weights.set('global', weights)
  }

  /**
   * Update behavioral patterns
   */
  private updatePatterns(event: any, profile: BehaviorProfile): void {
    // Find matching pattern
    const matchingPattern = profile.normalPatterns.find(p =>
      this.matchesPattern(event, p)
    )

    if (matchingPattern) {
      // Increase confidence
      matchingPattern.frequency++
      matchingPattern.confidence = Math.min(matchingPattern.confidence + 0.05, 1.0)
    } else if (event.severity === 'low' || !event.severity) {
      // Create new normal pattern
      const newPattern: BehaviorPattern = {
        type: event.action,
        frequency: 1,
        timeOfDay: [new Date(event.timestamp || Date.now()).getHours()],
        locations: event.location ? [event.location] : [],
        devices: event.device ? [event.device] : [],
        actions: [event.action],
        confidence: 0.5
      }

      profile.normalPatterns.push(newPattern)

      // Limit pattern storage
      if (profile.normalPatterns.length > 50) {
        // Remove lowest confidence patterns
        profile.normalPatterns.sort((a, b) => a.confidence - b.confidence)
        profile.normalPatterns.splice(0, 10)
      }
    }
  }

  /**
   * Update user profile
   */
  private async updateProfile(event: any, profile: BehaviorProfile, riskScore: number): Promise<void> {
    profile.riskScore = (profile.riskScore * 0.9) + (riskScore * 0.1) // Exponential moving average
    profile.lastUpdated = new Date()

    if (riskScore > 0.7) {
      profile.anomaliesDetected++
    }
  }

  /**
   * Store event in history
   */
  private storeEvent(event: any): void {
    if (!event.userId) return

    let history = this.eventHistory.get(event.userId)
    if (!history) {
      history = []
      this.eventHistory.set(event.userId, history)
    }

    history.push({
      userId: event.userId,
      action: event.action,
      timestamp: new Date(event.timestamp || Date.now()),
      location: event.location,
      device: event.device,
      context: event.context
    })

    // Keep last 1000 events per user
    if (history.length > 1000) {
      history.splice(0, history.length - 1000)
    }
  }

  /**
   * Continuous learning process
   */
  private startContinuousLearning(): void {
    setInterval(() => {
      if (!this.isActive) return

      // Refine patterns for all users
      for (const [userId, profile] of this.profiles) {
        this.refinePatterns(profile)
      }

    }, 3600000) // Every hour
  }

  /**
   * Refine patterns based on historical data
   */
  private refinePatterns(profile: BehaviorProfile): void {
    // Decay confidence of unused patterns
    for (const pattern of profile.normalPatterns) {
      pattern.confidence *= 0.99 // Gradual decay
    }

    // Remove very low confidence patterns
    profile.normalPatterns = profile.normalPatterns.filter(p => p.confidence > 0.1)
  }

  // Helper methods
  private createProfile(userId: string): BehaviorProfile {
    return {
      userId,
      normalPatterns: [],
      riskScore: 0.5,
      lastUpdated: new Date(),
      anomaliesDetected: 0
    }
  }

  private matchesPattern(event: any, pattern: BehaviorPattern): boolean {
    return (
      pattern.type === event.action &&
      (!event.location || pattern.locations.length === 0 || pattern.locations.includes(event.location)) &&
      (!event.device || pattern.devices.length === 0 || pattern.devices.includes(event.device))
    )
  }

  private encodeAction(action: string): number {
    // Hash action to number
    const hash = crypto.createHash('sha256').update(action || 'unknown').digest()
    return hash.readUInt32BE(0) / 0xFFFFFFFF
  }

  private encodeLocation(location: string): number {
    if (!location) return 0.5
    const hash = crypto.createHash('sha256').update(location).digest()
    return hash.readUInt32BE(0) / 0xFFFFFFFF
  }

  private encodeDevice(device: string): number {
    if (!device) return 0.5
    const hash = crypto.createHash('sha256').update(device).digest()
    return hash.readUInt32BE(0) / 0xFFFFFFFF
  }

  private calculateFrequency(userId: string, action: string): number {
    const history = this.eventHistory.get(userId) || []
    const recent = history.slice(-100)
    const count = recent.filter(e => e.action === action).length
    return count / 100
  }

  private analyzeSequence(event: any): number {
    // Analyze action sequences for suspicious patterns
    const history = this.eventHistory.get(event.userId) || []
    const recent = history.slice(-5)

    if (recent.length < 2) return 0.5

    // Check for rapid successive actions
    const timeDiffs = []
    for (let i = 1; i < recent.length; i++) {
      timeDiffs.push(recent[i].timestamp.getTime() - recent[i - 1].timestamp.getTime())
    }

    const avgDiff = timeDiffs.reduce((a, b) => a + b, 0) / timeDiffs.length

    // Very rapid actions might be automated/malicious
    if (avgDiff < 1000) return 0.8 // Less than 1 second between actions

    return 0.3
  }

  private calculateVolume(event: any): number {
    const history = this.eventHistory.get(event.userId) || []
    const last5Min = history.filter(e =>
      Date.now() - e.timestamp.getTime() < 300000
    )

    // High volume in short time = suspicious
    return Math.min(last5Min.length / 50, 1.0)
  }

  private getNormalLocations(profile: BehaviorProfile): string[] {
    const locations = new Set<string>()
    profile.normalPatterns.forEach(p => {
      p.locations.forEach(loc => locations.add(loc))
    })
    return Array.from(locations)
  }

  private getNormalHours(profile: BehaviorProfile): number[] {
    const hours = new Set<number>()
    profile.normalPatterns.forEach(p => {
      p.timeOfDay.forEach(hour => hours.add(hour))
    })
    return Array.from(hours)
  }

  private getNormalDevices(profile: BehaviorProfile): string[] {
    const devices = new Set<string>()
    profile.normalPatterns.forEach(p => {
      p.devices.forEach(dev => devices.add(dev))
    })
    return Array.from(devices)
  }

  private getLastLocation(userId: string): string | undefined {
    const history = this.eventHistory.get(userId) || []
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].location) {
        return history[i].location
      }
    }
    return undefined
  }

  private isImpossibleTravel(loc1: string, loc2: string, timestamp: any): boolean {
    // Simplified - in production, use actual geolocation and distance calculation
    return loc1 !== loc2 // Placeholder
  }

  private calculateStdDev(values: number[], mean: number): number {
    const squaredDiffs = values.map(v => Math.pow(v - mean, 2))
    const variance = squaredDiffs.reduce((a, b) => a + b, 0) / values.length
    return Math.sqrt(variance)
  }

  private findPeers(profile: BehaviorProfile): BehaviorProfile[] {
    // Find users with similar behavior patterns
    const peers: BehaviorProfile[] = []

    for (const [userId, otherProfile] of this.profiles) {
      if (userId === profile.userId) continue

      // Simple similarity check
      const similarity = this.calculateSimilarity(profile, otherProfile)
      if (similarity > 0.7) {
        peers.push(otherProfile)
      }
    }

    return peers
  }

  private calculateSimilarity(profile1: BehaviorProfile, profile2: BehaviorProfile): number {
    // Calculate Jaccard similarity of action types
    const actions1 = new Set(profile1.normalPatterns.map(p => p.type))
    const actions2 = new Set(profile2.normalPatterns.map(p => p.type))

    const intersection = new Set([...actions1].filter(x => actions2.has(x)))
    const union = new Set([...actions1, ...actions2])

    return intersection.size / union.size
  }

  private initializeFeatureExtractors(): void {
    // Add custom feature extractors
    this.featureExtractors.set('data-access', (event) => {
      return [event.dataSize || 0, event.sensitivity || 0]
    })

    this.featureExtractors.set('network', (event) => {
      return [event.bytesTransferred || 0, event.connectionCount || 0]
    })
  }

  private async loadModels(): Promise<void> {
    // Load pre-trained models from storage
    // In production, load actual ML models
  }

  private initializeBaselineProfiles(): void {
    // Initialize baseline behavioral profiles
  }

  public getProfile(userId: string): BehaviorProfile | undefined {
    return this.profiles.get(userId)
  }

  public getAllProfiles(): BehaviorProfile[] {
    return Array.from(this.profiles.values())
  }
}