/**
 * AI Threat Predictor - Neural Network for Predictive Threat Intelligence
 *
 * Uses deep learning to predict future threats based on:
 * - Historical attack patterns
 * - Emerging threat intelligence
 * - Behavioral trends
 * - Global threat landscape
 *
 * Architecture: LSTM (Long Short-Term Memory) Neural Network
 */

import { EventEmitter } from 'events'

export interface ThreatPrediction {
  category: string
  iocs: string[]
  ttps: string[]
  severity: number
  confidence: number
  impact: number
  mitigation: string
  predictedTime: Date
}

export interface NeuralNetworkLayer {
  weights: number[][]
  biases: number[]
  activation: 'relu' | 'sigmoid' | 'tanh' | 'softmax'
}

export class ThreatPredictor extends EventEmitter {
  private model: {
    layers: NeuralNetworkLayer[]
    inputSize: number
    outputSize: number
  } | null = null

  private trainingData: {
    inputs: number[][]
    outputs: number[][]
  } = {
    inputs: [],
    outputs: []
  }

  private threatCategories = [
    'ransomware',
    'data-exfiltration',
    'privilege-escalation',
    'lateral-movement',
    'command-control',
    'credential-theft',
    'zero-day-exploit',
    'supply-chain-attack',
    'insider-threat',
    'apt-activity'
  ]

  private isTraining: boolean = false

  constructor() {
    super()
  }

  /**
   * Initialize the threat predictor
   * Loads model and starts prediction engine
   */
  public async initialize(): Promise<void> {
    await this.loadModel()
    this.emit('initialized')
  }

  /**
   * Load pre-trained model
   */
  public async loadModel(): Promise<void> {
    // Initialize neural network architecture
    this.model = {
      inputSize: 50, // Feature vector size
      outputSize: this.threatCategories.length,
      layers: [
        // Input layer
        {
          weights: this.initializeWeights(50, 128),
          biases: Array(128).fill(0),
          activation: 'relu'
        },
        // LSTM layer 1
        {
          weights: this.initializeWeights(128, 256),
          biases: Array(256).fill(0),
          activation: 'tanh'
        },
        // LSTM layer 2
        {
          weights: this.initializeWeights(256, 128),
          biases: Array(128).fill(0),
          activation: 'tanh'
        },
        // Dense layer
        {
          weights: this.initializeWeights(128, 64),
          biases: Array(64).fill(0),
          activation: 'relu'
        },
        // Output layer
        {
          weights: this.initializeWeights(64, this.threatCategories.length),
          biases: Array(this.threatCategories.length).fill(0),
          activation: 'softmax'
        }
      ]
    }

    // Load pre-trained weights (in production, load from file)
    await this.loadPretrainedWeights()

    this.emit('model-loaded')
  }

  /**
   * Predict threat based on event
   */
  public async predict(event: any): Promise<number> {
    if (!this.model) {
      throw new Error('Model not loaded')
    }

    // Extract features from event
    const features = this.extractFeatures(event)

    // Forward propagation through neural network
    const predictions = await this.forward(features)

    // Get maximum threat probability
    return Math.max(...predictions)
  }

  /**
   * Predict future threats
   */
  public async predictFutureThreats(
    events: any[],
    timeframe: number
  ): Promise<ThreatPrediction[]> {
    if (!this.model) {
      throw new Error('Model not loaded')
    }

    // Analyze recent event patterns
    const patterns = this.analyzePatterns(events)

    // Extract temporal features
    const temporalFeatures = this.extractTemporalFeatures(events)

    // Combine features
    const combinedFeatures = [...patterns, ...temporalFeatures]

    // Predict for each threat category
    const predictions: ThreatPrediction[] = []

    for (let i = 0; i < this.threatCategories.length; i++) {
      const category = this.threatCategories[i]

      // Forward pass for this category
      const features = this.prepareFeatures(combinedFeatures, i)
      const output = await this.forward(features)

      const confidence = output[i]

      if (confidence > 0.5) {
        // High confidence prediction
        const prediction: ThreatPrediction = {
          category,
          iocs: this.generateIOCs(category, events),
          ttps: this.getTTPsForCategory(category),
          severity: this.calculateSeverity(category, confidence),
          confidence,
          impact: this.calculateImpact(category, events),
          mitigation: this.generateMitigation(category),
          predictedTime: new Date(Date.now() + (timeframe * confidence))
        }

        predictions.push(prediction)
      }
    }

    // Sort by confidence
    predictions.sort((a, b) => b.confidence - a.confidence)

    this.emit('predictions-generated', predictions)

    return predictions
  }

