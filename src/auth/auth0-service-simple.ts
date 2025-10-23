import { EventEmitter } from 'events'
import type { Auth0Config } from './cloud-config'
import fetch from 'node-fetch'

export interface Auth0User {
  id: string
  email: string
  name: string
  nickname?: string
  picture?: string
  roles: string[]
  permissions: string[]
  lastLogin?: Date
  loginCount: number
  emailVerified: boolean
  multifactor?: string[]
  appMetadata: any
  userMetadata: any
}

export interface Auth0Session {
  accessToken: string
  idToken: string
  refreshToken?: string
  tokenType: string
  scope: string
  expiresAt: Date
  user: Auth0User
}

export interface Auth0LoginResult {
  success: boolean
  session?: Auth0Session
  error?: string
  requiresMFA?: boolean
  mfaToken?: string
}

export class Auth0Service extends EventEmitter {
  private config: Auth0Config
  private currentSession: Auth0Session | null = null

  constructor(config: Auth0Config) {
    super()
    this.config = config
  }

  public async login(email: string, password: string): Promise<Auth0LoginResult> {
    try {
      const response = await fetch(`https://${this.config.domain}/oauth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          grant_type: 'password',
          username: email,
          password: password,
          client_id: this.config.clientId,
          client_secret: this.config.clientSecret,
          scope: this.config.scope,
          audience: this.config.audience
        })
      })

      if (!response.ok) {
        throw new Error(`Authentication failed: ${response.statusText}`)
      }

      const tokens = await response.json() as any
      const userInfo = await this.getUserInfo(tokens.access_token)
      
      const session: Auth0Session = {
        accessToken: tokens.access_token,
        idToken: tokens.id_token,
        refreshToken: tokens.refresh_token,
        tokenType: tokens.token_type,
        scope: tokens.scope || this.config.scope,
        expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
        user: userInfo
      }

      this.currentSession = session
      this.emit('login-success', session)

      return {
        success: true,
        session
      }

    } catch (error: any) {
      this.emit('login-failed', error)
      return {
        success: false,
        error: error.message || 'Login failed'
      }
    }
  }

  public async loginWithMFA(mfaToken: string, otp: string): Promise<Auth0LoginResult> {
    try {
      const response = await fetch(`https://${this.config.domain}/oauth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          grant_type: 'http://auth0.com/oauth/grant-type/mfa-otp',
          client_id: this.config.clientId,
          client_secret: this.config.clientSecret,
          mfa_token: mfaToken,
          otp: otp
        })
      })

      if (!response.ok) {
        const error = await response.json() as any
        throw new Error(error.error_description || 'MFA verification failed')
      }

      const tokens = await response.json() as any
      const userInfo = await this.getUserInfo(tokens.access_token)

      const session: Auth0Session = {
        accessToken: tokens.access_token,
        idToken: tokens.id_token,
        refreshToken: tokens.refresh_token,
        tokenType: tokens.token_type,
        scope: tokens.scope || this.config.scope,
        expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
        user: userInfo
      }

      this.currentSession = session
      this.emit('mfa-login-success', session)

      return {
        success: true,
        session
      }

    } catch (error: any) {
      this.emit('mfa-login-failed', error)
      return {
        success: false,
        error: error.message || 'MFA verification failed'
      }
    }
  }

  public async refreshToken(): Promise<Auth0Session | null> {
    if (!this.currentSession?.refreshToken) {
      return null
    }

    try {
      const response = await fetch(`https://${this.config.domain}/oauth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          grant_type: 'refresh_token',
          refresh_token: this.currentSession.refreshToken,
          client_id: this.config.clientId,
          client_secret: this.config.clientSecret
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

  public async getUserInfo(accessToken: string): Promise<Auth0User> {
    try {
      const response = await fetch(`https://${this.config.domain}/userinfo`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      })

      if (!response.ok) {
        throw new Error('Failed to get user info')
      }

      const userInfo = await response.json() as any

      return {
        id: userInfo.sub,
        email: userInfo.email,
        name: userInfo.name,
        nickname: userInfo.nickname,
        picture: userInfo.picture,
        roles: [], // Would need additional API calls
        permissions: [],
        lastLogin: undefined,
        loginCount: 0,
        emailVerified: userInfo.email_verified,
        multifactor: [],
        appMetadata: {},
        userMetadata: {}
      }

    } catch (error) {
      throw new Error(`Failed to get user info: ${error}`)
    }
  }

  public getCurrentSession(): Auth0Session | null {
    return this.currentSession
  }

  public isSessionValid(): boolean {
    return this.currentSession !== null && 
           this.currentSession.expiresAt > new Date()
  }

  public getAuthorizationUrl(state?: string): string {
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      response_type: 'code',
      redirect_uri: this.config.redirectUri,
      scope: this.config.scope,
      audience: this.config.audience || ''
    })

    if (state) {
      params.set('state', state)
    }

    return `https://${this.config.domain}/authorize?${params.toString()}`
  }

  public async handleAuthorizationCode(code: string, _state?: string): Promise<Auth0LoginResult> {
    try {
      const response = await fetch(`https://${this.config.domain}/oauth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          grant_type: 'authorization_code',
          code: code,
          redirect_uri: this.config.redirectUri,
          client_id: this.config.clientId,
          client_secret: this.config.clientSecret
        })
      })

      if (!response.ok) {
        throw new Error('Authorization failed')
      }

      const tokens = await response.json() as any
      const userInfo = await this.getUserInfo(tokens.access_token)
      
      const session: Auth0Session = {
        accessToken: tokens.access_token,
        idToken: tokens.id_token,
        refreshToken: tokens.refresh_token,
        tokenType: tokens.token_type,
        scope: tokens.scope || this.config.scope,
        expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
        user: userInfo
      }

      this.currentSession = session
      this.emit('authorization-code-success', session)

      return {
        success: true,
        session
      }

    } catch (error: any) {
      this.emit('authorization-code-failed', error)
      
      return {
        success: false,
        error: error.message || 'Authorization failed'
      }
    }
  }

  public destroy(): void {
    this.removeAllListeners()
  }
}