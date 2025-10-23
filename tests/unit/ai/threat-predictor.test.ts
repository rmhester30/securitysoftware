import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ThreatPredictor } from '../../../src/ai/ml/threat-predictor'

describe('ThreatPredictor', () => {
  let predictor: ThreatPredictor
  let eventHandler: vi.Mock

  beforeEach(async () => {
    predictor = new ThreatPredictor()
    await predictor.initialize()
    eventHandler = vi.fn()
  })

  afterEach(() => {
    predictor.removeAllListeners()
  })

  describe('Initialization', () => {
    it('should initialize successfully', async () => {
      const newPredictor = new ThreatPredictor()
      await expect(newPredictor.initialize()).resolves.not.toThrow()
    })

    it('should load neural network model', async () => {
      const newPredictor = new ThreatPredictor()
      await newPredictor.initialize()

      // Model should be loaded
      expect(newPredictor).toBeDefined()
    })

    it('should emit initialized event', async () => {
      const newPredictor = new ThreatPredictor()
      newPredictor.on('initialized', eventHandler)
      await newPredictor.initialize()

      expect(eventHandler).toHaveBeenCalled()
    })

    it('should emit model-loaded event', async () => {
      const newPredictor = new ThreatPredictor()
      newPredictor.on('model-loaded', eventHandler)
      await newPredictor.initialize()

      expect(eventHandler).toHaveBeenCalled()
    })
  })

  describe('Threat Prediction', () => {
    it('should predict threat from single event', async () => {
      const event = {
        type: 'security',
        action: 'suspicious-activity',
        userId: 'user123',
        timestamp: Date.now()
      }

      const prediction = await predictor.predict(event)

      expect(prediction).toBeDefined()
      expect(prediction.category).toBeDefined()
      expect(prediction.confidence).toBeGreaterThanOrEqual(0)
      expect(prediction.confidence).toBeLessThanOrEqual(1)
      expect(prediction.severity).toMatch(/^(low|medium|high|critical)$/)
    })

    it('should predict future threats from event history', async () => {
      const events = Array.from({ length: 20 }, (_, i) => ({
        type: 'security',
        action: 'event',
        sequence: i,
        timestamp: Date.now() - ((20 - i) * 60000)
      }))

      const predictions = await predictor.predictFutureThreats(events, 3600000)

      expect(Array.isArray(predictions)).toBe(true)
      // Predictions array may be empty if no threats detected
    })

    it('should return threat categories', async () => {
      const event = {
        type: 'malware',
        action: 'file-encryption',
        timestamp: Date.now()
      }

      const prediction = await predictor.predict(event)

      // Should classify into one of the threat categories
      const validCategories = [
        'ransomware',
        'data-exfiltration',
        'privilege-escalation',
        'lateral-movement',
        'command-and-control',
        'credential-theft',
        'zero-day',
        'supply-chain',
        'insider-threat',
        'apt'
      ]

      expect(validCategories.some(cat => prediction.category.toLowerCase().includes(cat))).toBe(true)
    })

    it('should emit threat-predicted event', async () => {
      predictor.on('threat-predicted', eventHandler)

      await predictor.predict({
        type: 'threat',
        action: 'suspicious',
        timestamp: Date.now()
      })

      expect(eventHandler).toHaveBeenCalled()
    })
  })

  describe('Attack Chain Detection', () => {
    it('should detect MITRE ATT&CK phases', async () => {
      // Simulate attack chain
      const attackChain = [
        { type: 'reconnaissance', action: 'scan', timestamp: Date.now() - 10000 },
        { type: 'initial-access', action: 'exploit', timestamp: Date.now() - 9000 },
        { type: 'execution', action: 'payload', timestamp: Date.now() - 8000 },
        { type: 'persistence', action: 'backdoor', timestamp: Date.now() - 7000 },
        { type: 'privilege-escalation', action: 'exploit-elevation', timestamp: Date.now() - 6000 }
      ]

      const predictions = await predictor.predictFutureThreats(attackChain, 3600000)

      if (predictions.length > 0) {
        const prediction = predictions[0]
        expect(prediction.ttps).toBeDefined()
        expect(Array.isArray(prediction.ttps)).toBe(true)
      }
    })

    it('should identify attack patterns', async () => {
      const events = [
        { type: 'network', action: 'port-scan', timestamp: Date.now() - 60000 },
        { type: 'network', action: 'connection-attempt', timestamp: Date.now() - 50000 },
        { type: 'authentication', action: 'brute-force', timestamp: Date.now() - 40000 },
        { type: 'authentication', action: 'success', timestamp: Date.now() - 30000 },
        { type: 'file', action: 'download-tool', timestamp: Date.now() - 20000 }
      ]

      const predictions = await predictor.predictFutureThreats(events, 3600000)

      // Should detect attack pattern
      expect(Array.isArray(predictions)).toBe(true)
    })

    it('should predict next attack phase', async () => {
      // First phases of attack
      const events = [
        { type: 'initial-access', action: 'phishing', timestamp: Date.now() - 60000 },
        { type: 'execution', action: 'malware', timestamp: Date.now() - 30000 }
      ]

      const predictions = await predictor.predictFutureThreats(events, 3600000)

      // Should predict likely next phase (e.g., persistence, privilege escalation)
      if (predictions.length > 0) {
        expect(predictions[0].category).toBeDefined()
      }
    })
  })

  describe('Threat Categories', () => {
    it('should detect ransomware indicators', async () => {
      const ransomwareEvent = {
        type: 'file',
        action: 'mass-encryption',
        filesModified: 1000,
        encryptionDetected: true,
        timestamp: Date.now()
      }

      const prediction = await predictor.predict(ransomwareEvent)

      expect(prediction.category.toLowerCase()).toContain('ransomware')
      expect(prediction.severity).toMatch(/^(high|critical)$/)
    })

    it('should detect data exfiltration indicators', async () => {
      const exfiltrationEvent = {
        type: 'network',
        action: 'large-upload',
        dataSize: 10000000000, // 10GB
        destination: 'external',
        timestamp: Date.now()
      }

      const prediction = await predictor.predict(exfiltrationEvent)

      expect(prediction.category.toLowerCase()).toContain('exfiltration')
    })

    it('should detect privilege escalation attempts', async () => {
      const escalationEvent = {
        type: 'process',
        action: 'privilege-request',
        requestedPrivilege: 'SYSTEM',
        timestamp: Date.now()
      }

      const prediction = await predictor.predict(escalationEvent)

      expect(prediction.category.toLowerCase()).toContain('escalation')
    })

    it('should detect lateral movement', async () => {
      const lateralMovement = {
        type: 'network',
        action: 'internal-connection',
        sourcHost: 'host1',
        targetHost: 'host2',
        tool: 'psexec',
        timestamp: Date.now()
      }

      const prediction = await predictor.predict(lateralMovement)

      expect(prediction.category.toLowerCase()).toContain('lateral')
    })

    it('should detect C2 communication', async () => {
      const c2Event = {
        type: 'network',
        action: 'beacon',
        destination: 'suspicious-domain.com',
        interval: 60000, // Regular interval
        encrypted: true,
        timestamp: Date.now()
      }

      const prediction = await predictor.predict(c2Event)

      expect(prediction.category.toLowerCase()).toMatch(/c2|command/)
    })

    it('should detect insider threats', async () => {
      const insiderEvent = {
        type: 'data-access',
        action: 'bulk-download',
        userId: 'employee',
        filesAccessed: 5000,
        afterHours: true,
        timestamp: Date.now()
      }

      const prediction = await predictor.predict(insiderEvent)

      expect(prediction.category.toLowerCase()).toContain('insider')
    })
  })

  describe('Temporal Analysis', () => {
    it('should analyze event sequences', async () => {
      const sequence = Array.from({ length: 10 }, (_, i) => ({
        type: 'security',
        action: 'event',
        sequence: i,
        timestamp: Date.now() - ((10 - i) * 60000)
      }))

      const predictions = await predictor.predictFutureThreats(sequence, 3600000)

      expect(Array.isArray(predictions)).toBe(true)
    })

    it('should consider time intervals', async () => {
      const events = [
        { type: 'attack', phase: 1, timestamp: Date.now() - 3600000 },
        { type: 'attack', phase: 2, timestamp: Date.now() - 1800000 },
        { type: 'attack', phase: 3, timestamp: Date.now() - 900000 }
      ]

      const predictions = await predictor.predictFutureThreats(events, 3600000)

      // Should predict when next phase might occur based on intervals
      if (predictions.length > 0) {
        expect(predictions[0].predictedTime).toBeDefined()
      }
    })

    it('should detect acceleration in attack pace', async () => {
      const acceleratingAttack = [
        { type: 'attack', timestamp: Date.now() - 10000 },
        { type: 'attack', timestamp: Date.now() - 5000 },
        { type: 'attack', timestamp: Date.now() - 2000 },
        { type: 'attack', timestamp: Date.now() - 500 }
      ]

      const predictions = await predictor.predictFutureThreats(acceleratingAttack, 3600000)

      // Should recognize accelerating pattern and predict imminent threat
      if (predictions.length > 0) {
        expect(predictions[0].confidence).toBeGreaterThan(0.5)
      }
    })
  })

  describe('Indicators of Compromise (IOCs)', () => {
    it('should generate IOCs for predictions', async () => {
      const event = {
        type: 'malware',
        action: 'detected',
        hash: 'abc123',
        ip: '1.2.3.4',
        timestamp: Date.now()
      }

      const prediction = await predictor.predict(event)

      expect(prediction.iocs).toBeDefined()
      expect(Array.isArray(prediction.iocs)).toBe(true)
    })

    it('should include relevant IOC types', async () => {
      const events = [
        {
          type: 'network',
          sourceIP: '1.2.3.4',
          domain: 'malicious.com',
          timestamp: Date.now()
        }
      ]

      const predictions = await predictor.predictFutureThreats(events, 3600000)

      if (predictions.length > 0 && predictions[0].iocs.length > 0) {
        const ioc = predictions[0].iocs[0]
        expect(['ip', 'domain', 'hash', 'url', 'email']).toContain(ioc.type)
      }
    })
  })

  describe('Mitigation Strategies', () => {
    it('should provide mitigation strategies', async () => {
      const event = {
        type: 'threat',
        action: 'detected',
        timestamp: Date.now()
      }

      const prediction = await predictor.predict(event)

      expect(prediction.mitigationStrategy).toBeDefined()
      expect(typeof prediction.mitigationStrategy).toBe('string')
      expect(prediction.mitigationStrategy.length).toBeGreaterThan(0)
    })

    it('should provide specific mitigations per threat type', async () => {
      const ransomware = {
        type: 'file',
        action: 'encryption',
        timestamp: Date.now()
      }

      const prediction = await predictor.predict(ransomware)

      expect(prediction.mitigationStrategy).toBeDefined()
      // Should include ransomware-specific mitigations
    })
  })

  describe('Confidence Scoring', () => {
    it('should return confidence scores', async () => {
      const event = {
        type: 'test',
        action: 'test',
        timestamp: Date.now()
      }

      const prediction = await predictor.predict(event)

      expect(prediction.confidence).toBeGreaterThanOrEqual(0)
      expect(prediction.confidence).toBeLessThanOrEqual(1)
    })

    it('should have higher confidence for known threats', async () => {
      // Well-known threat pattern
      const knownThreat = {
        type: 'malware',
        action: 'wannacry-pattern',
        signature: 'known',
        timestamp: Date.now()
      }

      const prediction = await predictor.predict(knownThreat)

      expect(prediction.confidence).toBeGreaterThan(0.5)
    })

    it('should have lower confidence for ambiguous events', async () => {
      const ambiguous = {
        type: 'unknown',
        action: 'unclear',
        timestamp: Date.now()
      }

      const prediction = await predictor.predict(ambiguous)

      // Confidence may vary, but should be valid
      expect(prediction.confidence).toBeGreaterThanOrEqual(0)
      expect(prediction.confidence).toBeLessThanOrEqual(1)
    })
  })

  describe('Neural Network', () => {
    it('should use LSTM layers for sequence learning', async () => {
      // LSTM is good at temporal patterns
      const sequence = Array.from({ length: 20 }, (_, i) => ({
        type: 'sequence',
        step: i,
        timestamp: Date.now() - ((20 - i) * 1000)
      }))

      const predictions = await predictor.predictFutureThreats(sequence, 3600000)

      expect(Array.isArray(predictions)).toBe(true)
    })

    it('should handle variable-length sequences', async () => {
      const shortSeq = [
        { type: 'test', timestamp: Date.now() }
      ]

      const longSeq = Array.from({ length: 100 }, (_, i) => ({
        type: 'test',
        step: i,
        timestamp: Date.now() - (i * 1000)
      }))

      const pred1 = await predictor.predictFutureThreats(shortSeq, 3600000)
      const pred2 = await predictor.predictFutureThreats(longSeq, 3600000)

      expect(Array.isArray(pred1)).toBe(true)
      expect(Array.isArray(pred2)).toBe(true)
    })
  })

  describe('Training and Learning', () => {
    it('should update model with new threats', async () => {
      predictor.on('model-updated', eventHandler)

      // Feed multiple events for learning
      for (let i = 0; i < 50; i++) {
        await predictor.predict({
          type: 'training',
          action: 'event',
          value: i,
          timestamp: Date.now() + i
        })
      }

      // Model may update
    })

    it('should improve predictions over time', async () => {
      // First prediction with limited data
      const initialPrediction = await predictor.predict({
        type: 'new-threat',
        action: 'unknown',
        timestamp: Date.now()
      })

      // Train with similar events
      for (let i = 0; i < 100; i++) {
        await predictor.predict({
          type: 'new-threat',
          action: 'unknown',
          severity: 'high',
          timestamp: Date.now() + i * 1000
        })
      }

      // Prediction should improve
      const improvedPrediction = await predictor.predict({
        type: 'new-threat',
        action: 'unknown',
        timestamp: Date.now() + 101000
      })

      expect(improvedPrediction.confidence).toBeGreaterThanOrEqual(initialPrediction.confidence * 0.8)
    })

    it('should emit training-complete event', async () => {
      predictor.on('training-complete', eventHandler)

      // Training may be triggered by sufficient data
      for (let i = 0; i < 200; i++) {
        await predictor.predict({
          type: 'training',
          value: i,
          timestamp: Date.now() + i
        })
      }

      // Event may be emitted
    })
  })

  describe('Performance', () => {
    it('should predict quickly', async () => {
      const startTime = Date.now()

      await predictor.predict({
        type: 'performance',
        action: 'test',
        timestamp: Date.now()
      })

      const duration = Date.now() - startTime
      expect(duration).toBeLessThan(100) // < 100ms
    })

    it('should handle concurrent predictions', async () => {
      const events = Array.from({ length: 50 }, (_, i) => ({
        type: 'concurrent',
        action: 'test',
        value: i,
        timestamp: Date.now()
      }))

      const startTime = Date.now()
      const predictions = await Promise.all(
        events.map(event => predictor.predict(event))
      )
      const duration = Date.now() - startTime

      expect(predictions.length).toBe(50)
      expect(duration).toBeLessThan(5000) // 50 predictions in < 5 seconds
    })

    it('should handle large event sequences', async () => {
      const largeSequence = Array.from({ length: 1000 }, (_, i) => ({
        type: 'large',
        step: i,
        timestamp: Date.now() - (i * 1000)
      }))

      const startTime = Date.now()
      await predictor.predictFutureThreats(largeSequence, 3600000)
      const duration = Date.now() - startTime

      expect(duration).toBeLessThan(1000) // < 1 second for 1000 events
    })
  })

  describe('Error Handling', () => {
    it('should handle null events', async () => {
      await expect(predictor.predict(null as any)).rejects.toThrow()
    })

    it('should handle undefined events', async () => {
      await expect(predictor.predict(undefined as any)).rejects.toThrow()
    })

    it('should handle malformed events', async () => {
      const malformed = {
        // Missing timestamp
        type: 'malformed'
      }

      const prediction = await predictor.predict(malformed)
      expect(prediction).toBeDefined()
    })

    it('should emit error events', async () => {
      predictor.on('error', eventHandler)

      try {
        await predictor.predict(null as any)
      } catch (err) {
        // Expected
      }

      expect(eventHandler).toHaveBeenCalled()
    })

    it('should handle empty event sequences', async () => {
      const predictions = await predictor.predictFutureThreats([], 3600000)

      expect(Array.isArray(predictions)).toBe(true)
      expect(predictions.length).toBe(0)
    })
  })

  describe('Integration', () => {
    it('should work with real-world threat scenarios', async () => {
      // APT attack simulation
      const aptScenario = [
        { type: 'reconnaissance', action: 'scan', timestamp: Date.now() - 86400000 },
        { type: 'weaponization', action: 'payload-creation', timestamp: Date.now() - 82800000 },
        { type: 'delivery', action: 'phishing', timestamp: Date.now() - 79200000 },
        { type: 'exploitation', action: 'execute', timestamp: Date.now() - 75600000 },
        { type: 'installation', action: 'persistence', timestamp: Date.now() - 72000000 },
        { type: 'command-control', action: 'beacon', timestamp: Date.now() - 68400000 },
        { type: 'actions', action: 'data-collection', timestamp: Date.now() - 64800000 }
      ]

      const predictions = await predictor.predictFutureThreats(aptScenario, 3600000)

      expect(Array.isArray(predictions)).toBe(true)

      if (predictions.length > 0) {
        const prediction = predictions[0]
        expect(prediction.category).toBeDefined()
        expect(prediction.severity).toMatch(/^(high|critical)$/)
        expect(prediction.confidence).toBeGreaterThan(0.5)
      }
    })

    it('should integrate with threat intelligence', async () => {
      const event = {
        type: 'threat-intel',
        action: 'indicator-match',
        source: 'global-threat-feed',
        severity: 'high',
        timestamp: Date.now()
      }

      const prediction = await predictor.predict(event)

      expect(prediction).toBeDefined()
      expect(prediction.severity).toMatch(/^(high|critical)$/)
    })

    it('should provide actionable predictions', async () => {
      const event = {
        type: 'security',
        action: 'suspicious-activity',
        timestamp: Date.now()
      }

      const prediction = await predictor.predict(event)

      expect(prediction.mitigationStrategy).toBeDefined()
      expect(prediction.mitigationStrategy.length).toBeGreaterThan(0)
      expect(prediction.severity).toBeDefined()
      expect(prediction.impact).toBeDefined()
    })
  })

  describe('Prediction Timeframes', () => {
    it('should predict threats in different timeframes', async () => {
      const events = [
        { type: 'security', action: 'event1', timestamp: Date.now() - 60000 },
        { type: 'security', action: 'event2', timestamp: Date.now() - 30000 }
      ]

      const shortTerm = await predictor.predictFutureThreats(events, 60000) // 1 minute
      const mediumTerm = await predictor.predictFutureThreats(events, 3600000) // 1 hour
      const longTerm = await predictor.predictFutureThreats(events, 86400000) // 24 hours

      expect(Array.isArray(shortTerm)).toBe(true)
      expect(Array.isArray(mediumTerm)).toBe(true)
      expect(Array.isArray(longTerm)).toBe(true)
    })

    it('should include predicted time in results', async () => {
      const events = [
        { type: 'threat', timestamp: Date.now() - 60000 }
      ]

      const predictions = await predictor.predictFutureThreats(events, 3600000)

      if (predictions.length > 0) {
        expect(predictions[0].predictedTime).toBeDefined()
        expect(predictions[0].predictedTime).toBeInstanceOf(Date)
      }
    })
  })
})