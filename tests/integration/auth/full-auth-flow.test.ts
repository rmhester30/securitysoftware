import { describe, expect, test, it, beforeEach, afterEach, beforeAll, afterAll, vi } from 'vitest'
import { AuthenticationManager } from '../../../src/auth/authentication-manager.js'
import { createAuthenticationManager } from '../../../src/auth/auth-setup.js'
import type { AuthConfig } from '../../../src/auth/cloud-config.js'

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
  compare: vi.fn().mockImplementation((password, hash) => {
    return Promise.resolve(password === 'password123')
  }),
}))

describe('Full Authentication Flow Integration Tests', () => {
  let authManager: AuthenticationManager

  beforeEach(() => {
    const testConfig: AuthConfig = {
      providers: {},
      cloud: {
        provider: 'hybrid',
        endpoints: {
          api: 'http://localhost:3001',
          auth: 'http://localhost:3002'
        },
        credentials: {
          clientId: 'test-client'
        },
        features: {
          sso: false,
          mfa: false,
          conditionalAccess: false,
          deviceCompliance: false
        }
      },
      session: {
        timeout: 60 * 60 * 1000,
        refreshThreshold: 5 * 60 * 1000,
        maxConcurrentSessions: 3
      },
      security: {
        enforcePasswordPolicy: true,
        requireMFA: false,
        allowGuestAccess: false,
        auditLogging: true
      }
    }
    
    authManager = new AuthenticationManager(testConfig)
  })

  afterEach(() => {
    authManager.destroy()
  })

  describe('Complete User Lifecycle', () => {
    test('should handle complete user registration and authentication flow', async () => {
      // Step 1: Create user account
      const userCreated = await authManager.createLocalUser('integrationuser', 'password123', ['user'])
      expect(userCreated).toBe(true)

      // Step 2: Authenticate user
      const authResult = await authManager.authenticate('local', {
        username: 'integrationuser',
        password: 'password123'
      })

      expect(authResult.success).toBe(true)
      expect(authResult.session).toBeDefined()
      expect(authResult.user?.username).toBe('integrationuser')
      expect(authResult.user?.roles).toContain('user')

      // Step 3: Verify session is active
      expect(authManager.isAuthenticated()).toBe(true)
      expect(authManager.getCurrentUser()?.username).toBe('integrationuser')

      // Step 4: Check permissions
      expect(authManager.hasRole('user')).toBe(true)
      expect(authManager.hasPermission('read')).toBe(true)
      expect(authManager.hasPermission('write')).toBe(true)

      // Step 5: Logout
      await authManager.logout()
      expect(authManager.isAuthenticated()).toBe(false)
      expect(authManager.getCurrentUser()).toBeNull()
    })

    test('should handle admin user privileges correctly', async () => {
      // Create admin user
      await authManager.createLocalUser('adminuser', 'password123', ['admin', 'user'])
      
      // Authenticate
      const authResult = await authManager.authenticate('local', {
        username: 'adminuser',
        password: 'password123'
      })

      expect(authResult.success).toBe(true)

      // Check admin permissions
      expect(authManager.hasRole('admin')).toBe(true)
      expect(authManager.hasRole('user')).toBe(true)
      expect(authManager.hasPermission('manage_users')).toBe(true)
      expect(authManager.hasPermission('manage_settings')).toBe(true)
      expect(authManager.hasPermission('view_audit')).toBe(true)
    })
  })

  describe('Session Management Integration', () => {
    test('should handle session expiry correctly', async () => {
      // Create user and authenticate
      await authManager.createLocalUser('sessionuser', 'password123', ['user'])
      await authManager.authenticate('local', {
        username: 'sessionuser',
        password: 'password123'
      })

      expect(authManager.isAuthenticated()).toBe(true)

      // Manually expire the session
      const session = authManager.getCurrentSession()
      if (session) {
        session.expiresAt = new Date(Date.now() - 1000) // Expired 1 second ago
      }

      // Check that session is now considered expired
      expect(authManager.isAuthenticated()).toBe(false)
    })

    test('should handle concurrent sessions', async () => {
      const authManager2 = new AuthenticationManager()
      
      try {
        // Create user
        await authManager.createLocalUser('concurrentuser', 'password123', ['user'])

        // Authenticate on first manager
        const auth1 = await authManager.authenticate('local', {
          username: 'concurrentuser',
          password: 'password123'
        })

        // Authenticate on second manager (simulating different device)
        const auth2 = await authManager2.authenticate('local', {
          username: 'concurrentuser',
          password: 'password123'
        })

        expect(auth1.success).toBe(true)
        expect(auth2.success).toBe(true)
        expect(authManager.isAuthenticated()).toBe(true)
        expect(authManager2.isAuthenticated()).toBe(true)

      } finally {
        authManager2.destroy()
      }
    })
  })

  describe('Error Scenarios Integration', () => {
    test('should handle authentication failures gracefully', async () => {
      // Try to authenticate non-existent user
      const result1 = await authManager.authenticate('local', {
        username: 'nonexistent',
        password: 'anypassword'
      })

      expect(result1.success).toBe(false)
      expect(result1.error).toBe('User not found')
      expect(authManager.isAuthenticated()).toBe(false)

      // Create user and try wrong password
      await authManager.createLocalUser('testuser', 'password123', ['user'])
      
      const result2 = await authManager.authenticate('local', {
        username: 'testuser',
        password: 'wrongpassword'
      })

      expect(result2.success).toBe(false)
      expect(authManager.isAuthenticated()).toBe(false)
    })

    test('should handle multiple failed authentication attempts', async () => {
      await authManager.createLocalUser('testuser', 'password123', ['user'])

      // Multiple failed attempts
      for (let i = 0; i < 3; i++) {
        const result = await authManager.authenticate('local', {
          username: 'testuser',
          password: 'wrongpassword'
        })
        expect(result.success).toBe(false)
      }

      // Successful attempt should still work
      const successResult = await authManager.authenticate('local', {
        username: 'testuser',
        password: 'password123'
      })
      expect(successResult.success).toBe(true)
    })
  })

  describe('Event Integration', () => {
    test('should emit all expected events during authentication flow', async () => {
      const events: string[] = []
      
      authManager.on('authentication-started', () => events.push('auth-started'))
      authManager.on('authentication-success', () => events.push('auth-success'))
      authManager.on('session-created', () => events.push('session-created'))
      authManager.on('logout-complete', () => events.push('logout'))

      // Create and authenticate user
      await authManager.createLocalUser('eventuser', 'password123', ['user'])
      await authManager.authenticate('local', {
        username: 'eventuser',
        password: 'password123'
      })
      
      // Logout
      await authManager.logout()

      expect(events).toContain('auth-started')
      expect(events).toContain('auth-success')
      expect(events).toContain('session-created')
      expect(events).toContain('logout')
    })
  })

  describe('Configuration Integration', () => {
    test('should work with authentication setup helper', async () => {
      // Test the setup helper function
      const configuredAuthManager = createAuthenticationManager()
      
      try {
        expect(configuredAuthManager).toBeInstanceOf(AuthenticationManager)
        
        // Should be able to create local users
        const result = await configuredAuthManager.createLocalUser('setupuser', 'password123', ['user'])
        expect(result).toBe(true)

      } finally {
        configuredAuthManager.destroy()
      }
    })
  })

  describe('Multi-Provider Integration', () => {
    test('should handle provider switching', async () => {
      // Create local user
      await authManager.createLocalUser('localuser', 'password123', ['user'])
      
      // Authenticate with local provider
      const localAuth = await authManager.authenticate('local', {
        username: 'localuser',
        password: 'password123'
      })
      expect(localAuth.success).toBe(true)
      expect(localAuth.user?.provider).toBe('local')

      // Logout
      await authManager.logout()
      expect(authManager.isAuthenticated()).toBe(false)

      // Try to authenticate with unsupported provider
      const unsupportedAuth = await authManager.authenticate('unsupported' as any, {
        username: 'localuser',
        password: 'password123'
      })
      expect(unsupportedAuth.success).toBe(false)
      expect(unsupportedAuth.error).toContain('Unsupported authentication provider')
    })
  })
})