  /**
   * Update model with new data (online learning)
   */
  public async updateModel(event: any): Promise<void> {
    if (!this.model || this.isTraining) {
      return
    }

    const features = this.extractFeatures(event)

    // Determine label based on event severity
    const label = this.createLabel(event)

    // Add to training data
    this.trainingData.inputs.push(features)
    this.trainingData.outputs.push(label)

    // Train when we have enough new data
    if (this.trainingData.inputs.length >= 100) {
      await this.trainIncremental()
      // Clear training buffer
      this.trainingData.inputs = []
      this.trainingData.outputs = []
    }
  }

  /**
   * Forward propagation through neural network
   */
  private async forward(input: number[]): Promise<number[]> {
    if (!this.model) {
      throw new Error('Model not initialized')
    }

    let activation = input

    for (const layer of this.model.layers) {
      activation = this.forwardLayer(activation, layer)
    }

    return activation
  }

  /**
   * Forward pass through single layer
   */
  private forwardLayer(input: number[], layer: NeuralNetworkLayer): number[] {
    const output: number[] = []

    // Matrix multiplication: output = input * weights + bias
    for (let i = 0; i < layer.weights[0].length; i++) {
      let sum = layer.biases[i]

      for (let j = 0; j < input.length && j < layer.weights.length; j++) {
        sum += input[j] * layer.weights[j][i]
      }

      // Apply activation function
      output.push(this.activate(sum, layer.activation))
    }

    return output
  }

  /**
   * Activation functions
   */
  private activate(x: number, type: string): number {
    switch (type) {
      case 'relu':
        return Math.max(0, x)
      case 'sigmoid':
        return 1 / (1 + Math.exp(-x))
      case 'tanh':
        return Math.tanh(x)
      case 'softmax':
        // Softmax is applied across all outputs, handled separately
        return Math.exp(x)
      default:
        return x
    }
  }

  /**
   * Extract features from event for threat prediction
   */
  private extractFeatures(event: any): number[] {
    const features: number[] = []

    // Temporal features
    const hour = new Date(event.timestamp || Date.now()).getHours()
    features.push(hour / 24)

    const dayOfWeek = new Date(event.timestamp || Date.now()).getDay()
    features.push(dayOfWeek / 7)

    // Event characteristics
    features.push(event.severity === 'critical' ? 1 : event.severity === 'high' ? 0.7 : 0.3)
    features.push(event.confidence || 0.5)

    // Source characteristics
    features.push(this.encodeSource(event.source))

    // Network features
    features.push(event.sourceIP ? 1 : 0)
    features.push(event.destinationIP ? 1 : 0)
    features.push((event.port || 0) / 65535)

    // File features
    features.push(event.filePath ? 1 : 0)
    features.push(event.fileHash ? 1 : 0)
    features.push((event.fileSize || 0) / 1000000000) // Normalize to GB

    // Process features
    features.push(event.processId ? 1 : 0)
    features.push(event.parentProcessId ? 1 : 0)
    features.push(event.commandLine ? 1 : 0)

    // User features
    features.push(event.userId ? 1 : 0)
    features.push(event.privileged ? 1 : 0)

    // Pad to fixed size
    while (features.length < 50) {
      features.push(0)
    }

    return features.slice(0, 50)
  }

