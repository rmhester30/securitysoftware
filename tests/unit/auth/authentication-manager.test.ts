import { describe, expect, test, beforeEach, afterEach, vi } from 'vitest'
import { AuthenticationManager } from '../../../src/auth/authentication-manager.js'
import type { AuthConfig } from '../../../src/auth/cloud-config.js'

// Mock electron-store
vi.mock('electron-store', () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      get: vi.fn(),
      set: vi.fn(),
      delete: vi.fn(),
      has: vi.fn(),
    }))
  }
})

// Mock bcryptjs
vi.mock('bcryptjs', () => ({
  genSalt: vi.fn().mockResolvedValue('test-salt'),
  hash: vi.fn().mockResolvedValue('hashed-password'),
  compare: vi.fn().mockResolvedValue(true),
}))

describe('AuthenticationManager', () => {
  let authManager: AuthenticationManager
  let mockConfig: AuthConfig

  beforeEach(() => {
    mockConfig = {
      providers: {},
      cloud: {
        provider: 'hybrid',
        endpoints: {
          api: 'http://localhost:3001',
          auth: 'http://localhost:3002'
        },
        credentials: {
          clientId: 'test-client-id'
        },
        features: {
          sso: false,
          mfa: false,
          conditionalAccess: false,
          deviceCompliance: false
        }
      },
      session: {
        timeout: 60 * 60 * 1000, // 1 hour
        refreshThreshold: 5 * 60 * 1000, // 5 minutes
        maxConcurrentSessions: 3
      },
      security: {
        enforcePasswordPolicy: true,
        requireMFA: false,
        allowGuestAccess: false,
        auditLogging: true
      }
    }
    
    authManager = new AuthenticationManager(mockConfig)
  })

  afterEach(() => {
    authManager.destroy()
    vi.clearAllMocks()
  })

  describe('Local Authentication', () => {
    test('should create local user successfully', async () => {
      const result = await authManager.createLocalUser('testuser', 'password123', ['user'])
      expect(result).toBe(true)
    })

    test('should authenticate local user with valid credentials', async () => {
      // First create the user
      await authManager.createLocalUser('testuser', 'password123', ['user'])
      
      // Then authenticate
      const result = await authManager.authenticate('local', {
        username: 'testuser',
        password: 'password123'
      })

      expect(result.success).toBe(true)
      expect(result.user?.username).toBe('testuser')
      expect(result.user?.roles).toContain('user')
    })

    test('should fail authentication with invalid credentials', async () => {
      const result = await authManager.authenticate('local', {
        username: 'nonexistent',
        password: 'wrongpassword'
      })

      expect(result.success).toBe(false)
      expect(result.error).toBe('User not found')
    })

    test('should not create duplicate users', async () => {
      await authManager.createLocalUser('testuser', 'password123', ['user'])
      const result = await authManager.createLocalUser('testuser', 'password456', ['admin'])
      
      expect(result).toBe(false)
    })
  })

  describe('Session Management', () => {
    test('should create session after successful authentication', async () => {
      await authManager.createLocalUser('testuser', 'password123', ['user'])
      
      const result = await authManager.authenticate('local', {
        username: 'testuser',
        password: 'password123'
      })

      expect(result.success).toBe(true)
      expect(result.session).toBeDefined()
      expect(result.session?.sessionId).toBeDefined()
      expect(result.session?.user.username).toBe('testuser')
    })

    test('should check authentication status correctly', async () => {
      expect(authManager.isAuthenticated()).toBe(false)
      
      await authManager.createLocalUser('testuser', 'password123', ['user'])
      await authManager.authenticate('local', {
        username: 'testuser',
        password: 'password123'
      })

      expect(authManager.isAuthenticated()).toBe(true)
    })

    test('should logout and clear session', async () => {
      await authManager.createLocalUser('testuser', 'password123', ['user'])
      await authManager.authenticate('local', {
        username: 'testuser',
        password: 'password123'
      })

      expect(authManager.isAuthenticated()).toBe(true)
      
      await authManager.logout()
      
      expect(authManager.isAuthenticated()).toBe(false)
      expect(authManager.getCurrentSession()).toBeNull()
    })
  })

  describe('Role-Based Access Control', () => {
    test('should check user roles correctly', async () => {
      await authManager.createLocalUser('admin', 'password123', ['admin', 'user'])
      await authManager.authenticate('local', {
        username: 'admin',
        password: 'password123'
      })

      expect(authManager.hasRole('admin')).toBe(true)
      expect(authManager.hasRole('user')).toBe(true)
      expect(authManager.hasRole('nonexistent')).toBe(false)
    })

    test('should check permissions correctly', async () => {
      await authManager.createLocalUser('admin', 'password123', ['admin'])
      await authManager.authenticate('local', {
        username: 'admin',
        password: 'password123'
      })

      expect(authManager.hasPermission('read')).toBe(true)
      expect(authManager.hasPermission('write')).toBe(true)
      expect(authManager.hasPermission('manage_users')).toBe(true)
    })
  })

  describe('Error Handling', () => {
    test('should handle unsupported provider gracefully', async () => {
      const result = await authManager.authenticate('unsupported' as any, {
        username: 'test',
        password: 'test'
      })

      expect(result.success).toBe(false)
      expect(result.error).toContain('Unsupported authentication provider')
    })

    test('should handle missing credentials', async () => {
      const result = await authManager.authenticate('local', {
        username: '',
        password: ''
      })

      expect(result.success).toBe(false)
    })
  })

  describe('Events', () => {
    test('should emit authentication events', async () => {
      const authStartedSpy = vi.fn()
      const authSuccessSpy = vi.fn()

      authManager.on('authentication-started', authStartedSpy)
      authManager.on('authentication-success', authSuccessSpy)

      await authManager.createLocalUser('testuser', 'password123', ['user'])
      await authManager.authenticate('local', {
        username: 'testuser',
        password: 'password123'
      })

      expect(authStartedSpy).toHaveBeenCalledWith({
        provider: 'local',
        username: 'testuser'
      })
      expect(authSuccessSpy).toHaveBeenCalled()
    })

    test('should emit logout events', async () => {
      const logoutSpy = vi.fn()
      authManager.on('logout-complete', logoutSpy)

      await authManager.createLocalUser('testuser', 'password123', ['user'])
      await authManager.authenticate('local', {
        username: 'testuser',
        password: 'password123'
      })
      
      await authManager.logout()

      expect(logoutSpy).toHaveBeenCalled()
    })
  })
})