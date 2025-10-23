import { EventEmitter } from 'events'
import type { OktaConfig } from './cloud-config'
import fetch from 'node-fetch'

export interface OktaUser {
  id: string
  email: string
  login: string
  firstName: string
  lastName: string
  displayName: string
  mobilePhone?: string
  status: 'ACTIVE' | 'SUSPENDED' | 'DEPROVISIONED' | 'LOCKED_OUT'
  groups: string[]
  roles: string[]
  profile: any
  lastLogin?: Date
  passwordChanged?: Date
  activated?: Date
}

export interface OktaSession {
  accessToken: string
  idToken?: string
  refreshToken?: string
  user: OktaUser
  expiresAt: Date
  refreshExpiresAt?: Date
  sessionId: string
}

export interface OktaLoginResult {
  success: boolean
  session?: OktaSession
  error?: string
  requiresMFA?: boolean
  factorType?: string
  factorId?: string
  stateToken?: string
}

export class OktaService extends EventEmitter {
  private config: OktaConfig
  private currentSession: OktaSession | null = null
  // private _isInitialized: boolean = true // Simplified - always ready

  constructor(config: OktaConfig) {
    super()
    this.config = config
  }

  public async directLogin(username: string, password: string): Promise<OktaLoginResult> {
    try {
      // Use Okta Authentication API for direct login
      const authResponse = await fetch(`https://${this.config.domain}/api/v1/authn`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          username,
          password,
          options: {
            multiOptionalFactorEnroll: false,
            warnBeforePasswordExpired: true
          }
        })
      })

      const authResult = await authResponse.json() as any

      if (authResult.status === 'SUCCESS') {
        // Create a session from the successful authentication
        const user: OktaUser = {
          id: authResult._embedded?.user?.id || username,
          email: authResult._embedded?.user?.profile?.email || username,
          login: authResult._embedded?.user?.profile?.login || username,
          firstName: authResult._embedded?.user?.profile?.firstName || '',
          lastName: authResult._embedded?.user?.profile?.lastName || '',
          displayName: authResult._embedded?.user?.profile?.displayName || username,
          status: 'ACTIVE',
          groups: [],
          roles: [],
          profile: authResult._embedded?.user?.profile || {}
        }
        
        const session: OktaSession = {
          accessToken: authResult.sessionToken,
          user,
          expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000), // 8 hours
          sessionId: this.generateSessionId()
        }

        this.currentSession = session
        this.emit('login-success', session)
        
        return { success: true, session }

      } else if (authResult.status === 'MFA_REQUIRED') {
        return {
          success: false,
          requiresMFA: true,
          factorType: authResult._embedded?.factors?.[0]?.factorType,
          factorId: authResult._embedded?.factors?.[0]?.id,
          stateToken: authResult.stateToken,
          error: 'Multi-factor authentication required'
        }

      } else {
        return {
          success: false,
          error: authResult.errorSummary || 'Authentication failed'
        }
      }

    } catch (error: any) {
      this.emit('login-failed', error)
      return {
        success: false,
        error: error.message || 'Login failed'
      }
    }
  }

  public async verifyMFA(stateToken: string, factorId: string, passCode: string): Promise<OktaLoginResult> {
    try {
      // Verify the MFA factor with Okta Authentication API
      const verifyResponse = await fetch(`https://${this.config.domain}/api/v1/authn/factors/${factorId}/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          stateToken: stateToken,
          passCode: passCode
        })
      })

      const verifyResult = await verifyResponse.json() as any

      if (verifyResult.status === 'SUCCESS') {
        // MFA verified successfully, create session
        const user: OktaUser = {
          id: verifyResult._embedded?.user?.id || 'unknown',
          email: verifyResult._embedded?.user?.profile?.email || '',
          login: verifyResult._embedded?.user?.profile?.login || '',
          firstName: verifyResult._embedded?.user?.profile?.firstName || '',
          lastName: verifyResult._embedded?.user?.profile?.lastName || '',
          displayName: verifyResult._embedded?.user?.profile?.displayName || '',
          status: 'ACTIVE',
          groups: [],
          roles: [],
          profile: verifyResult._embedded?.user?.profile || {}
        }

        const session: OktaSession = {
          accessToken: verifyResult.sessionToken,
          user,
          expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000), // 8 hours
          sessionId: this.generateSessionId()
        }

        this.currentSession = session
        this.emit('mfa-verified', session)

        return {
          success: true,
          session
        }

      } else {
        return {
          success: false,
          error: verifyResult.errorSummary || 'MFA verification failed'
        }
      }

    } catch (error: any) {
      this.emit('mfa-verification-failed', error)
      return {
        success: false,
        error: error.message || 'MFA verification failed'
      }
    }
  }

  public getAuthorizationUrl(_state?: string): string {
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      response_type: 'code',
      scope: this.config.scopes.join(' '),
      redirect_uri: this.config.redirectUri
    })

    return `https://${this.config.domain}/oauth2/v1/authorize?${params.toString()}`
  }

  public async handleAuthorizationCode(code: string, _state?: string): Promise<OktaLoginResult> {
    try {
      const response = await fetch(`https://${this.config.domain}/oauth2/v1/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString('base64')}`
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code: code,
          redirect_uri: this.config.redirectUri
        })
      })

      if (!response.ok) {
        throw new Error('Token exchange failed')
      }

      const tokens = await response.json() as any
      const user = await this.getUserInfo(tokens.access_token)
      
      const session: OktaSession = {
        accessToken: tokens.access_token,
        idToken: tokens.id_token,
        refreshToken: tokens.refresh_token,
        user,
        expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
        sessionId: this.generateSessionId()
      }

      this.currentSession = session
      this.emit('authorization-success', session)
      
      return { success: true, session }

    } catch (error: any) {
      this.emit('authorization-failed', error)
      return {
        success: false,
        error: error.message || 'Authorization failed'
      }
    }
  }

  public async refreshToken(): Promise<OktaSession | null> {
    if (!this.currentSession?.refreshToken) {
      return null
    }

    try {
      const response = await fetch(`https://${this.config.domain}/oauth2/v1/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString('base64')}`
        },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: this.currentSession.refreshToken
        })
      })

      if (!response.ok) {
        throw new Error('Token refresh failed')
      }

      const tokens = await response.json() as any
      
      this.currentSession = {
        ...this.currentSession,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token || this.currentSession.refreshToken,
        expiresAt: new Date(Date.now() + tokens.expires_in * 1000)
      }

      this.emit('token-refreshed', this.currentSession)
      return this.currentSession

    } catch (error) {
      this.emit('token-refresh-failed', error)
      await this.logout()
      return null
    }
  }

  public async logout(): Promise<void> {
    this.currentSession = null
    this.emit('logout-complete')
  }

  public async getUserInfo(accessToken: string): Promise<OktaUser> {
    try {
      const response = await fetch(`https://${this.config.domain}/oauth2/v1/userinfo`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      })

      if (!response.ok) {
        throw new Error('Failed to fetch user info')
      }

      const userInfo = await response.json() as any

      return {
        id: userInfo.sub,
        email: userInfo.email,
        login: userInfo.preferred_username || userInfo.email,
        firstName: userInfo.given_name || '',
        lastName: userInfo.family_name || '',
        displayName: userInfo.name || userInfo.email,
        status: 'ACTIVE',
        groups: userInfo.groups || [],
        roles: [],
        profile: userInfo
      }

    } catch (error) {
      throw new Error(`Failed to get user info: ${error}`)
    }
  }

  public getCurrentSession(): OktaSession | null {
    return this.currentSession
  }

  public isSessionValid(): boolean {
    return this.currentSession !== null && 
           this.currentSession.expiresAt > new Date()
  }

  private generateSessionId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36)
  }


  public async waitForInitialization(): Promise<void> {
    // Always ready in simplified version
    return Promise.resolve()
  }

  public destroy(): void {
    this.removeAllListeners()
  }
}