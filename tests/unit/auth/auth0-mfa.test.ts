import { Auth0Service } from '../../../src/auth/auth0-service-simple'
import type { Auth0Config } from '../../../src/auth/cloud-config'
import fetch from 'node-fetch'

// Mock node-fetch
vi.mock('node-fetch')
const mockFetch = fetch as jest.MockedFunction<typeof fetch>

describe('Auth0Service - MFA Implementation', () => {
  let service: Auth0Service
  const testConfig: Auth0Config = {
    domain: 'test.auth0.com',
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    audience: 'https://test-api',
    scope: 'openid profile email',
    redirectUri: 'http://localhost:3000/callback'
  }

  beforeEach(() => {
    service = new Auth0Service(testConfig)
    vi.clearAllMocks()
  })

  afterEach(() => {
    service.destroy()
  })

  describe('loginWithMFA', () => {
    it('should successfully verify MFA with valid OTP', async () => {
      const mockTokenResponse = {
        access_token: 'mfa-access-token',
        id_token: 'mfa-id-token',
        refresh_token: 'mfa-refresh-token',
        token_type: 'Bearer',
        expires_in: 3600,
        scope: 'openid profile email'
      }

      const mockUserInfo = {
        sub: 'auth0|123456',
        email: 'user@example.com',
        name: 'Test User',
        email_verified: true
      }

      // Mock token endpoint
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockTokenResponse
      } as any)

      // Mock userinfo endpoint
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockUserInfo
      } as any)

      const result = await service.loginWithMFA('test-mfa-token', '123456')

      expect(result.success).toBe(true)
      expect(result.session).toBeDefined()
      expect(result.session?.accessToken).toBe('mfa-access-token')
      expect(result.session?.user.email).toBe('user@example.com')

      // Verify the correct API calls were made
      expect(mockFetch).toHaveBeenCalledWith(
        `https://${testConfig.domain}/oauth/token`,
        expect.objectContaining({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: expect.stringContaining('http://auth0.com/oauth/grant-type/mfa-otp')
        })
      )
    })

    it('should fail with invalid OTP', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          error: 'invalid_grant',
          error_description: 'Invalid OTP code'
        })
      } as any)

      const result = await service.loginWithMFA('test-mfa-token', 'invalid-otp')

      expect(result.success).toBe(false)
      expect(result.error).toContain('Invalid OTP')
    })

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      const result = await service.loginWithMFA('test-mfa-token', '123456')

      expect(result.success).toBe(false)
      expect(result.error).toBe('Network error')
    })

    it('should emit mfa-login-success event on successful verification', async () => {
      const mockTokenResponse = {
        access_token: 'mfa-access-token',
        id_token: 'mfa-id-token',
        token_type: 'Bearer',
        expires_in: 3600
      }

      const mockUserInfo = {
        sub: 'auth0|123456',
        email: 'user@example.com',
        email_verified: true
      }

      mockFetch
        .mockResolvedValueOnce({ ok: true, json: async () => mockTokenResponse } as any)
        .mockResolvedValueOnce({ ok: true, json: async () => mockUserInfo } as any)

      const eventSpy = vi.fn()
      service.on('mfa-login-success', eventSpy)

      await service.loginWithMFA('test-mfa-token', '123456')

      expect(eventSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          accessToken: 'mfa-access-token'
        })
      )
    })

    it('should emit mfa-login-failed event on failure', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error_description: 'Invalid OTP' })
      } as any)

      const eventSpy = vi.fn()
      service.on('mfa-login-failed', eventSpy)

      await service.loginWithMFA('test-mfa-token', 'wrong-otp')

      expect(eventSpy).toHaveBeenCalled()
    })

    it('should properly format the MFA request body', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'test' })
      } as any)

      await service.loginWithMFA('my-mfa-token', '654321')

      const callArgs = mockFetch.mock.calls[0]
      const requestBody = JSON.parse(callArgs[1]?.body as string)

      expect(requestBody).toEqual({
        grant_type: 'http://auth0.com/oauth/grant-type/mfa-otp',
        client_id: testConfig.clientId,
        client_secret: testConfig.clientSecret,
        mfa_token: 'my-mfa-token',
        otp: '654321'
      })
    })

    it('should store session in currentSession after successful MFA', async () => {
      const mockTokenResponse = {
        access_token: 'mfa-access-token',
        id_token: 'mfa-id-token',
        token_type: 'Bearer',
        expires_in: 3600
      }

      const mockUserInfo = {
        sub: 'auth0|123',
        email: 'test@example.com',
        email_verified: true
      }

      mockFetch
        .mockResolvedValueOnce({ ok: true, json: async () => mockTokenResponse } as any)
        .mockResolvedValueOnce({ ok: true, json: async () => mockUserInfo } as any)

      await service.loginWithMFA('test-mfa-token', '123456')

      const currentSession = service.getCurrentSession()
      expect(currentSession).not.toBeNull()
      expect(currentSession?.accessToken).toBe('mfa-access-token')
    })
  })

  describe('MFA Integration with Regular Login', () => {
    it('should transition from login to MFA flow when required', async () => {
      // First attempt regular login that requires MFA
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => ({
          error: 'mfa_required',
          error_description: 'MFA required',
          mfa_token: 'temp-mfa-token'
        })
      } as any)

      const loginResult = await service.login('user@example.com', 'password')

      // Then complete MFA
      const mockTokenResponse = {
        access_token: 'final-access-token',
        id_token: 'final-id-token',
        token_type: 'Bearer',
        expires_in: 3600
      }

      const mockUserInfo = {
        sub: 'auth0|123',
        email: 'user@example.com',
        email_verified: true
      }

      mockFetch
        .mockResolvedValueOnce({ ok: true, json: async () => mockTokenResponse } as any)
        .mockResolvedValueOnce({ ok: true, json: async () => mockUserInfo } as any)

      const mfaResult = await service.loginWithMFA('temp-mfa-token', '123456')

      expect(mfaResult.success).toBe(true)
      expect(mfaResult.session?.accessToken).toBe('final-access-token')
    })
  })
})