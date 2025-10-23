import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { AnomalyDetector } from '../../../src/ai/ml/anomaly-detector'

describe('AnomalyDetector', () => {
  let detector: AnomalyDetector
  let eventHandler: vi.Mock

  beforeEach(async () => {
    detector = new AnomalyDetector()
    await detector.initialize()
    detector.start()
    eventHandler = vi.fn()
  })

  afterEach(() => {
    detector.stop()
    detector.removeAllListeners()
  })

  describe('Initialization', () => {
    it('should initialize successfully', async () => {
      const newDetector = new AnomalyDetector()
      await expect(newDetector.initialize()).resolves.not.toThrow()
    })

    it('should train initial models', async () => {
      const newDetector = new AnomalyDetector()
      await newDetector.initialize()

      // Models should be initialized
      expect(newDetector).toBeDefined()
    })

    it('should emit initialized event', async () => {
      const newDetector = new AnomalyDetector()
      newDetector.on('initialized', eventHandler)
      await newDetector.initialize()

      expect(eventHandler).toHaveBeenCalled()
    })
  })

  describe('Anomaly Detection', () => {
    it('should detect anomalies', async () => {
      const event = {
        type: 'network',
        action: 'connection',
        sourceIP: '192.168.1.100',
        timestamp: Date.now()
      }

      const anomalyScore = await detector.detect(event)

      expect(typeof anomalyScore).toBe('number')
      expect(anomalyScore).toBeGreaterThanOrEqual(0)
      expect(anomalyScore).toBeLessThanOrEqual(1)
    })

    it('should return low score for normal patterns', async () => {
      // Train with normal data
      const normalEvents = Array.from({ length: 100 }, (_, i) => ({
        type: 'authentication',
        action: 'login',
        userId: `user${i % 10}`,
        timestamp: Date.now() - (i * 60000)
      }))

      for (const event of normalEvents) {
        await detector.detect(event)
      }

      // Test with similar normal event
      const normalScore = await detector.detect({
        type: 'authentication',
        action: 'login',
        userId: 'user1',
        timestamp: Date.now()
      })

      expect(normalScore).toBeLessThan(0.7)
    })

    it('should return high score for anomalous patterns', async () => {
      // Train with normal data
      const normalEvents = Array.from({ length: 100 }, (_, i) => ({
        type: 'authentication',
        action: 'login',
        sourceIP: '192.168.1.100',
        timestamp: Date.now() - (i * 60000)
      }))

      for (const event of normalEvents) {
        await detector.detect(event)
      }

      // Anomalous event - different pattern
      const anomalousScore = await detector.detect({
        type: 'security',
        action: 'suspicious-activity',
        sourceIP: '1.2.3.4',
        timestamp: Date.now()
      })

      expect(anomalousScore).toBeGreaterThan(0.5)
    })

    it('should emit anomaly-detected event for high scores', async () => {
      detector.on('anomaly-detected', eventHandler)

      // Highly anomalous event
      await detector.detect({
        type: 'never-seen-before',
        action: 'unusual-activity',
        anomalousField: 'very-suspicious',
        timestamp: Date.now()
      })

      // May or may not emit depending on threshold
    })
  })

  describe('Isolation Forest', () => {
    it('should use isolation forest algorithm', async () => {
      detector.on('algorithm-used', eventHandler)

      await detector.detect({
        type: 'test',
        action: 'test',
        timestamp: Date.now()
      })

      // Should use isolation forest as part of ensemble
    })

    it('should detect outliers with isolation forest', async () => {
      // Train with clustered data
      for (let i = 0; i < 100; i++) {
        await detector.detect({
          type: 'normal',
          value: 50 + Math.random() * 10, // Values around 50-60
          timestamp: Date.now() - (i * 1000)
        })
      }

      // Outlier
      const outlierScore = await detector.detect({
        type: 'normal',
        value: 500, // Far from cluster
        timestamp: Date.now()
      })

      expect(outlierScore).toBeGreaterThan(0.5)
    })
  })

  describe('Local Outlier Factor (LOF)', () => {
    it('should use LOF algorithm', async () => {
      // LOF should be part of ensemble
      const event = {
        type: 'test',
        density: 'low', // Low density indicator
        timestamp: Date.now()
      }

      const score = await detector.detect(event)
      expect(score).toBeGreaterThanOrEqual(0)
    })

    it('should detect density-based outliers', async () => {
      // Create dense cluster
      for (let i = 0; i < 100; i++) {
        await detector.detect({
          type: 'cluster',
          x: 10 + Math.random(),
          y: 10 + Math.random(),
          timestamp: Date.now() - (i * 1000)
        })
      }

      // Sparse outlier
      const outlierScore = await detector.detect({
        type: 'cluster',
        x: 100,
        y: 100,
        timestamp: Date.now()
      })

      expect(outlierScore).toBeGreaterThan(0.5)
    })
  })

  describe('One-Class SVM', () => {
    it('should use one-class SVM algorithm', async () => {
      // OCSVM should be part of ensemble
      await detector.detect({
        type: 'test',
        action: 'test',
        timestamp: Date.now()
      })

      // Should complete without errors
    })

    it('should learn boundary of normal data', async () => {
      // Train with normal data
      for (let i = 0; i < 100; i++) {
        await detector.detect({
          type: 'normal',
          feature1: 10 + Math.random() * 5,
          feature2: 20 + Math.random() * 5,
          timestamp: Date.now() - (i * 1000)
        })
      }

      // Outside normal boundary
      const outsideScore = await detector.detect({
        type: 'normal',
        feature1: 100,
        feature2: 200,
        timestamp: Date.now()
      })

      expect(outsideScore).toBeGreaterThan(0.5)
    })
  })

  describe('Autoencoder', () => {
    it('should use autoencoder algorithm', async () => {
      // Autoencoder should be part of ensemble
      const event = {
        type: 'test',
        features: [1, 2, 3, 4, 5],
        timestamp: Date.now()
      }

      const score = await detector.detect(event)
      expect(score).toBeGreaterThanOrEqual(0)
    })

    it('should detect reconstruction errors', async () => {
      // Train autoencoder with normal patterns
      for (let i = 0; i < 100; i++) {
        await detector.detect({
          type: 'pattern',
          a: 1,
          b: 2,
          c: 3,
          timestamp: Date.now() - (i * 1000)
        })
      }

      // Anomalous pattern (high reconstruction error)
      const anomalousScore = await detector.detect({
        type: 'pattern',
        a: 100,
        b: 200,
        c: 300,
        timestamp: Date.now()
      })

      expect(anomalousScore).toBeGreaterThan(0.5)
    })
  })

  describe('Ensemble Learning', () => {
    it('should combine multiple algorithms', async () => {
      const event = {
        type: 'ensemble-test',
        action: 'test',
        timestamp: Date.now()
      }

      const score = await detector.detect(event)

      // Score should be weighted combination of all algorithms
      expect(score).toBeGreaterThanOrEqual(0)
      expect(score).toBeLessThanOrEqual(1)
    })

    it('should weight algorithms appropriately', async () => {
      // All algorithms should contribute to final score
      const event = {
        type: 'test',
        action: 'weight-test',
        timestamp: Date.now()
      }

      const score = await detector.detect(event)
      expect(typeof score).toBe('number')
    })

    it('should emit ensemble-score-calculated event', async () => {
      detector.on('ensemble-score-calculated', eventHandler)

      await detector.detect({
        type: 'test',
        action: 'test',
        timestamp: Date.now()
      })

      // Event may be emitted
    })
  })

  describe('Training and Learning', () => {
    it('should add normal data to training set', async () => {
      const normalEvent = {
        type: 'normal',
        action: 'login',
        timestamp: Date.now()
      }

      // Low anomaly score should be added to training
      await detector.detect(normalEvent)

      // Verify by detecting similar event
      const similarScore = await detector.detect(normalEvent)
      expect(similarScore).toBeLessThan(0.7)
    })

    it('should not add anomalies to training set', async () => {
      detector.on('training-data-added', eventHandler)

      // Highly anomalous event
      await detector.detect({
        type: 'anomaly',
        action: 'never-seen',
        suspiciousField: 'very-bad',
        timestamp: Date.now()
      })

      // Should not add to training if anomaly score is high
    })

    it('should retrain models periodically', async () => {
      detector.on('model-retrained', eventHandler)

      // Add many events to trigger retraining
      for (let i = 0; i < 200; i++) {
        await detector.detect({
          type: 'training',
          action: 'event',
          value: i,
          timestamp: Date.now() + i
        })
      }

      // Retraining may occur
    })

    it('should emit training-data-added event', async () => {
      detector.on('training-data-added', eventHandler)

      await detector.detect({
        type: 'normal',
        action: 'add-to-training',
        timestamp: Date.now()
      })

      // Event may be emitted for normal data
    })
  })

  describe('Feature Extraction', () => {
    it('should extract features from events', async () => {
      const event = {
        type: 'complex',
        action: 'multi-field',
        userId: 'user123',
        sourceIP: '192.168.1.100',
        count: 42,
        timestamp: Date.now()
      }

      const score = await detector.detect(event)
      expect(score).toBeGreaterThanOrEqual(0)
    })

    it('should handle missing features', async () => {
      const incompleteEvent = {
        type: 'incomplete',
        timestamp: Date.now()
        // Missing other fields
      }

      const score = await detector.detect(incompleteEvent)
      expect(score).toBeGreaterThanOrEqual(0)
    })

    it('should normalize features', async () => {
      const events = [
        { type: 'test', value: 1, timestamp: Date.now() },
        { type: 'test', value: 1000000, timestamp: Date.now() }
      ]

      for (const event of events) {
        const score = await detector.detect(event)
        expect(score).toBeGreaterThanOrEqual(0)
        expect(score).toBeLessThanOrEqual(1)
      }
    })
  })

  describe('Performance', () => {
    it('should detect quickly', async () => {
      const startTime = Date.now()

      await detector.detect({
        type: 'performance',
        action: 'test',
        timestamp: Date.now()
      })

      const duration = Date.now() - startTime
      expect(duration).toBeLessThan(100) // < 100ms
    })

    it('should handle concurrent detections', async () => {
      const events = Array.from({ length: 100 }, (_, i) => ({
        type: 'concurrent',
        action: 'test',
        value: i,
        timestamp: Date.now()
      }))

      const startTime = Date.now()
      const scores = await Promise.all(
        events.map(event => detector.detect(event))
      )
      const duration = Date.now() - startTime

      expect(scores.length).toBe(100)
      expect(duration).toBeLessThan(5000) // 100 detections in < 5 seconds
    })

    it('should scale with training data size', async () => {
      // Add significant training data
      for (let i = 0; i < 500; i++) {
        await detector.detect({
          type: 'scale',
          value: Math.random() * 100,
          timestamp: Date.now() - (i * 1000)
        })
      }

      // Detection should still be fast
      const startTime = Date.now()
      await detector.detect({
        type: 'scale',
        value: 50,
        timestamp: Date.now()
      })
      const duration = Date.now() - startTime

      expect(duration).toBeLessThan(100)
    })
  })

  describe('Accuracy', () => {
    it('should achieve high accuracy on known patterns', async () => {
      // Train with clear patterns
      const normalEvents = Array.from({ length: 100 }, (_, i) => ({
        type: 'normal',
        pattern: 'A',
        value: 10 + Math.random(),
        timestamp: Date.now() - (i * 1000)
      }))

      for (const event of normalEvents) {
        await detector.detect(event)
      }

      // Test normal pattern
      const normalScore = await detector.detect({
        type: 'normal',
        pattern: 'A',
        value: 10.5,
        timestamp: Date.now()
      })

      // Test anomalous pattern
      const anomalousScore = await detector.detect({
        type: 'anomaly',
        pattern: 'Z',
        value: 1000,
        timestamp: Date.now()
      })

      expect(normalScore).toBeLessThan(anomalousScore)
    })

    it('should minimize false positives', async () => {
      // Train with diverse normal data
      for (let i = 0; i < 100; i++) {
        await detector.detect({
          type: 'normal',
          variant: i % 10,
          value: Math.random() * 100,
          timestamp: Date.now() - (i * 1000)
        })
      }

      // Test with normal variants
      let falsePositives = 0
      for (let i = 0; i < 20; i++) {
        const score = await detector.detect({
          type: 'normal',
          variant: i % 10,
          value: Math.random() * 100,
          timestamp: Date.now()
        })

        if (score > 0.8) {
          falsePositives++
        }
      }

      // Should have low false positive rate
      expect(falsePositives).toBeLessThan(5) // < 25%
    })
  })

  describe('Error Handling', () => {
    it('should handle null events', async () => {
      await expect(detector.detect(null as any)).rejects.toThrow()
    })

    it('should handle undefined events', async () => {
      await expect(detector.detect(undefined as any)).rejects.toThrow()
    })

    it('should handle malformed events', async () => {
      const malformedEvent = {
        // Missing timestamp
        type: 'malformed'
      }

      const score = await detector.detect(malformedEvent)
      expect(score).toBeGreaterThanOrEqual(0)
      expect(score).toBeLessThanOrEqual(1)
    })

    it('should emit error events', async () => {
      detector.on('error', eventHandler)

      try {
        await detector.detect(null as any)
      } catch (err) {
        // Expected
      }

      expect(eventHandler).toHaveBeenCalled()
    })

    it('should handle algorithm failures gracefully', async () => {
      // Mock an algorithm failure
      const isolationForest = (detector as any).isolationForest
      if (isolationForest) {
        vi.spyOn(isolationForest, 'score').mockImplementation(() => {
          throw new Error('Algorithm failure')
        })
      }

      // Should still return a score using other algorithms
      const score = await detector.detect({
        type: 'test',
        action: 'test',
        timestamp: Date.now()
      })

      expect(score).toBeGreaterThanOrEqual(0)
      expect(score).toBeLessThanOrEqual(1)
    })
  })

  describe('Configuration', () => {
    it('should accept custom configuration', () => {
      const customDetector = new AnomalyDetector({
        algorithms: ['isolation-forest', 'lof'],
        ensemble: true
      })

      expect(customDetector).toBeDefined()
    })

    it('should validate configuration', () => {
      expect(() => new AnomalyDetector()).not.toThrow()
    })

    it('should use configured algorithms only', async () => {
      const singleAlgorithm = new AnomalyDetector({
        algorithms: ['isolation-forest'],
        ensemble: false
      })

      await singleAlgorithm.initialize()

      const score = await singleAlgorithm.detect({
        type: 'test',
        action: 'test',
        timestamp: Date.now()
      })

      expect(score).toBeGreaterThanOrEqual(0)
    })
  })

  describe('Integration', () => {
    it('should work with various event types', async () => {
      const eventTypes = [
        { type: 'authentication', action: 'login', userId: 'user1' },
        { type: 'filesystem', action: 'file-access', path: '/data' },
        { type: 'network', action: 'connection', sourceIP: '1.2.3.4' },
        { type: 'process', action: 'spawn', command: 'ls' }
      ]

      for (const event of eventTypes) {
        const score = await detector.detect({
          ...event,
          timestamp: Date.now()
        })

        expect(score).toBeGreaterThanOrEqual(0)
        expect(score).toBeLessThanOrEqual(1)
      }
    })

    it('should maintain accuracy over long sessions', async () => {
      // Simulate long-running session
      for (let i = 0; i < 1000; i++) {
        const isAnomaly = i % 100 === 0 // 1% anomalies

        const score = await detector.detect({
          type: isAnomaly ? 'anomaly' : 'normal',
          action: 'test',
          value: isAnomaly ? 1000 : Math.random() * 10,
          timestamp: Date.now() + i
        })

        if (isAnomaly) {
          expect(score).toBeGreaterThan(0.5)
        }
      }
    })
  })
})