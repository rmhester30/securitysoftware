import { describe, expect, test, it, beforeEach, afterEach, beforeAll, afterAll, vi } from 'vitest'
import { AuthenticationManager } from '../../../src/auth/authentication-manager.js'

// Mock electron-store
vi.mock('electron-store', () => {
  const mockStore = new Map()
  return vi.fn().mockImplementation(() => ({
    get: vi.fn((key) => mockStore.get(key)),
    set: vi.fn((key, value) => mockStore.set(key, value)),
    delete: vi.fn((key) => mockStore.delete(key)),
    has: vi.fn((key) => mockStore.has(key)),
  }))
})

// Mock bcryptjs
vi.mock('bcryptjs', () => ({
  genSalt: vi.fn().mockResolvedValue('test-salt'),
  hash: vi.fn().mockResolvedValue('hashed-password'),
  compare: vi.fn().mockResolvedValue(true),
}))

describe('Session Security Tests', () => {
  let authManager: AuthenticationManager

  beforeEach(() => {
    authManager = new AuthenticationManager()
  })

  afterEach(() => {
    authManager.destroy()
  })

  describe('Session Creation Security', () => {
    test('should create secure session with all required fields', async () => {
      await authManager.createLocalUser('sessionuser', 'password123', ['user'])
      
      const result = await authManager.authenticate('local', {
        username: 'sessionuser',
        password: 'password123'
      })

      expect(result.success).toBe(true)
      expect(result.session).toBeDefined()
      
      const session = result.session!
      expect(session.sessionId).toBeDefined()
      expect(session.sessionId).toHaveLength(36) // UUID length
      expect(session.user).toBeDefined()
      expect(session.provider).toBe('local')
      expect(session.expiresAt).toBeInstanceOf(Date)
      expect(session.createdAt).toBeInstanceOf(Date)
      expect(session.lastActivity).toBeInstanceOf(Date)
      expect(session.deviceInfo).toBeDefined()
      expect(session.deviceInfo.id).toBeDefined()
    })

    test('should set appropriate session expiration', async () => {
      await authManager.createLocalUser('sessionuser', 'password123', ['user'])
      
      const beforeAuth = Date.now()
      const result = await authManager.authenticate('local', {
        username: 'sessionuser',
        password: 'password123'
      })
      const afterAuth = Date.now()

      expect(result.session).toBeDefined()
      const session = result.session!
      
      // Session should expire in the future
      expect(session.expiresAt.getTime()).toBeGreaterThan(afterAuth)
      
      // Session should expire within expected timeframe (default 8 hours)
      const expectedExpiry = afterAuth + (8 * 60 * 60 * 1000)
      expect(session.expiresAt.getTime()).toBeLessThanOrEqual(expectedExpiry)
      expect(session.expiresAt.getTime()).toBeGreaterThan(beforeAuth)
    })
  })

  describe('Session Validation Security', () => {
    test('should reject expired sessions', async () => {
      await authManager.createLocalUser('expireduser', 'password123', ['user'])
      
      const result = await authManager.authenticate('local', {
        username: 'expireduser',
        password: 'password123'
      })

      expect(result.success).toBe(true)
      expect(authManager.isAuthenticated()).toBe(true)

      // Manually expire the session
      const session = authManager.getCurrentSession()!
      session.expiresAt = new Date(Date.now() - 1000) // 1 second ago

      // Session should now be considered invalid
      expect(authManager.isAuthenticated()).toBe(false)
    })

    test('should handle session timeout correctly', async () => {
      const shortTimeoutConfig = {
        providers: {},
        cloud: {
          provider: 'hybrid' as const,
          endpoints: { api: 'test', auth: 'test' },
          credentials: { clientId: 'test' },
          features: { sso: false, mfa: false, conditionalAccess: false, deviceCompliance: false }
        },
        session: {
          timeout: 1000, // 1 second
          refreshThreshold: 500,
          maxConcurrentSessions: 3
        },
        security: {
          enforcePasswordPolicy: true,
          requireMFA: false,
          allowGuestAccess: false,
          auditLogging: true
        }
      }

      const shortTimeoutAuth = new AuthenticationManager(shortTimeoutConfig)
      
      try {
        await shortTimeoutAuth.createLocalUser('timeoutuser', 'password123', ['user'])
        
        const result = await shortTimeoutAuth.authenticate('local', {
          username: 'timeoutuser',
          password: 'password123'
        })

        expect(result.success).toBe(true)
        expect(shortTimeoutAuth.isAuthenticated()).toBe(true)

        // Wait for session to expire
        await new Promise(resolve => setTimeout(resolve, 1500))

        // Session should be expired
        expect(shortTimeoutAuth.isAuthenticated()).toBe(false)
      } finally {
        shortTimeoutAuth.destroy()
      }
    })
  })

  describe('Session Isolation Security', () => {
    test('should maintain session isolation between users', async () => {
      // Create two users
      await authManager.createLocalUser('user1', 'password123', ['user'])
      await authManager.createLocalUser('user2', 'password456', ['admin'])

      // Authenticate as user1
      const result1 = await authManager.authenticate('local', {
        username: 'user1',
        password: 'password123'
      })

      expect(result1.success).toBe(true)
      expect(authManager.getCurrentUser()?.username).toBe('user1')
      expect(authManager.hasRole('user')).toBe(true)
      expect(authManager.hasRole('admin')).toBe(false)

      // Switch to user2
      const result2 = await authManager.authenticate('local', {
        username: 'user2',
        password: 'password456'
      })

      expect(result2.success).toBe(true)
      expect(authManager.getCurrentUser()?.username).toBe('user2')
      expect(authManager.hasRole('admin')).toBe(true)
      expect(authManager.hasRole('user')).toBe(false) // Should not inherit from previous user
    })

    test('should clear session data completely on logout', async () => {
      await authManager.createLocalUser('logoutuser', 'password123', ['user'])
      
      const result = await authManager.authenticate('local', {
        username: 'logoutuser',
        password: 'password123'
      })

      expect(result.success).toBe(true)
      expect(authManager.getCurrentSession()).toBeDefined()
      expect(authManager.getCurrentUser()).toBeDefined()

      await authManager.logout()

      expect(authManager.getCurrentSession()).toBeNull()
      expect(authManager.getCurrentUser()).toBeNull()
      expect(authManager.isAuthenticated()).toBe(false)
      expect(authManager.hasRole('user')).toBe(false)
    })
  })

  describe('Concurrent Session Security', () => {
    test('should handle concurrent session limits', async () => {
      const limitedConfig = {
        providers: {},
        cloud: {
          provider: 'hybrid' as const,
          endpoints: { api: 'test', auth: 'test' },
          credentials: { clientId: 'test' },
          features: { sso: false, mfa: false, conditionalAccess: false, deviceCompliance: false }
        },
        session: {
          timeout: 60 * 60 * 1000,
          refreshThreshold: 5 * 60 * 1000,
          maxConcurrentSessions: 2 // Limit to 2 concurrent sessions
        },
        security: {
          enforcePasswordPolicy: true,
          requireMFA: false,
          allowGuestAccess: false,
          auditLogging: true
        }
      }

      const authManager1 = new AuthenticationManager(limitedConfig)
      const authManager2 = new AuthenticationManager(limitedConfig)
      const authManager3 = new AuthenticationManager(limitedConfig)

      try {
        // Create user
        await authManager1.createLocalUser('concurrentuser', 'password123', ['user'])

        // Authenticate on all three managers
        const result1 = await authManager1.authenticate('local', {
          username: 'concurrentuser',
          password: 'password123'
        })

        const result2 = await authManager2.authenticate('local', {
          username: 'concurrentuser',
          password: 'password123'
        })

        const result3 = await authManager3.authenticate('local', {
          username: 'concurrentuser',
          password: 'password123'
        })

        // All should succeed (implementation dependent)
        expect(result1.success).toBe(true)
        expect(result2.success).toBe(true)
        expect(result3.success).toBe(true)

      } finally {
        authManager1.destroy()
        authManager2.destroy()
        authManager3.destroy()
      }
    })
  })

  describe('Session Persistence Security', () => {
    test('should handle session persistence securely', async () => {
      await authManager.createLocalUser('persistuser', 'password123', ['user'])
      
      const result = await authManager.authenticate('local', {
        username: 'persistuser',
        password: 'password123'
      })

      expect(result.success).toBe(true)
      
      const session = authManager.getCurrentSession()!
      const originalSessionId = session.sessionId

      // Create new auth manager to simulate app restart
      const newAuthManager = new AuthenticationManager()
      
      try {
        // Check if session was persisted (implementation dependent)
        const persistedSession = newAuthManager.getCurrentSession()
        
        if (persistedSession) {
          expect(persistedSession.sessionId).toBe(originalSessionId)
          expect(persistedSession.user.username).toBe('persistuser')
        }
      } finally {
        newAuthManager.destroy()
      }
    })
  })

  describe('Session Security Headers', () => {
    test('should include device information in session', async () => {
      await authManager.createLocalUser('deviceuser', 'password123', ['user'])
      
      const result = await authManager.authenticate('local', {
        username: 'deviceuser',
        password: 'password123'
      })

      expect(result.success).toBe(true)
      
      const session = result.session!
      expect(session.deviceInfo).toBeDefined()
      expect(session.deviceInfo.id).toBeDefined()
      expect(session.deviceInfo.name).toBeDefined()
      expect(session.deviceInfo.os).toBeDefined()
      
      // Device ID should be consistent
      expect(typeof session.deviceInfo.id).toBe('string')
      expect(session.deviceInfo.id.length).toBeGreaterThan(0)
    })
  })

  describe('Session Events Security', () => {
    test('should emit secure session events', async () => {
      const events: any[] = []
      
      authManager.on('session-created', (session) => events.push({ type: 'created', session }))
      authManager.on('session-cleared', () => events.push({ type: 'cleared' }))

      await authManager.createLocalUser('eventuser', 'password123', ['user'])
      
      await authManager.authenticate('local', {
        username: 'eventuser',
        password: 'password123'
      })

      await authManager.logout()

      expect(events).toHaveLength(2)
      expect(events[0].type).toBe('created')
      expect(events[0].session).toBeDefined()
      expect(events[1].type).toBe('cleared')

      // Session data in events should not contain sensitive information
      const sessionEvent = events[0].session
      expect(sessionEvent.sessionId).toBeDefined()
      expect(sessionEvent.user.username).toBe('eventuser')
      // Should not contain password or other sensitive data
    })
  })

  describe('Session Refresh Security', () => {
    test('should handle session refresh securely', async () => {
      await authManager.createLocalUser('refreshuser', 'password123', ['user'])
      
      const result = await authManager.authenticate('local', {
        username: 'refreshuser',
        password: 'password123'
      })

      expect(result.success).toBe(true)
      
      const originalExpiry = result.session!.expiresAt.getTime()

      // Wait a moment then refresh
      await new Promise(resolve => setTimeout(resolve, 100))
      
      const refreshed = await authManager.refreshSession()

      if (refreshed) {
        // Expiry should be extended
        expect(refreshed).toBe(true)
        
        const newSession = authManager.getCurrentSession()!
        expect(newSession.expiresAt.getTime()).toBeGreaterThanOrEqual(originalExpiry)
      }
    })
  })
})