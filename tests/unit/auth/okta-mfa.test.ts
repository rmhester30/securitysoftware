import { OktaService } from '../../../src/auth/okta-service-simple'
import type { OktaConfig } from '../../../src/auth/cloud-config'
import fetch from 'node-fetch'

// Mock node-fetch
vi.mock('node-fetch')
const mockFetch = fetch as jest.MockedFunction<typeof fetch>

describe('OktaService - MFA Implementation', () => {
  let service: OktaService
  const testConfig: OktaConfig = {
    domain: 'test.okta.com',
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    redirectUri: 'http://localhost:3000/callback',
    scopes: ['openid', 'profile', 'email']
  }

  beforeEach(() => {
    service = new OktaService(testConfig)
    vi.clearAllMocks()
  })

  afterEach(() => {
    service.destroy()
  })

  describe('verifyMFA', () => {
    it('should successfully verify MFA with valid passcode', async () => {
      const mockVerifyResponse = {
        status: 'SUCCESS',
        sessionToken: 'verified-session-token',
        _embedded: {
          user: {
            id: 'okta-user-123',
            profile: {
              email: 'user@example.com',
              login: 'user@example.com',
              firstName: 'Test',
              lastName: 'User',
              displayName: 'Test User'
            }
          }
        }
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockVerifyResponse
      } as any)

      const result = await service.verifyMFA(
        'test-state-token',
        'test-factor-id',
        '123456'
      )

      expect(result.success).toBe(true)
      expect(result.session).toBeDefined()
      expect(result.session?.accessToken).toBe('verified-session-token')
      expect(result.session?.user.email).toBe('user@example.com')

      // Verify the correct API call was made
      expect(mockFetch).toHaveBeenCalledWith(
        `https://${testConfig.domain}/api/v1/authn/factors/test-factor-id/verify`,
        expect.objectContaining({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        })
      )
    })

    it('should fail with invalid passcode', async () => {
      const mockErrorResponse = {
        status: 'MFA_CHALLENGE',
        errorSummary: 'Invalid passcode. Please try again.'
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockErrorResponse
      } as any)

      const result = await service.verifyMFA(
        'test-state-token',
        'test-factor-id',
        'wrong-code'
      )

      expect(result.success).toBe(false)
      expect(result.error).toContain('Invalid passcode')
    })

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Connection timeout'))

      const result = await service.verifyMFA(
        'test-state-token',
        'test-factor-id',
        '123456'
      )

      expect(result.success).toBe(false)
      expect(result.error).toBe('Connection timeout')
    })

    it('should emit mfa-verified event on successful verification', async () => {
      const mockVerifyResponse = {
        status: 'SUCCESS',
        sessionToken: 'verified-token',
        _embedded: {
          user: {
            id: 'okta-user-123',
            profile: {
              email: 'user@example.com',
              login: 'user@example.com',
              firstName: 'Test',
              lastName: 'User',
              displayName: 'Test User'
            }
          }
        }
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockVerifyResponse
      } as any)

      const eventSpy = vi.fn()
      service.on('mfa-verified', eventSpy)

      await service.verifyMFA('test-state-token', 'test-factor-id', '123456')

      expect(eventSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          accessToken: 'verified-token'
        })
      )
    })

    it('should emit mfa-verification-failed event on failure', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Verification failed'))

      const eventSpy = vi.fn()
      service.on('mfa-verification-failed', eventSpy)

      await service.verifyMFA('test-state-token', 'test-factor-id', 'wrong')

      expect(eventSpy).toHaveBeenCalled()
    })

    it('should properly format the MFA verification request', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ status: 'FAILED' })
      } as any)

      await service.verifyMFA('my-state-token', 'my-factor-id', '654321')

      const callArgs = mockFetch.mock.calls[0]
      const requestBody = JSON.parse(callArgs[1]?.body as string)

      expect(requestBody).toEqual({
        stateToken: 'my-state-token',
        passCode: '654321'
      })
    })

    it('should store session after successful MFA verification', async () => {
      const mockVerifyResponse = {
        status: 'SUCCESS',
        sessionToken: 'verified-token',
        _embedded: {
          user: {
            id: 'okta-user-123',
            profile: {
              email: 'test@example.com',
              login: 'test@example.com',
              firstName: 'Test',
              lastName: 'User',
              displayName: 'Test User'
            }
          }
        }
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockVerifyResponse
      } as any)

      await service.verifyMFA('test-state-token', 'test-factor-id', '123456')

      const currentSession = service.getCurrentSession()
      expect(currentSession).not.toBeNull()
      expect(currentSession?.accessToken).toBe('verified-token')
    })

    it('should generate unique session IDs', async () => {
      const mockVerifyResponse = {
        status: 'SUCCESS',
        sessionToken: 'token1',
        _embedded: {
          user: {
            id: 'user1',
            profile: {
              email: 'user1@example.com',
              login: 'user1@example.com',
              firstName: 'User',
              lastName: 'One',
              displayName: 'User One'
            }
          }
        }
      }

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => mockVerifyResponse
      } as any)

      await service.verifyMFA('token1', 'factor1', '111111')
      const session1 = service.getCurrentSession()

      await service.verifyMFA('token2', 'factor2', '222222')
      const session2 = service.getCurrentSession()

      expect(session1?.sessionId).toBeDefined()
      expect(session2?.sessionId).toBeDefined()
      expect(session1?.sessionId).not.toBe(session2?.sessionId)
    })
  })

  describe('MFA Integration with Direct Login', () => {
    it('should transition from directLogin to MFA flow when required', async () => {
      // First attempt direct login that requires MFA
      const mockAuthResponse = {
        status: 'MFA_REQUIRED',
        stateToken: 'temp-state-token',
        _embedded: {
          factors: [
            {
              id: 'factor-123',
              factorType: 'token:software:totp'
            }
          ]
        }
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockAuthResponse
      } as any)

      const loginResult = await service.directLogin('user@example.com', 'password')

      expect(loginResult.success).toBe(false)
      expect(loginResult.requiresMFA).toBe(true)
      expect(loginResult.stateToken).toBe('temp-state-token')
      expect(loginResult.factorId).toBe('factor-123')

      // Then complete MFA
      const mockVerifyResponse = {
        status: 'SUCCESS',
        sessionToken: 'final-session-token',
        _embedded: {
          user: {
            id: 'okta-user-123',
            profile: {
              email: 'user@example.com',
              login: 'user@example.com',
              firstName: 'Test',
              lastName: 'User',
              displayName: 'Test User'
            }
          }
        }
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockVerifyResponse
      } as any)

      const mfaResult = await service.verifyMFA('temp-state-token', 'factor-123', '123456')

      expect(mfaResult.success).toBe(true)
      expect(mfaResult.session?.accessToken).toBe('final-session-token')
    })

    it('should handle multiple MFA factors', async () => {
      const mockAuthResponse = {
        status: 'MFA_REQUIRED',
        stateToken: 'state-token',
        _embedded: {
          factors: [
            {
              id: 'sms-factor',
              factorType: 'sms'
            },
            {
              id: 'totp-factor',
              factorType: 'token:software:totp'
            }
          ]
        }
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockAuthResponse
      } as any)

      const loginResult = await service.directLogin('user@example.com', 'password')

      expect(loginResult.requiresMFA).toBe(true)
      expect(loginResult.factorType).toBe('sms') // Returns first factor
      expect(loginResult.factorId).toBe('sms-factor')
    })
  })

  describe('Session Expiration', () => {
    it('should set correct expiration time for MFA sessions', async () => {
      const mockVerifyResponse = {
        status: 'SUCCESS',
        sessionToken: 'token',
        _embedded: {
          user: {
            id: 'user-123',
            profile: {
              email: 'user@example.com',
              login: 'user@example.com',
              firstName: 'Test',
              lastName: 'User',
              displayName: 'Test User'
            }
          }
        }
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockVerifyResponse
      } as any)

      const beforeTime = Date.now()
      await service.verifyMFA('test-state-token', 'test-factor-id', '123456')
      const afterTime = Date.now()

      const session = service.getCurrentSession()
      const expirationTime = session?.expiresAt.getTime() || 0

      // Session should expire in approximately 8 hours (28800000 ms)
      const expectedExpiration = beforeTime + 8 * 60 * 60 * 1000
      expect(expirationTime).toBeGreaterThanOrEqual(expectedExpiration - 1000)
      expect(expirationTime).toBeLessThanOrEqual(afterTime + 8 * 60 * 60 * 1000 + 1000)
    })
  })
})