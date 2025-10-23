/**
 * AI Anomaly Detector - Advanced Machine Learning for Anomaly Detection
 *
 * Uses multiple ML algorithms:
 * - Isolation Forest
 * - Local Outlier Factor (LOF)
 * - One-Class SVM
 * - Autoencoder Neural Network
 *
 * Ensemble approach for maximum accuracy
 */

import { EventEmitter } from 'events'

export interface Anomaly {
  id: string
  timestamp: Date
  data: any
  anomalyScore: number
  algorithm: string
  features: number[]
  explanation: string
}

export interface AnomalyModel {
  type: 'isolation-forest' | 'lof' | 'ocsvm' | 'autoencoder'
  trained: boolean
  lastUpdated: Date
  performance: number
}

export class AnomalyDetector extends EventEmitter {
  private models: Map<string, AnomalyModel> = new Map()
  private trainingData: number[][] = []
  private isActive: boolean = false

  // Isolation Forest parameters
  private trees: IsolationTree[] = []
  private numTrees: number = 100
  private subsampleSize: number = 256

  // LOF parameters
  private neighbors: number = 20
  private historicalData: number[][] = []

  // Autoencoder
  private autoencoderWeights: {
    encoder: number[][][]
    decoder: number[][][]
  } | null = null

  // Ensemble weights
  private ensembleWeights = {
    'isolation-forest': 0.3,
    'lof': 0.3,
    'ocsvm': 0.2,
    'autoencoder': 0.2
  }

  constructor() {
    super()
  }

  /**
   * Initialize the anomaly detector
   * Loads models and starts monitoring
   */
  public async initialize(): Promise<void> {
    await this.loadModel()
    this.start()
    this.emit('initialized')
  }

  public async loadModel(): Promise<void> {
    // Initialize models
    this.models.set('isolation-forest', {
      type: 'isolation-forest',
      trained: false,
      lastUpdated: new Date(),
      performance: 0
    })

    this.models.set('lof', {
      type: 'lof',
      trained: false,
      lastUpdated: new Date(),
      performance: 0
    })

    this.models.set('ocsvm', {
      type: 'ocsvm',
      trained: false,
      lastUpdated: new Date(),
      performance: 0
    })

    this.models.set('autoencoder', {
      type: 'autoencoder',
      trained: false,
      lastUpdated: new Date(),
      performance: 0
    })

    // Train initial models with baseline data
    await this.trainInitialModels()

    this.emit('models-loaded')
  }

  public start(): void {
    this.isActive = true
    this.startContinuousMonitoring()
    this.emit('started')
  }

  public stop(): void {
    this.isActive = false
    this.emit('stopped')
  }

  /**
   * Detect anomalies in event
   */
  public async detect(event: any): Promise<number> {
    const features = this.extractFeatures(event)

    // Run all detection algorithms
    const scores = await Promise.all([
      this.isolationForestScore(features),
      this.lofScore(features),
      this.ocsvmScore(features),
      this.autoencoderScore(features)
    ])

    // Ensemble combination
    const anomalyScore =
      scores[0] * this.ensembleWeights['isolation-forest'] +
      scores[1] * this.ensembleWeights['lof'] +
      scores[2] * this.ensembleWeights['ocsvm'] +
      scores[3] * this.ensembleWeights['autoencoder']

    // Store for training
    if (anomalyScore < 0.7) {
      // Likely normal - add to training data
      this.trainingData.push(features)
      this.historicalData.push(features)

      // Limit size
      if (this.trainingData.length > 10000) {
        this.trainingData.shift()
      }
      if (this.historicalData.length > 5000) {
        this.historicalData.shift()
      }
    }

    return anomalyScore
  }

  /**
   * Detect anomalies in system state
   */
  public async detectAnomalies(systemState: any): Promise<Anomaly[]> {
    const anomalies: Anomaly[] = []

    // Extract features from system state
    const features = this.extractSystemFeatures(systemState)

    // Detect using ensemble
    const score = await this.detect(systemState)

    if (score > 0.7) {
      const anomaly: Anomaly = {
        id: this.generateId(),
        timestamp: new Date(),
        data: systemState,
        anomalyScore: score,
        algorithm: 'ensemble',
        features,
        explanation: this.explainAnomaly(features, score)
      }

      anomalies.push(anomaly)
    }

    return anomalies
  }

  /**
   * Update models with feedback
   */
  public async updateModel(event: any): Promise<void> {
    const features = this.extractFeatures(event)
    const isAnomaly = event.severity === 'critical' || event.severity === 'high'

    if (!isAnomaly) {
      // Add to normal training data
      this.trainingData.push(features)
    }

    // Retrain periodically
    if (this.trainingData.length >= 1000) {
      await this.retrainModels()
    }
  }