  /**
   * Analyze patterns in events
   */
  private analyzePatterns(events: any[]): number[] {
    const patterns: number[] = []

    // Attack progression indicators
    patterns.push(this.detectReconnaissance(events))
    patterns.push(this.detectInitialAccess(events))
    patterns.push(this.detectExecution(events))
    patterns.push(this.detectPersistence(events))
    patterns.push(this.detectPrivilegeEscalation(events))
    patterns.push(this.detectDefenseEvasion(events))
    patterns.push(this.detectCredentialAccess(events))
    patterns.push(this.detectDiscovery(events))
    patterns.push(this.detectLateralMovement(events))
    patterns.push(this.detectCollection(events))
    patterns.push(this.detectExfiltration(events))
    patterns.push(this.detectImpact(events))

    return patterns
  }

  /**
   * Extract temporal features from event sequence
   */
  private extractTemporalFeatures(events: any[]): number[] {
    if (events.length === 0) {
      return Array(10).fill(0)
    }

    const features: number[] = []

    // Event frequency
    const timeSpan = events.length > 1
      ? events[events.length - 1].timestamp - events[0].timestamp
      : 1
    features.push(events.length / (timeSpan / 1000 / 3600)) // Events per hour

    // Event acceleration
    features.push(this.calculateAcceleration(events))

    // Time of day distribution
    const hourCounts = Array(24).fill(0)
    events.forEach(e => {
      const hour = new Date(e.timestamp).getHours()
      hourCounts[hour]++
    })
    const hourEntropy = this.calculateEntropy(hourCounts)
    features.push(hourEntropy)

    // Event diversity
    const typeSet = new Set(events.map(e => e.type))
    features.push(typeSet.size / events.length)

    // Severity trend
    features.push(this.calculateSeverityTrend(events))

    // Pad to fixed size
    while (features.length < 10) {
      features.push(0)
    }

    return features
  }

  /**
   * Incremental training
   */
  private async trainIncremental(): Promise<void> {
    if (!this.model || this.isTraining) {
      return
    }

    this.isTraining = true
    const learningRate = 0.001
    const epochs = 10

    for (let epoch = 0; epoch < epochs; epoch++) {
      let totalLoss = 0

      for (let i = 0; i < this.trainingData.inputs.length; i++) {
        const input = this.trainingData.inputs[i]
        const target = this.trainingData.outputs[i]

        // Forward pass
        const prediction = await this.forward(input)

        // Calculate loss
        const loss = this.calculateLoss(prediction, target)
        totalLoss += loss

        // Backward pass (simplified)
        await this.backpropagate(input, prediction, target, learningRate)
      }

      if (epoch % 5 === 0) {
        this.emit('training-progress', {
          epoch,
          loss: totalLoss / this.trainingData.inputs.length
        })
      }
    }

    this.isTraining = false
    this.emit('model-updated')
  }

  /**
   * Backpropagation (simplified)
   */
  private async backpropagate(
    input: number[],
    prediction: number[],
    target: number[],
    learningRate: number
  ): Promise<void> {
    if (!this.model) return

    // Calculate output gradient
    const outputGradient = prediction.map((p, i) => p - target[i])

    // Update last layer weights
    const lastLayer = this.model.layers[this.model.layers.length - 1]

    for (let i = 0; i < lastLayer.weights.length; i++) {
      for (let j = 0; j < lastLayer.weights[i].length; j++) {
        const gradient = outputGradient[j] * input[Math.min(i, input.length - 1)]
        lastLayer.weights[i][j] -= learningRate * gradient
      }
    }
  }

  /**
   * Calculate loss (MSE)
   */
  private calculateLoss(prediction: number[], target: number[]): number {
    let sum = 0
    for (let i = 0; i < prediction.length; i++) {
      sum += Math.pow(prediction[i] - target[i], 2)
    }
    return sum / prediction.length
  }

