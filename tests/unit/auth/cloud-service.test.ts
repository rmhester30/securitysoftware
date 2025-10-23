import { describe, expect, test, it, beforeEach, afterEach, beforeAll, afterAll, vi } from 'vitest'
import { CloudService } from '../../../src/auth/cloud-service.js'
import type { CloudConfig } from '../../../src/auth/cloud-config.js'

// Mock node-fetch
global.fetch = vi.fn()
const mockFetch = fetch as jest.MockedFunction<typeof fetch>

// Mock electron-store
vi.mock('electron-store', () => {
  return vi.fn().mockImplementation(() => ({
    get: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
  }))
})

describe('CloudService', () => {
  let cloudService: CloudService
  let mockConfig: CloudConfig

  beforeEach(() => {
    mockConfig = {
      provider: 'hybrid',
      endpoints: {
        api: 'https://api.test.com',
        auth: 'https://auth.test.com',
        telemetry: 'https://telemetry.test.com'
      },
      credentials: {
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      },
      features: {
        sso: true,
        mfa: true,
        conditionalAccess: true,
        deviceCompliance: true
      }
    }
    
    cloudService = new CloudService(mockConfig)
    vi.clearAllMocks()
  })

  afterEach(() => {
    cloudService.destroy()
  })

  describe('Initialization', () => {
    test('should initialize and check health endpoint', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ status: 'healthy' })
      } as Response)

      // Wait for the initialization to complete
      await new Promise(resolve => {
        cloudService.on('cloud-connected', resolve)
        cloudService.on('cloud-connection-failed', resolve)
      })
    })

    test('should handle health check failure', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
      } as Response)

      const failurePromise = new Promise(resolve => {
        cloudService.on('cloud-connection-failed', resolve)
      })

      await expect(failurePromise).resolves.toBeDefined()
    })
  })

  describe('Authentication', () => {
    test('should authenticate with cloud successfully', async () => {
      const mockTokenResponse = {
        access_token: 'test-access-token',
        refresh_token: 'test-refresh-token',
        expires_in: 3600,
        user_id: 'test-user-id'
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockTokenResponse
      } as Response)

      const credentials = {
        username: 'testuser',
        password: 'password123'
      }

      const session = await cloudService.authenticateWithCloud(credentials)

      expect(session.userId).toBe('test-user-id')
      expect(session.accessToken).toBe('test-access-token')
      expect(session.refreshToken).toBe('test-refresh-token')
      expect(mockFetch).toHaveBeenCalledWith(
        'https://auth.test.com/token',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'Client-ID': 'test-client-id'
          }),
          body: expect.stringContaining('test-client-secret')
        })
      )
    })

    test('should handle authentication failure', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized'
      } as Response)

      const credentials = {
        username: 'baduser',
        password: 'wrongpassword'
      }

      await expect(cloudService.authenticateWithCloud(credentials))
        .rejects.toThrow('Authentication failed: Unauthorized')
    })
  })

  describe('Token Refresh', () => {
    test('should refresh token successfully', async () => {
      // First authenticate to get a session
      const mockTokenResponse = {
        access_token: 'initial-token',
        refresh_token: 'refresh-token',
        expires_in: 3600,
        user_id: 'test-user-id'
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockTokenResponse
      } as Response)

      const session = await cloudService.authenticateWithCloud({
        username: 'testuser',
        password: 'password123'
      })

      // Mock refresh response
      const mockRefreshResponse = {
        access_token: 'new-access-token',
        refresh_token: 'new-refresh-token',
        expires_in: 3600
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockRefreshResponse
      } as Response)

      const refreshedSession = await cloudService.refreshSession()

      expect(refreshedSession?.accessToken).toBe('new-access-token')
      expect(refreshedSession?.refreshToken).toBe('new-refresh-token')
    })

    test('should handle refresh failure', async () => {
      // First authenticate
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: 'token',
          refresh_token: 'refresh',
          expires_in: 3600,
          user_id: 'user'
        })
      } as Response)

      await cloudService.authenticateWithCloud({
        username: 'testuser',
        password: 'password123'
      })

      // Mock refresh failure
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401
      } as Response)

      const logoutSpy = vi.fn()
      cloudService.on('logout-complete', logoutSpy)

      const result = await cloudService.refreshSession()

      expect(result).toBeNull()
      expect(logoutSpy).toHaveBeenCalled()
    })
  })

  describe('Data Synchronization', () => {
    test('should sync security data', async () => {
      // First authenticate
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: 'token',
          refresh_token: 'refresh',
          expires_in: 3600,
          user_id: 'user'
        })
      } as Response)

      await cloudService.authenticateWithCloud({
        username: 'testuser',
        password: 'password123'
      })

      // Mock sync response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true })
      } as Response)

      const testData = { threats: 5, quarantined: 2 }
      await cloudService.syncSecurityData(testData)

      expect(mockFetch).toHaveBeenLastCalledWith(
        'https://api.test.com/sync/security',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Authorization': 'Bearer token',
            'Content-Type': 'application/json'
          })
        })
      )
    })

    test('should handle sync failure', async () => {
      // First authenticate
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: 'token',
          refresh_token: 'refresh',
          expires_in: 3600,
          user_id: 'user'
        })
      } as Response)

      await cloudService.authenticateWithCloud({
        username: 'testuser',
        password: 'password123'
      })

      // Mock sync failure
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error'
      } as Response)

      const testData = { threats: 5 }
      
      await expect(cloudService.syncSecurityData(testData))
        .rejects.toThrow('Sync failed: Internal Server Error')
    })
  })

  describe('Telemetry', () => {
    test('should send telemetry data', async () => {
      // First authenticate
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: 'token',
          refresh_token: 'refresh',
          expires_in: 3600,
          user_id: 'user'
        })
      } as Response)

      await cloudService.authenticateWithCloud({
        username: 'testuser',
        password: 'password123'
      })

      // Mock telemetry response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ received: true })
      } as Response)

      await cloudService.sendTelemetry({
        userId: 'user',
        eventType: 'login',
        eventData: { provider: 'local' }
      })

      expect(mockFetch).toHaveBeenLastCalledWith(
        'https://telemetry.test.com/events',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Authorization': 'Bearer token'
          })
        })
      )
    })

    test('should handle telemetry failure gracefully', async () => {
      // First authenticate
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: 'token',
          refresh_token: 'refresh',
          expires_in: 3600,
          user_id: 'user'
        })
      } as Response)

      await cloudService.authenticateWithCloud({
        username: 'testuser',
        password: 'password123'
      })

      // Mock telemetry failure
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      // Should not throw
      await expect(cloudService.sendTelemetry({
        userId: 'user',
        eventType: 'login',
        eventData: {}
      })).resolves.toBeUndefined()
    })
  })

  describe('User Profile', () => {
    test('should fetch user profile', async () => {
      // First authenticate
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: 'token',
          refresh_token: 'refresh',
          expires_in: 3600,
          user_id: 'user-123'
        })
      } as Response)

      await cloudService.authenticateWithCloud({
        username: 'testuser',
        password: 'password123'
      })

      // Mock profile response
      const mockProfile = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        roles: ['user'],
        groups: ['employees'],
        isActive: true
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockProfile
      } as Response)

      const profile = await cloudService.fetchUserProfile()

      expect(profile?.email).toBe('test@example.com')
      expect(profile?.roles).toContain('user')
    })
  })

  describe('Session State', () => {
    test('should track connection state', () => {
      expect(cloudService.isConnected()).toBe(false)
    })

    test('should get current session', () => {
      const session = cloudService.getCurrentSession()
      expect(session).toBeNull()
    })
  })
})