  /**
   * Isolation Forest anomaly score
   */
  private async isolationForestScore(features: number[]): Promise<number> {
    if (this.trees.length === 0) {
      return 0.5 // Not trained yet
    }

    // Calculate average path length across all trees
    let totalPathLength = 0

    for (const tree of this.trees) {
      const pathLength = this.isolationTreePathLength(tree, features)
      totalPathLength += pathLength
    }

    const avgPathLength = totalPathLength / this.trees.length

    // Calculate anomaly score
    const c = this.calculateC(this.subsampleSize)
    return Math.pow(2, -avgPathLength / c)
  }

  /**
   * Local Outlier Factor score
   */
  private async lofScore(features: number[]): Promise<number> {
    if (this.historicalData.length < this.neighbors) {
      return 0.5 // Not enough data
    }

    // Find k-nearest neighbors
    const distances = this.historicalData.map((point, idx) => ({
      index: idx,
      distance: this.euclideanDistance(features, point)
    }))

    distances.sort((a, b) => a.distance - b.distance)
    const kNearest = distances.slice(0, this.neighbors)

    // Calculate local reachability density
    const lrd = this.calculateLRD(features, kNearest)

    // Calculate LOF
    let lofSum = 0
    for (const neighbor of kNearest) {
      const neighborLRD = this.calculateLRD(
        this.historicalData[neighbor.index],
        this.findKNearest(this.historicalData[neighbor.index])
      )
      lofSum += neighborLRD / lrd
    }

    const lof = lofSum / this.neighbors

    // Normalize to 0-1 range
    return Math.min(Math.max(lof - 1, 0), 1)
  }

  /**
   * One-Class SVM score (simplified RBF kernel)
   */
  private async ocsvmScore(features: number[]): Promise<number> {
    if (this.trainingData.length < 10) {
      return 0.5
    }

    // Calculate kernel similarity with training data
    const gamma = 1 / features.length
    let maxSimilarity = 0

    for (const trainingPoint of this.trainingData) {
      const similarity = this.rbfKernel(features, trainingPoint, gamma)
      maxSimilarity = Math.max(maxSimilarity, similarity)
    }

    // Anomaly score is inverse of similarity
    return 1 - maxSimilarity
  }

  /**
   * Autoencoder reconstruction error
   */
  private async autoencoderScore(features: number[]): Promise<number> {
    if (!this.autoencoderWeights) {
      await this.trainAutoencoder()
    }

    if (!this.autoencoderWeights) {
      return 0.5
    }

    // Forward pass through encoder
    let encoded = features
    for (const layer of this.autoencoderWeights.encoder) {
      encoded = this.matrixMultiply(encoded, layer)
      encoded = encoded.map(x => Math.max(0, x)) // ReLU
    }

    // Forward pass through decoder
    let decoded = encoded
    for (const layer of this.autoencoderWeights.decoder) {
      decoded = this.matrixMultiply(decoded, layer)
      decoded = decoded.map(x => Math.max(0, x)) // ReLU
    }

    // Calculate reconstruction error
    const error = this.calculateMSE(features, decoded)

    // Normalize to 0-1 range
    return Math.min(error, 1)
  }

  /**
   * Extract features from event
   */
  private extractFeatures(event: any): number[] {
    const features: number[] = []

    // Temporal features
    features.push(new Date(event.timestamp || Date.now()).getHours() / 24)
    features.push(new Date(event.timestamp || Date.now()).getDay() / 7)

    // Event characteristics
    features.push(this.encodeSeverity(event.severity))
    features.push(event.confidence || 0.5)

    // Source/destination features
    features.push(event.sourceIP ? this.hashToNumber(event.sourceIP) : 0.5)
    features.push(event.destinationIP ? this.hashToNumber(event.destinationIP) : 0.5)
    features.push((event.port || 0) / 65535)

    // File features
    features.push((event.fileSize || 0) / 1000000000)
    features.push(event.filePath ? 1 : 0)

    // User features
    features.push(event.userId ? 1 : 0)
    features.push(event.privileged ? 1 : 0)

    // Network features
    features.push((event.bytesTransferred || 0) / 1000000000)
    features.push((event.packetsTransferred || 0) / 100000)

    // Process features
    features.push(event.processId ? 1 : 0)
    features.push(event.cpuUsage || 0)
    features.push(event.memoryUsage || 0)

    return features
  }

  /**
   * Extract features from system state
   */
  private extractSystemFeatures(systemState: any): number[] {
    const features: number[] = []

    // CPU metrics
    features.push((systemState.cpuUsage?.user || 0) / 100)
    features.push((systemState.cpuUsage?.system || 0) / 100)

    // Memory metrics
    features.push((systemState.memoryUsage?.heapUsed || 0) / 1000000000)
    features.push((systemState.memoryUsage?.external || 0) / 1000000000)

    // Network metrics
    features.push((systemState.networkConnections?.length || 0) / 1000)

    // Process metrics
    features.push((systemState.runningProcesses?.length || 0) / 1000)

    // Time features
    features.push(new Date().getHours() / 24)
    features.push(new Date().getDay() / 7)

    return features
  }