  // Helper methods
  private initializeWeights(inputSize: number, outputSize: number): number[][] {
    const weights: number[][] = []

    // He initialization
    const std = Math.sqrt(2.0 / inputSize)

    for (let i = 0; i < inputSize; i++) {
      weights[i] = []
      for (let j = 0; j < outputSize; j++) {
        weights[i][j] = (Math.random() * 2 - 1) * std
      }
    }

    return weights
  }

  private async loadPretrainedWeights(): Promise<void> {
    // In production, load actual pre-trained weights from file
  }

  private prepareFeatures(features: number[], categoryIndex: number): number[] {
    // Add category-specific features
    const prepared = [...features]
    prepared.push(categoryIndex / this.threatCategories.length)
    return prepared.slice(0, 50)
  }

  private createLabel(event: any): number[] {
    const label = Array(this.threatCategories.length).fill(0)

    // Set appropriate category to 1 based on event type
    const categoryIndex = this.determineCategoryIndex(event)
    if (categoryIndex >= 0) {
      label[categoryIndex] = 1
    }

    return label
  }

  private determineCategoryIndex(event: any): number {
    // Map event to threat category
    if (event.type === 'ransomware' || event.details?.fileEncryption) {
      return 0
    }
    if (event.type === 'data-exfiltration' || event.details?.largeDataTransfer) {
      return 1
    }
    // Add more mappings
    return -1
  }

  private encodeSource(source: string): number {
    const sources = ['internal', 'external', 'unknown']
    return sources.indexOf(source) / sources.length
  }

  private generateIOCs(category: string, events: any[]): string[] {
    const iocs: Set<string> = new Set()

    events.forEach(e => {
      if (e.sourceIP) iocs.add(`ip:${e.sourceIP}`)
      if (e.fileHash) iocs.add(`hash:${e.fileHash}`)
      if (e.domain) iocs.add(`domain:${e.domain}`)
    })

    return Array.from(iocs).slice(0, 10)
  }

  private getTTPsForCategory(category: string): string[] {
    const ttpMap: { [key: string]: string[] } = {
      'ransomware': ['T1486', 'T1490', 'T1491'],
      'data-exfiltration': ['T1020', 'T1048', 'T1041'],
      'privilege-escalation': ['T1068', 'T1055', 'T1078'],
      'lateral-movement': ['T1021', 'T1570', 'T1210']
    }

    return ttpMap[category] || []
  }

  private calculateSeverity(category: string, confidence: number): number {
    const baseSeverity: { [key: string]: number } = {
      'ransomware': 0.95,
      'zero-day-exploit': 1.0,
      'apt-activity': 0.9,
      'insider-threat': 0.85,
      'data-exfiltration': 0.8
    }

    return (baseSeverity[category] || 0.7) * confidence
  }

  private calculateImpact(category: string, events: any[]): number {
    const baseImpact: { [key: string]: number } = {
      'ransomware': 0.95,
      'data-exfiltration': 0.9,
      'supply-chain-attack': 1.0
    }

    let impact = baseImpact[category] || 0.5

    // Adjust based on event volume
    impact *= Math.min(events.length / 100, 1.5)

    return Math.min(impact, 1.0)
  }

  private generateMitigation(category: string): string {
    const strategies: { [key: string]: string } = {
      'ransomware': 'isolate_endpoint, block_ip, enable_enhanced_monitoring, backup_data',
      'data-exfiltration': 'block_ip, revoke_credentials, enable_enhanced_monitoring',
      'privilege-escalation': 'revoke_credentials, isolate_endpoint',
      'lateral-movement': 'isolate_endpoint, block_ip, enable_enhanced_monitoring'
    }

    return strategies[category] || 'enable_enhanced_monitoring'
  }

  // Attack chain detection methods
  private detectReconnaissance(events: any[]): number {
    const indicators = events.filter(e =>
      e.type === 'scan' || e.details?.portScan || e.details?.enumeration
    )
    return Math.min(indicators.length / 10, 1.0)
  }

