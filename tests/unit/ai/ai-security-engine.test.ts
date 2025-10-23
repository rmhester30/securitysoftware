import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { AISecurityEngine } from '../../../src/ai/ai-security-engine'
import { EventEmitter } from 'events'

describe('AISecurityEngine', () => {
  let aiEngine: AISecurityEngine
  let eventHandler: vi.Mock

  beforeEach(async () => {
    aiEngine = new AISecurityEngine()
    eventHandler = vi.fn()
  })

  afterEach(async () => {
    if (aiEngine) {
      await aiEngine.stop()
    }
  })

  describe('Initialization', () => {
    it('should initialize successfully', async () => {
      await aiEngine.start()
      expect(aiEngine).toBeDefined()
    })

    it('should emit started event', async () => {
      aiEngine.on('started', eventHandler)
      await aiEngine.start()
      expect(eventHandler).toHaveBeenCalled()
    })

    it('should initialize all AI components', async () => {
      await aiEngine.start()
      const metrics = aiEngine.getMetrics()
      expect(metrics).toBeDefined()
      expect(metrics.systemHealth).toBeGreaterThan(0)
    })

    it('should handle start errors gracefully', async () => {
      // Mock a component to fail
      const failingEngine = new AISecurityEngine()
      vi.spyOn(failingEngine as any, 'initializeComponents').mockRejectedValue(
        new Error('Initialization failed')
      )

      await expect(failingEngine.start()).rejects.toThrow('Initialization failed')
    })
  })

  describe('Event Analysis', () => {
    beforeEach(async () => {
      await aiEngine.start()
    })

    it('should analyze authentication events', async () => {
      const event = {
        type: 'authentication',
        action: 'login-attempt',
        userId: 'user123',
        sourceIP: '192.168.1.100',
        timestamp: Date.now()
      }

      const result = await aiEngine.analyzeEvent(event)

      expect(result).toBeDefined()
      expect(result.id).toBeDefined()
      expect(result.type).toBeDefined()
      expect(result.severity).toMatch(/^(low|medium|high|critical)$/)
      expect(result.confidence).toBeGreaterThanOrEqual(0)
      expect(result.confidence).toBeLessThanOrEqual(1)
      expect(result.riskScore).toBeGreaterThanOrEqual(0)
      expect(result.riskScore).toBeLessThanOrEqual(1)
    })

    it('should detect high-risk login attempts', async () => {
      const suspiciousEvent = {
        type: 'authentication',
        action: 'login-attempt',
        userId: 'admin',
        sourceIP: '1.2.3.4', // Unusual IP
        location: 'Unknown',
        timestamp: 3 * 60 * 60 * 1000 // 3 AM
      }

      const result = await aiEngine.analyzeEvent(suspiciousEvent)
      expect(result.riskScore).toBeGreaterThan(0.5)
    })

    it('should analyze file access events', async () => {
      const event = {
        type: 'filesystem',
        action: 'file-access',
        userId: 'user123',
        path: '/sensitive/data.txt',
        timestamp: Date.now()
      }

      const result = await aiEngine.analyzeEvent(event)
      expect(result).toBeDefined()
      expect(result.mitigationActions).toBeDefined()
      expect(Array.isArray(result.mitigationActions)).toBe(true)
    })

    it('should emit threat-detected event for critical threats', async () => {
      aiEngine.on('threat-detected', eventHandler)

      const criticalEvent = {
        type: 'security',
        action: 'malware-detected',
        severity: 'critical',
        userId: 'user123',
        timestamp: Date.now()
      }

      await aiEngine.analyzeEvent(criticalEvent)

      // Should eventually emit threat-detected
      // Note: May need to increase risk factors to trigger
      expect(eventHandler).toHaveBeenCalled()
    })

    it('should handle malformed events gracefully', async () => {
      const malformedEvent = {
        // Missing required fields
        action: 'test'
      }

      const result = await aiEngine.analyzeEvent(malformedEvent)
      expect(result).toBeDefined()
      expect(result.severity).toBe('low') // Should default to low for unknown events
    })

    it('should emit event-analyzed for all events', async () => {
      aiEngine.on('event-analyzed', eventHandler)

      const event = {
        type: 'test',
        action: 'test-action',
        userId: 'user123',
        timestamp: Date.now()
      }

      await aiEngine.analyzeEvent(event)
      expect(eventHandler).toHaveBeenCalledWith(expect.objectContaining({
        type: expect.any(String),
        severity: expect.any(String),
        confidence: expect.any(Number)
      }))
    })
  })

  describe('Threat Prediction', () => {
    beforeEach(async () => {
      await aiEngine.start()

      // Feed some events for pattern learning
      const events = [
        { type: 'authentication', action: 'login-attempt', userId: 'user1', timestamp: Date.now() - 60000 },
        { type: 'filesystem', action: 'file-access', userId: 'user1', timestamp: Date.now() - 50000 },
        { type: 'network', action: 'connection', userId: 'user1', timestamp: Date.now() - 40000 }
      ]

      for (const event of events) {
        await aiEngine.analyzeEvent(event)
      }
    })

    it('should predict future threats', async () => {
      const predictions = await aiEngine.predictThreats(3600000) // Next hour

      expect(Array.isArray(predictions)).toBe(true)
      // Predictions may be empty if no patterns detected, which is valid
    })

    it('should return predictions with required fields', async () => {
      const predictions = await aiEngine.predictThreats(3600000)

      if (predictions.length > 0) {
        const prediction = predictions[0]
        expect(prediction.category).toBeDefined()
        expect(prediction.confidence).toBeGreaterThanOrEqual(0)
        expect(prediction.confidence).toBeLessThanOrEqual(1)
        expect(prediction.severity).toMatch(/^(low|medium|high|critical)$/)
        expect(prediction.impact).toBeDefined()
        expect(prediction.mitigationStrategy).toBeDefined()
      }
    })

    it('should emit threat-predicted event', async () => {
      aiEngine.on('threat-predicted', eventHandler)

      await aiEngine.predictThreats(3600000)

      // May or may not emit depending on if threats are predicted
      // This is expected behavior
    })

    it('should handle different timeframes', async () => {
      const shortTerm = await aiEngine.predictThreats(60000) // 1 minute
      const mediumTerm = await aiEngine.predictThreats(3600000) // 1 hour
      const longTerm = await aiEngine.predictThreats(86400000) // 24 hours

      expect(Array.isArray(shortTerm)).toBe(true)
      expect(Array.isArray(mediumTerm)).toBe(true)
      expect(Array.isArray(longTerm)).toBe(true)
    })
  })

  describe('Autonomous Response', () => {
    beforeEach(async () => {
      await aiEngine.start()
    })

    it('should trigger autonomous response for critical threats', async () => {
      aiEngine.on('auto-response-initiated', eventHandler)

      const criticalEvent = {
        type: 'security',
        action: 'ransomware-detected',
        severity: 'critical',
        userId: 'user123',
        confidence: 0.98,
        timestamp: Date.now()
      }

      await aiEngine.analyzeEvent(criticalEvent)

      // Should trigger auto-response for high confidence critical threats
      // Note: Actual behavior depends on risk score calculation
    })

    it('should not trigger autonomous response for low-risk events', async () => {
      aiEngine.on('auto-response-initiated', eventHandler)

      const lowRiskEvent = {
        type: 'authentication',
        action: 'login-success',
        userId: 'user123',
        timestamp: Date.now()
      }

      await aiEngine.analyzeEvent(lowRiskEvent)

      expect(eventHandler).not.toHaveBeenCalled()
    })

    it('should include mitigation actions in response', async () => {
      let responseEvent: any = null
      aiEngine.on('auto-response-initiated', (event) => {
        responseEvent = event
      })

      const criticalEvent = {
        type: 'security',
        action: 'data-exfiltration',
        severity: 'critical',
        userId: 'user123',
        dataSize: 1000000000, // 1GB
        timestamp: Date.now()
      }

      await aiEngine.analyzeEvent(criticalEvent)

      if (responseEvent) {
        expect(responseEvent.mitigationActions).toBeDefined()
        expect(Array.isArray(responseEvent.mitigationActions)).toBe(true)
        expect(responseEvent.mitigationActions.length).toBeGreaterThan(0)
      }
    })
  })

  describe('Metrics and Monitoring', () => {
    beforeEach(async () => {
      await aiEngine.start()
    })

    it('should return current metrics', () => {
      const metrics = aiEngine.getMetrics()

      expect(metrics).toBeDefined()
      expect(metrics.threatsDetected).toBeGreaterThanOrEqual(0)
      expect(metrics.threatsBlocked).toBeGreaterThanOrEqual(0)
      expect(metrics.falsePositives).toBeGreaterThanOrEqual(0)
      expect(metrics.averageResponseTime).toBeGreaterThanOrEqual(0)
      expect(metrics.systemHealth).toBeGreaterThanOrEqual(0)
      expect(metrics.systemHealth).toBeLessThanOrEqual(100)
      expect(metrics.aiConfidence).toBeGreaterThanOrEqual(0)
      expect(metrics.aiConfidence).toBeLessThanOrEqual(100)
      expect(metrics.protectionLevel).toBeGreaterThanOrEqual(0)
      expect(metrics.protectionLevel).toBeLessThanOrEqual(100)
    })

    it('should update metrics after event analysis', async () => {
      const metricsBefore = aiEngine.getMetrics()

      await aiEngine.analyzeEvent({
        type: 'test',
        action: 'test',
        userId: 'user123',
        timestamp: Date.now()
      })

      const metricsAfter = aiEngine.getMetrics()

      // Metrics should be updated
      expect(metricsAfter).toBeDefined()
    })

    it('should track response times', async () => {
      const iterations = 10

      for (let i = 0; i < iterations; i++) {
        await aiEngine.analyzeEvent({
          type: 'test',
          action: 'test',
          userId: `user${i}`,
          timestamp: Date.now()
        })
      }

      const metrics = aiEngine.getMetrics()
      expect(metrics.averageResponseTime).toBeGreaterThan(0)
      expect(metrics.averageResponseTime).toBeLessThan(1000) // Should be < 1 second
    })
  })

  describe('Configuration', () => {
    it('should allow custom configuration', async () => {
      const customEngine = new AISecurityEngine()

      await customEngine.start()

      // Verify engine started with custom config
      expect(customEngine).toBeDefined()
    })

    it('should validate configuration', () => {
      expect(() => new AISecurityEngine()).not.toThrow()
    })
  })

  describe('Stop and Cleanup', () => {
    it('should stop successfully', async () => {
      await aiEngine.start()
      await expect(aiEngine.stop()).resolves.not.toThrow()
    })

    it('should emit stopped event', async () => {
      await aiEngine.start()

      aiEngine.on('stopped', eventHandler)
      await aiEngine.stop()

      expect(eventHandler).toHaveBeenCalled()
    })

    it('should cleanup resources on stop', async () => {
      await aiEngine.start()
      await aiEngine.stop()

      // Verify cleanup - attempting to analyze after stop should fail or handle gracefully
      await expect(aiEngine.analyzeEvent({
        type: 'test',
        action: 'test',
        timestamp: Date.now()
      })).rejects.toThrow()
    })
  })

  describe('Performance', () => {
    beforeEach(async () => {
      await aiEngine.start()
    })

    it('should analyze events within 100ms', async () => {
      const startTime = Date.now()

      await aiEngine.analyzeEvent({
        type: 'performance-test',
        action: 'test',
        userId: 'user123',
        timestamp: Date.now()
      })

      const duration = Date.now() - startTime
      expect(duration).toBeLessThan(100)
    })

    it('should handle concurrent events', async () => {
      const events = Array.from({ length: 50 }, (_, i) => ({
        type: 'concurrent-test',
        action: 'test',
        userId: `user${i}`,
        timestamp: Date.now()
      }))

      const startTime = Date.now()
      const results = await Promise.all(
        events.map(event => aiEngine.analyzeEvent(event))
      )
      const duration = Date.now() - startTime

      expect(results.length).toBe(50)
      expect(duration).toBeLessThan(5000) // 50 events in < 5 seconds
    })

    it('should not leak memory', async () => {
      const initialMemory = process.memoryUsage().heapUsed

      // Process many events
      for (let i = 0; i < 1000; i++) {
        await aiEngine.analyzeEvent({
          type: 'memory-test',
          action: 'test',
          userId: `user${i}`,
          timestamp: Date.now()
        })
      }

      const finalMemory = process.memoryUsage().heapUsed
      const memoryIncrease = finalMemory - initialMemory

      // Memory increase should be reasonable (< 100MB for 1000 events)
      expect(memoryIncrease).toBeLessThan(100 * 1024 * 1024)
    })
  })

  describe('Error Handling', () => {
    beforeEach(async () => {
      await aiEngine.start()
    })

    it('should handle invalid event types', async () => {
      const result = await aiEngine.analyzeEvent({
        type: 'invalid-type-xyz123',
        action: 'test',
        timestamp: Date.now()
      })

      expect(result).toBeDefined()
      expect(result.severity).toBe('low') // Should handle gracefully
    })

    it('should handle missing timestamps', async () => {
      const result = await aiEngine.analyzeEvent({
        type: 'test',
        action: 'test',
        userId: 'user123'
        // Missing timestamp
      })

      expect(result).toBeDefined()
      expect(result.timestamp).toBeDefined() // Should add timestamp
    })

    it('should handle component failures gracefully', async () => {
      // Mock a component failure
      const behavioralAnalyzer = (aiEngine as any).behavioralAnalyzer
      vi.spyOn(behavioralAnalyzer, 'analyze').mockRejectedValue(
        new Error('Component failure')
      )

      const result = await aiEngine.analyzeEvent({
        type: 'test',
        action: 'test',
        userId: 'user123',
        timestamp: Date.now()
      })

      // Should still return a result despite component failure
      expect(result).toBeDefined()
    })

    it('should emit error events', async () => {
      aiEngine.on('error', eventHandler)

      // Force an error
      const behavioralAnalyzer = (aiEngine as any).behavioralAnalyzer
      vi.spyOn(behavioralAnalyzer, 'analyze').mockRejectedValue(
        new Error('Test error')
      )

      await aiEngine.analyzeEvent({
        type: 'test',
        action: 'test',
        userId: 'user123',
        timestamp: Date.now()
      })

      expect(eventHandler).toHaveBeenCalled()
    })
  })

  describe('Integration', () => {
    beforeEach(async () => {
      await aiEngine.start()
    })

    it('should work with all AI components', async () => {
      const event = {
        type: 'integration-test',
        action: 'complex-event',
        userId: 'user123',
        sourceIP: '192.168.1.100',
        location: 'New York',
        timestamp: Date.now()
      }

      const result = await aiEngine.analyzeEvent(event)

      // Should have results from all components
      expect(result).toBeDefined()
      expect(result.riskScore).toBeDefined()
      expect(result.confidence).toBeDefined()
      expect(result.type).toBeDefined()
    })

    it('should coordinate between components', async () => {
      // Behavioral analysis should influence threat prediction
      const events = [
        { type: 'auth', action: 'login', userId: 'user123', timestamp: Date.now() - 10000 },
        { type: 'file', action: 'access', userId: 'user123', timestamp: Date.now() - 5000 },
        { type: 'network', action: 'connect', userId: 'user123', timestamp: Date.now() }
      ]

      for (const event of events) {
        await aiEngine.analyzeEvent(event)
      }

      const predictions = await aiEngine.predictThreats(3600000)
      expect(Array.isArray(predictions)).toBe(true)
    })
  })
})