  /**
   * Train initial models with baseline data
   */
  private async trainInitialModels(): Promise<void> {
    // Generate synthetic normal data for initial training
    const syntheticData = this.generateSyntheticNormalData(1000)
    this.trainingData = syntheticData
    this.historicalData = [...syntheticData]

    // Train Isolation Forest
    await this.trainIsolationForest()

    // Train Autoencoder
    await this.trainAutoencoder()

    this.emit('initial-training-complete')
  }

  /**
   * Retrain all models
   */
  private async retrainModels(): Promise<void> {
    await Promise.all([
      this.trainIsolationForest(),
      this.trainAutoencoder()
    ])

    // Clear training buffer
    this.trainingData = this.trainingData.slice(-1000)

    this.emit('models-retrained')
  }

  /**
   * Train Isolation Forest
   */
  private async trainIsolationForest(): Promise<void> {
    this.trees = []

    for (let i = 0; i < this.numTrees; i++) {
      // Sample data
      const sample = this.randomSample(this.trainingData, this.subsampleSize)

      // Build tree
      const tree = this.buildIsolationTree(sample, 0, Math.ceil(Math.log2(this.subsampleSize)))

      this.trees.push(tree)
    }

    const model = this.models.get('isolation-forest')
    if (model) {
      model.trained = true
      model.lastUpdated = new Date()
    }
  }

  /**
   * Build isolation tree recursively
   */
  private buildIsolationTree(data: number[][], depth: number, maxDepth: number): IsolationTree {
    if (depth >= maxDepth || data.length <= 1) {
      return {
        isLeaf: true,
        size: data.length
      }
    }

    // Random feature and split value
    const feature = Math.floor(Math.random() * data[0].length)
    const values = data.map(point => point[feature])
    const min = Math.min(...values)
    const max = Math.max(...values)
    const splitValue = min + Math.random() * (max - min)

    // Split data
    const left = data.filter(point => point[feature] < splitValue)
    const right = data.filter(point => point[feature] >= splitValue)

    return {
      isLeaf: false,
      feature,
      splitValue,
      left: this.buildIsolationTree(left, depth + 1, maxDepth),
      right: this.buildIsolationTree(right, depth + 1, maxDepth)
    }
  }

  /**
   * Calculate path length in isolation tree
   */
  private isolationTreePathLength(tree: IsolationTree, point: number[], depth: number = 0): number {
    if (tree.isLeaf) {
      return depth + this.calculateC(tree.size || 1)
    }

    if (point[tree.feature!] < tree.splitValue!) {
      return this.isolationTreePathLength(tree.left!, point, depth + 1)
    } else {
      return this.isolationTreePathLength(tree.right!, point, depth + 1)
    }
  }

  /**
   * Train autoencoder
   */
  private async trainAutoencoder(): Promise<void> {
    if (this.trainingData.length < 100) {
      return
    }

    const inputSize = this.trainingData[0].length
    const hiddenSize = Math.floor(inputSize / 2)

    // Initialize weights
    this.autoencoderWeights = {
      encoder: [
        this.initializeWeights(inputSize, hiddenSize),
        this.initializeWeights(hiddenSize, Math.floor(hiddenSize / 2))
      ],
      decoder: [
        this.initializeWeights(Math.floor(hiddenSize / 2), hiddenSize),
        this.initializeWeights(hiddenSize, inputSize)
      ]
    }

    // Simple training loop
    const epochs = 50
    const learningRate = 0.01

    for (let epoch = 0; epoch < epochs; epoch++) {
      for (const dataPoint of this.trainingData) {
        // Forward pass
        let encoded = dataPoint
        for (const layer of this.autoencoderWeights.encoder) {
          encoded = this.matrixMultiply(encoded, layer)
          encoded = encoded.map(x => Math.max(0, x))
        }

        let decoded = encoded
        for (const layer of this.autoencoderWeights.decoder) {
          decoded = this.matrixMultiply(decoded, layer)
          decoded = decoded.map(x => Math.max(0, x))
        }

        // Backward pass (simplified)
        const error = dataPoint.map((val, i) => val - decoded[i])

        // Update decoder weights
        for (let i = 0; i < this.autoencoderWeights.decoder[0].length; i++) {
          for (let j = 0; j < this.autoencoderWeights.decoder[0][i].length; j++) {
            this.autoencoderWeights.decoder[0][i][j] += learningRate * error[j] * encoded[i]
          }
        }
      }
    }

    const model = this.models.get('autoencoder')
    if (model) {
      model.trained = true
      model.lastUpdated = new Date()
    }
  }