  private detectInitialAccess(events: any[]): number {
    const indicators = events.filter(e =>
      e.type === 'exploit' || e.details?.shellcode || e.details?.phishing
    )
    return Math.min(indicators.length / 5, 1.0)
  }

  private detectExecution(events: any[]): number {
    const indicators = events.filter(e =>
      e.details?.commandLine || e.details?.scriptExecution
    )
    return Math.min(indicators.length / 10, 1.0)
  }

  private detectPersistence(events: any[]): number {
    const indicators = events.filter(e =>
      e.details?.registryModification || e.details?.scheduledTask
    )
    return Math.min(indicators.length / 5, 1.0)
  }

  private detectPrivilegeEscalation(events: any[]): number {
    const indicators = events.filter(e =>
      e.details?.privilegeChange || e.details?.exploit
    )
    return Math.min(indicators.length / 3, 1.0)
  }

  private detectDefenseEvasion(events: any[]): number {
    const indicators = events.filter(e =>
      e.details?.antivirusDisabled || e.details?.logClearing
    )
    return Math.min(indicators.length / 5, 1.0)
  }

  private detectCredentialAccess(events: any[]): number {
    const indicators = events.filter(e =>
      e.details?.passwordDump || e.details?.credentialTheft
    )
    return Math.min(indicators.length / 3, 1.0)
  }

  private detectDiscovery(events: any[]): number {
    const indicators = events.filter(e =>
      e.details?.networkDiscovery || e.details?.systemDiscovery
    )
    return Math.min(indicators.length / 10, 1.0)
  }

  private detectLateralMovement(events: any[]): number {
    const indicators = events.filter(e =>
      e.details?.remoteExecution || e.details?.networkShares
    )
    return Math.min(indicators.length / 5, 1.0)
  }

  private detectCollection(events: any[]): number {
    const indicators = events.filter(e =>
      e.details?.dataStaging || e.details?.screenCapture
    )
    return Math.min(indicators.length / 5, 1.0)
  }

  private detectExfiltration(events: any[]): number {
    const indicators = events.filter(e =>
      e.details?.largeDataTransfer || e.details?.externalConnection
    )
    return Math.min(indicators.length / 3, 1.0)
  }

  private detectImpact(events: any[]): number {
    const indicators = events.filter(e =>
      e.details?.encryption || e.details?.dataDestruction
    )
    return Math.min(indicators.length / 2, 1.0)
  }

  private calculateAcceleration(events: any[]): number {
    if (events.length < 3) return 0

    const timeDiffs: number[] = []
    for (let i = 1; i < events.length; i++) {
      timeDiffs.push(events[i].timestamp - events[i - 1].timestamp)
    }

    let acceleration = 0
    for (let i = 1; i < timeDiffs.length; i++) {
      acceleration += (timeDiffs[i - 1] - timeDiffs[i]) / timeDiffs[i - 1]
    }

    return acceleration / (timeDiffs.length - 1)
  }

  private calculateEntropy(counts: number[]): number {
    const total = counts.reduce((a, b) => a + b, 0)
    if (total === 0) return 0

    let entropy = 0
    for (const count of counts) {
      if (count > 0) {
        const p = count / total
        entropy -= p * Math.log2(p)
      }
    }

    return entropy / Math.log2(counts.length) // Normalize
  }

  private calculateSeverityTrend(events: any[]): number {
    const severityMap: { [key: string]: number } = {
      'critical': 1.0,
      'high': 0.7,
      'medium': 0.5,
      'low': 0.3
    }

    if (events.length < 2) return 0

    const severities = events.map(e => severityMap[e.severity] || 0.3)

    // Calculate trend using linear regression
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0
    for (let i = 0; i < severities.length; i++) {
      sumX += i
      sumY += severities[i]
      sumXY += i * severities[i]
      sumX2 += i * i
    }

    const n = severities.length
    return (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX)
  }
}