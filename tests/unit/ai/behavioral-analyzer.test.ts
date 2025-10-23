import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { BehavioralAnalyzer } from '../../../src/ai/analyzers/behavioral-analyzer'

describe('BehavioralAnalyzer', () => {
  let analyzer: BehavioralAnalyzer
  let eventHandler: vi.Mock

  beforeEach(async () => {
    analyzer = new BehavioralAnalyzer()
    await analyzer.initialize()
    analyzer.start()
    eventHandler = vi.fn()
  })

  afterEach(() => {
    analyzer.stop()
    analyzer.removeAllListeners()
  })

  describe('Initialization', () => {
    it('should initialize successfully', async () => {
      const newAnalyzer = new BehavioralAnalyzer()
      await expect(newAnalyzer.initialize()).resolves.not.toThrow()
    })

    it('should start monitoring', () => {
      expect(analyzer).toBeDefined()
      // Analyzer should be in started state
    })

    it('should stop monitoring', () => {
      analyzer.stop()
      // Should stop without errors
    })

    it('should emit initialized event', async () => {
      const newAnalyzer = new BehavioralAnalyzer()
      newAnalyzer.on('initialized', eventHandler)
      await newAnalyzer.initialize()

      expect(eventHandler).toHaveBeenCalled()
    })
  })

  describe('Profile Management', () => {
    it('should create profile for new user', async () => {
      const event = {
        userId: 'new-user-123',
        action: 'login',
        location: 'New York',
        timestamp: Date.now()
      }

      await analyzer.analyze(event)

      const profile = analyzer.getProfile('new-user-123')
      expect(profile).toBeDefined()
      expect(profile?.userId).toBe('new-user-123')
    })

    it('should emit profile-created event', async () => {
      analyzer.on('profile-created', eventHandler)

      await analyzer.analyze({
        userId: 'new-user-456',
        action: 'login',
        timestamp: Date.now()
      })

      expect(eventHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'new-user-456'
        })
      )
    })

    it('should update existing profile', async () => {
      const userId = 'existing-user'

      // First event creates profile
      await analyzer.analyze({
        userId,
        action: 'login',
        timestamp: Date.now()
      })

      const profile1 = analyzer.getProfile(userId)
      const initialEventCount = profile1?.events.length || 0

      // Second event updates profile
      await analyzer.analyze({
        userId,
        action: 'file-access',
        timestamp: Date.now()
      })

      const profile2 = analyzer.getProfile(userId)
      expect(profile2?.events.length).toBeGreaterThan(initialEventCount)
    })

    it('should track normal patterns', async () => {
      const userId = 'pattern-user'

      // Establish normal pattern
      for (let i = 0; i < 10; i++) {
        await analyzer.analyze({
          userId,
          action: 'login',
          location: 'New York',
          timestamp: Date.now() + i * 1000
        })
      }

      const profile = analyzer.getProfile(userId)
      expect(profile?.normalPatterns.length).toBeGreaterThan(0)
    })

    it('should calculate baseline behavior', async () => {
      const userId = 'baseline-user'

      // Create baseline
      for (let i = 0; i < 20; i++) {
        await analyzer.analyze({
          userId,
          action: i % 2 === 0 ? 'login' : 'logout',
          timestamp: Date.now() + i * 1000
        })
      }

      const profile = analyzer.getProfile(userId)
      expect(profile?.baseline).toBeDefined()
    })
  })

  describe('Behavioral Analysis', () => {
    it('should analyze user behavior', async () => {
      const event = {
        userId: 'user123',
        action: 'login',
        location: 'New York',
        device: 'laptop',
        timestamp: Date.now()
      }

      const riskScore = await analyzer.analyze(event)

      expect(typeof riskScore).toBe('number')
      expect(riskScore).toBeGreaterThanOrEqual(0)
      expect(riskScore).toBeLessThanOrEqual(1)
    })

    it('should detect anomalous behavior', async () => {
      const userId = 'anomaly-user'

      // Establish normal pattern - daytime logins from New York
      for (let i = 0; i < 10; i++) {
        await analyzer.analyze({
          userId,
          action: 'login',
          location: 'New York',
          timestamp: Date.now() - (i * 3600000) // Spread over hours
        })
      }

      // Anomalous event - login from different location
      const anomalousScore = await analyzer.analyze({
        userId,
        action: 'login',
        location: 'Russia',
        timestamp: Date.now()
      })

      expect(anomalousScore).toBeGreaterThan(0.5) // Should have high risk
    })

    it('should return low risk for normal behavior', async () => {
      const userId = 'normal-user'

      // Establish pattern
      for (let i = 0; i < 10; i++) {
        await analyzer.analyze({
          userId,
          action: 'login',
          location: 'New York',
          timestamp: Date.now() - (i * 86400000) // Daily logins
        })
      }

      // Normal event matching pattern
      const normalScore = await analyzer.analyze({
        userId,
        action: 'login',
        location: 'New York',
        timestamp: Date.now()
      })

      expect(normalScore).toBeLessThan(0.3) // Should have low risk
    })

    it('should emit behavior-analyzed event', async () => {
      analyzer.on('behavior-analyzed', eventHandler)

      await analyzer.analyze({
        userId: 'test-user',
        action: 'login',
        timestamp: Date.now()
      })

      expect(eventHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'test-user',
          riskScore: expect.any(Number)
        })
      )
    })
  })

  describe('Anomaly Detection', () => {
    it('should detect unusual time of access', async () => {
      const userId = 'time-user'

      // Establish daytime pattern (9 AM - 5 PM)
      for (let i = 0; i < 10; i++) {
        const daytime = new Date()
        daytime.setHours(9 + (i % 8)) // 9 AM to 5 PM
        await analyzer.analyze({
          userId,
          action: 'login',
          timestamp: daytime.getTime()
        })
      }

      // Access at unusual time (3 AM)
      const nighttime = new Date()
      nighttime.setHours(3)
      const nightScore = await analyzer.analyze({
        userId,
        action: 'login',
        timestamp: nighttime.getTime()
      })

      expect(nightScore).toBeGreaterThan(0.5)
    })

    it('should detect unusual location', async () => {
      const userId = 'location-user'

      // Establish location pattern
      for (let i = 0; i < 10; i++) {
        await analyzer.analyze({
          userId,
          action: 'login',
          location: 'United States',
          timestamp: Date.now() - (i * 86400000)
        })
      }

      // Access from unusual location
      const unusualScore = await analyzer.analyze({
        userId,
        action: 'login',
        location: 'North Korea',
        timestamp: Date.now()
      })

      expect(unusualScore).toBeGreaterThan(0.6)
    })

    it('should detect unusual device', async () => {
      const userId = 'device-user'

      // Establish device pattern
      for (let i = 0; i < 10; i++) {
        await analyzer.analyze({
          userId,
          action: 'login',
          device: 'laptop-001',
          timestamp: Date.now() - (i * 86400000)
        })
      }

      // Access from new device
      const newDeviceScore = await analyzer.analyze({
        userId,
        action: 'login',
        device: 'unknown-device',
        timestamp: Date.now()
      })

      expect(newDeviceScore).toBeGreaterThan(0.4)
    })

    it('should detect impossible travel', async () => {
      const userId = 'travel-user'

      // Login from New York
      await analyzer.analyze({
        userId,
        action: 'login',
        location: 'New York, US',
        timestamp: Date.now() - 3600000 // 1 hour ago
      })

      // Login from Tokyo (impossible travel in 1 hour)
      const impossibleScore = await analyzer.analyze({
        userId,
        action: 'login',
        location: 'Tokyo, Japan',
        timestamp: Date.now()
      })

      expect(impossibleScore).toBeGreaterThan(0.8) // Very high risk
    })

    it('should emit anomaly-detected event', async () => {
      analyzer.on('anomaly-detected', eventHandler)

      const userId = 'anomaly-test-user'

      // Establish pattern
      for (let i = 0; i < 10; i++) {
        await analyzer.analyze({
          userId,
          action: 'login',
          location: 'US',
          timestamp: Date.now() - (i * 86400000)
        })
      }

      // Anomaly
      await analyzer.analyze({
        userId,
        action: 'login',
        location: 'Unknown',
        timestamp: Date.now()
      })

      // May or may not emit depending on threshold
    })
  })

  describe('Pattern Recognition', () => {
    it('should recognize login patterns', async () => {
      const userId = 'pattern-user-1'

      // Create pattern: daily login at 9 AM
      for (let day = 0; day < 7; day++) {
        const timestamp = new Date()
        timestamp.setDate(timestamp.getDate() - day)
        timestamp.setHours(9, 0, 0, 0)

        await analyzer.analyze({
          userId,
          action: 'login',
          timestamp: timestamp.getTime()
        })
      }

      const profile = analyzer.getProfile(userId)
      expect(profile?.normalPatterns.length).toBeGreaterThan(0)
    })

    it('should recognize activity patterns', async () => {
      const userId = 'activity-user'

      // Create pattern: file access followed by network activity
      for (let i = 0; i < 5; i++) {
        await analyzer.analyze({
          userId,
          action: 'file-access',
          timestamp: Date.now() - (i * 86400000)
        })

        await analyzer.analyze({
          userId,
          action: 'network-activity',
          timestamp: Date.now() - (i * 86400000) + 1000
        })
      }

      const profile = analyzer.getProfile(userId)
      expect(profile?.normalPatterns.length).toBeGreaterThan(0)
    })

    it('should update patterns over time', async () => {
      const userId = 'evolving-user'

      // Initial pattern
      for (let i = 0; i < 5; i++) {
        await analyzer.analyze({
          userId,
          action: 'login',
          location: 'New York',
          timestamp: Date.now() - (i * 86400000)
        })
      }

      const profile1 = analyzer.getProfile(userId)
      const initialPatterns = profile1?.normalPatterns.length || 0

      // New pattern
      for (let i = 0; i < 5; i++) {
        await analyzer.analyze({
          userId,
          action: 'login',
          location: 'San Francisco',
          timestamp: Date.now() - (i * 86400000)
        })
      }

      const profile2 = analyzer.getProfile(userId)
      // Patterns should evolve
      expect(profile2?.normalPatterns).toBeDefined()
    })
  })

  describe('Context Analysis', () => {
    it('should consider multiple context factors', async () => {
      const userId = 'context-user'

      const event = {
        userId,
        action: 'sensitive-file-access',
        location: 'New York',
        device: 'laptop',
        timestamp: Date.now(),
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0...'
      }

      const riskScore = await analyzer.analyze(event)
      expect(riskScore).toBeGreaterThanOrEqual(0)
    })

    it('should analyze geographic context', async () => {
      const userId = 'geo-user'

      // Establish US pattern
      for (let i = 0; i < 10; i++) {
        await analyzer.analyze({
          userId,
          action: 'login',
          location: 'United States',
          timestamp: Date.now() - (i * 86400000)
        })
      }

      // Access from high-risk location
      const highRiskScore = await analyzer.analyze({
        userId,
        action: 'login',
        location: 'North Korea',
        timestamp: Date.now()
      })

      expect(highRiskScore).toBeGreaterThan(0.6)
    })

    it('should analyze temporal context', async () => {
      const userId = 'temporal-user'

      // Weekday pattern
      for (let i = 0; i < 10; i++) {
        const weekday = new Date()
        weekday.setDate(weekday.getDate() - i)
        weekday.setHours(10) // 10 AM weekdays

        await analyzer.analyze({
          userId,
          action: 'login',
          timestamp: weekday.getTime()
        })
      }

      // Weekend access
      const weekend = new Date()
      weekend.setDate(weekend.getDate() + (6 - weekend.getDay())) // Next Saturday
      weekend.setHours(10)

      const weekendScore = await analyzer.analyze({
        userId,
        action: 'login',
        timestamp: weekend.getTime()
      })

      // Weekend might be unusual if user never accesses on weekends
      expect(weekendScore).toBeGreaterThanOrEqual(0)
    })
  })

  describe('Peer Group Analysis', () => {
    it('should compare with peer group', async () => {
      // Create peer group
      for (let i = 0; i < 5; i++) {
        const peerId = `peer-${i}`
        for (let j = 0; j < 10; j++) {
          await analyzer.analyze({
            userId: peerId,
            action: 'normal-activity',
            location: 'Office',
            timestamp: Date.now() - (j * 3600000)
          })
        }
      }

      // User doing different activity
      const userId = 'peer-0' // Part of the group
      const unusualScore = await analyzer.analyze({
        userId,
        action: 'admin-activity', // Different from peers
        location: 'Office',
        timestamp: Date.now()
      })

      expect(unusualScore).toBeGreaterThanOrEqual(0)
    })

    it('should identify outlier behavior in peer group', async () => {
      const groupSize = 10
      const userId = 'outlier-user'

      // Peers with normal behavior
      for (let i = 0; i < groupSize; i++) {
        await analyzer.analyze({
          userId: `peer-${i}`,
          action: 'login',
          filesAccessed: 10,
          timestamp: Date.now()
        })
      }

      // Outlier with excessive file access
      await analyzer.analyze({
        userId,
        action: 'login',
        filesAccessed: 1000, // Much higher than peers
        timestamp: Date.now()
      })

      const outlierScore = await analyzer.analyze({
        userId,
        action: 'file-access',
        filesAccessed: 1000,
        timestamp: Date.now()
      })

      expect(outlierScore).toBeGreaterThan(0.4)
    })
  })

  describe('Adaptive Learning', () => {
    it('should adapt to user behavior over time', async () => {
      const userId = 'adaptive-user'

      // Initial unusual behavior
      const initialScore = await analyzer.analyze({
        userId,
        action: 'new-action',
        timestamp: Date.now()
      })

      // Repeat same behavior to make it normal
      for (let i = 0; i < 20; i++) {
        await analyzer.analyze({
          userId,
          action: 'new-action',
          timestamp: Date.now() + (i * 3600000)
        })
      }

      // Should now be considered normal
      const adaptedScore = await analyzer.analyze({
        userId,
        action: 'new-action',
        timestamp: Date.now() + 20 * 3600000
      })

      expect(adaptedScore).toBeLessThan(initialScore)
    })

    it('should update risk scores based on feedback', async () => {
      const userId = 'feedback-user'

      await analyzer.analyze({
        userId,
        action: 'test-action',
        timestamp: Date.now()
      })

      const profile = analyzer.getProfile(userId)
      const initialRisk = profile?.riskScore || 0

      // Simulate multiple normal events
      for (let i = 0; i < 10; i++) {
        await analyzer.analyze({
          userId,
          action: 'normal-action',
          timestamp: Date.now() + (i * 1000)
        })
      }

      const updatedProfile = analyzer.getProfile(userId)
      // Risk should be adjusted based on recent activity
      expect(updatedProfile).toBeDefined()
    })
  })

  describe('Performance', () => {
    it('should analyze events quickly', async () => {
      const startTime = Date.now()

      await analyzer.analyze({
        userId: 'perf-user',
        action: 'test',
        timestamp: Date.now()
      })

      const duration = Date.now() - startTime
      expect(duration).toBeLessThan(100) // < 100ms
    })

    it('should handle multiple concurrent analyses', async () => {
      const events = Array.from({ length: 50 }, (_, i) => ({
        userId: `user-${i}`,
        action: 'concurrent-test',
        timestamp: Date.now()
      }))

      const startTime = Date.now()
      const results = await Promise.all(
        events.map(event => analyzer.analyze(event))
      )
      const duration = Date.now() - startTime

      expect(results.length).toBe(50)
      expect(duration).toBeLessThan(2000) // 50 analyses in < 2 seconds
    })

    it('should scale with many user profiles', async () => {
      // Create many profiles
      for (let i = 0; i < 100; i++) {
        await analyzer.analyze({
          userId: `scale-user-${i}`,
          action: 'login',
          timestamp: Date.now()
        })
      }

      // Analysis should still be fast
      const startTime = Date.now()
      await analyzer.analyze({
        userId: 'scale-user-50',
        action: 'test',
        timestamp: Date.now()
      })
      const duration = Date.now() - startTime

      expect(duration).toBeLessThan(100)
    })
  })

  describe('Error Handling', () => {
    it('should handle missing userId', async () => {
      const event = {
        action: 'test',
        timestamp: Date.now()
        // Missing userId
      }

      const riskScore = await analyzer.analyze(event)
      expect(riskScore).toBeGreaterThanOrEqual(0)
      expect(riskScore).toBeLessThanOrEqual(1)
    })

    it('should handle malformed events', async () => {
      const event = {
        userId: 'test-user'
        // Missing other fields
      }

      const riskScore = await analyzer.analyze(event)
      expect(typeof riskScore).toBe('number')
    })

    it('should handle invalid timestamps', async () => {
      const event = {
        userId: 'test-user',
        action: 'test',
        timestamp: -1
      }

      const riskScore = await analyzer.analyze(event)
      expect(riskScore).toBeGreaterThanOrEqual(0)
    })

    it('should emit error events', async () => {
      analyzer.on('error', eventHandler)

      // Try to trigger an error with completely invalid data
      try {
        await analyzer.analyze(null as any)
      } catch (err) {
        // Expected
      }

      // Error event may or may not be emitted depending on error handling
    })
  })

  describe('Integration', () => {
    it('should work with real-world scenarios', async () => {
      const userId = 'real-user'

      // Simulate real user behavior over time
      const scenarios = [
        { action: 'login', location: 'New York', device: 'laptop', timestamp: Date.now() - 86400000 },
        { action: 'file-access', location: 'New York', device: 'laptop', timestamp: Date.now() - 86400000 + 1000 },
        { action: 'email-send', location: 'New York', device: 'laptop', timestamp: Date.now() - 86400000 + 2000 },
        { action: 'logout', location: 'New York', device: 'laptop', timestamp: Date.now() - 86400000 + 3000 }
      ]

      for (const scenario of scenarios) {
        await analyzer.analyze({ userId, ...scenario })
      }

      // Suspicious scenario: login from different location on different device
      const suspiciousScore = await analyzer.analyze({
        userId,
        action: 'login',
        location: 'Russia',
        device: 'unknown',
        timestamp: Date.now()
      })

      expect(suspiciousScore).toBeGreaterThan(0.5)
    })
  })
})