  /**
   * Continuous monitoring
   */
  private startContinuousMonitoring(): void {
    setInterval(() => {
      if (!this.isActive) return

      // Retrain models periodically
      if (this.trainingData.length >= 1000) {
        this.retrainModels()
      }

    }, 3600000) // Every hour
  }

  /**
   * Explain anomaly
   */
  private explainAnomaly(features: number[], score: number): string {
    const explanations: string[] = []

    if (score > 0.9) {
      explanations.push('Highly unusual pattern detected')
    } else if (score > 0.7) {
      explanations.push('Anomalous behavior detected')
    }

    // Feature-specific explanations
    if (features[0] > 0.9 || features[0] < 0.1) {
      explanations.push('Unusual time of day')
    }

    if (features[3] < 0.3) {
      explanations.push('Low confidence in normal behavior')
    }

    return explanations.join('; ')
  }

  // Helper methods
  private euclideanDistance(a: number[], b: number[]): number {
    let sum = 0
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      sum += Math.pow(a[i] - b[i], 2)
    }
    return Math.sqrt(sum)
  }

  private calculateLRD(point: number[], neighbors: any[]): number {
    let reachDistSum = 0

    for (const neighbor of neighbors) {
      const dist = neighbor.distance
      const kDist = this.calculateKDistance(neighbor.index)
      reachDistSum += Math.max(dist, kDist)
    }

    return neighbors.length / reachDistSum
  }

  private findKNearest(point: number[]): any[] {
    return this.historicalData
      .map((p, idx) => ({ index: idx, distance: this.euclideanDistance(point, p) }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, this.neighbors)
  }

  private calculateKDistance(index: number): number {
    const point = this.historicalData[index]
    const neighbors = this.findKNearest(point)
    return neighbors[neighbors.length - 1].distance
  }

  private rbfKernel(x: number[], y: number[], gamma: number): number {
    const dist = this.euclideanDistance(x, y)
    return Math.exp(-gamma * dist * dist)
  }

  private matrixMultiply(vector: number[], matrix: number[][]): number[] {
    const result: number[] = []

    for (let j = 0; j < matrix[0].length; j++) {
      let sum = 0
      for (let i = 0; i < vector.length; i++) {
        sum += vector[i] * matrix[i][j]
      }
      result.push(sum)
    }

    return result
  }

  private calculateMSE(a: number[], b: number[]): number {
    let sum = 0
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      sum += Math.pow(a[i] - b[i], 2)
    }
    return sum / Math.min(a.length, b.length)
  }

  private calculateC(n: number): number {
    if (n <= 1) return 0
    return 2 * (Math.log(n - 1) + 0.5772156649) - (2 * (n - 1) / n)
  }

  private randomSample(data: number[][], size: number): number[][] {
    const sample: number[][] = []
    const indices = new Set<number>()

    while (sample.length < Math.min(size, data.length)) {
      const idx = Math.floor(Math.random() * data.length)
      if (!indices.has(idx)) {
        indices.add(idx)
        sample.push([...data[idx]])
      }
    }

    return sample
  }

  private generateSyntheticNormalData(count: number): number[][] {
    const data: number[][] = []

    for (let i = 0; i < count; i++) {
      const point: number[] = []

      // Generate normal-looking features
      point.push(Math.random()) // Time
      point.push(Math.random()) // Day of week
      point.push(0.2 + Math.random() * 0.3) // Severity (low to medium)
      point.push(0.7 + Math.random() * 0.3) // Confidence (high)

      // Add more features
      for (let j = 0; j < 11; j++) {
        point.push(Math.random() * 0.5) // Normal ranges
      }

      data.push(point)
    }

    return data
  }

  private initializeWeights(inputSize: number, outputSize: number): number[][] {
    const weights: number[][] = []
    const std = Math.sqrt(2.0 / inputSize)

    for (let i = 0; i < inputSize; i++) {
      weights[i] = []
      for (let j = 0; j < outputSize; j++) {
        weights[i][j] = (Math.random() * 2 - 1) * std
      }
    }

    return weights
  }

  private generateId(): string {
    return `anomaly-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  }

  private hashToNumber(str: string): number {
    let hash = 0
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i)
      hash |= 0
    }
    return Math.abs(hash) / 2147483647
  }

  private encodeSeverity(severity: string): number {
    const map: { [key: string]: number } = {
      'critical': 1.0,
      'high': 0.7,
      'medium': 0.5,
      'low': 0.3
    }
    return map[severity] || 0.5
  }
}

interface IsolationTree {
  isLeaf: boolean
  feature?: number
  splitValue?: number
  left?: IsolationTree
  right?: IsolationTree
  size?: number
}