import { EventEmitter } from 'events'
import Store from 'electron-store'
import bcrypt from 'bcryptjs'
import { defaultAuthConfig } from './cloud-config'
import { CloudService } from './cloud-service'
import { ActiveDirectoryService } from './active-directory'
import type { AuthConfig } from './cloud-config'
import type { CloudSession } from './cloud-service'
import type { ADAuthResult } from './active-directory'
import { Auth0Service } from './auth0-service-simple'
import { OktaService } from './okta-service-simple'
import type { Auth0Session, Auth0LoginResult } from './auth0-service-simple'
import type { OktaSession, OktaLoginResult } from './okta-service-simple'
import { RetryHandler } from './retry-handler'

export type AuthProvider = 'local' | 'activedirectory' | 'auth0' | 'okta' | 'cloud'

export interface UnifiedUser {
  id: string
  username: string
  email: string
  displayName: string
  firstName?: string
  lastName?: string
  roles: string[]
  groups: string[]
  permissions: string[]
  provider: AuthProvider
  lastLogin?: Date
  isActive: boolean
  profileData: any
}

export interface AuthSession {
  sessionId: string
  user: UnifiedUser
  provider: AuthProvider
  accessToken?: string
  refreshToken?: string
  expiresAt: Date
  createdAt: Date
  lastActivity: Date
  deviceInfo: {
    id: string
    name: string
    os: string
  }
}

export interface AuthResult {
  success: boolean
  session?: AuthSession
  user?: UnifiedUser
  error?: string
  requiresMFA?: boolean
  mfaData?: any
}

export interface LocalCredentials {
  username: string
  passwordHash: string
  salt: string
  roles: string[]
  isActive: boolean
  createdAt: Date
  lastLogin?: Date
}

export class AuthenticationManager extends EventEmitter {
  private config: AuthConfig
  private store: Store
  private cloudService: CloudService | null = null
  private adService: ActiveDirectoryService | null = null
  private auth0Service: Auth0Service | null = null
  private oktaService: OktaService | null = null
  private currentSession: AuthSession | null = null
  private sessionTimeout: NodeJS.Timeout | null = null
  private retryHandler: RetryHandler

  constructor(config?: Partial<AuthConfig>) {
    super()
    this.config = { ...defaultAuthConfig, ...config }
    this.store = new Store({
      name: 'entgrade-auth',
      encryptionKey: 'entgrade-auth-encryption-key'
    })

    // Initialize retry handler
    this.retryHandler = new RetryHandler({
      maxAttempts: 3,
      initialDelay: 1000,
      maxDelay: 5000,
      backoffMultiplier: 2
    })

    // Forward retry events
    this.retryHandler.on('retry-scheduled', (data) => {
      this.emit('auth-retry-scheduled', data)
    })
    this.retryHandler.on('max-attempts-reached', (data) => {
      this.emit('auth-max-retries-reached', data)
    })

    this.initializeServices()
    this.loadPersistedSession()
  }

  private initializeServices(): void {
    // Initialize Cloud Service
    this.cloudService = new CloudService(this.config.cloud)
    this.cloudService.on('authentication-success', (session: CloudSession) => {
      this.handleProviderAuth('cloud', session)
    })

    // Initialize Active Directory Service
    if (this.config.providers.activeDirectory) {
      this.adService = new ActiveDirectoryService(this.config.providers.activeDirectory)
      this.adService.on('authentication-success', (result) => {
        this.handleProviderAuth('activedirectory', result)
      })
    }

    // Initialize Auth0 Service
    if (this.config.providers.auth0) {
      this.auth0Service = new Auth0Service(this.config.providers.auth0)
      this.auth0Service.on('login-success', (session: Auth0Session) => {
        this.handleProviderAuth('auth0', session)
      })
    }

    // Initialize Okta Service
    if (this.config.providers.okta) {
      this.oktaService = new OktaService(this.config.providers.okta)
      this.oktaService.on('authorization-success', (session: OktaSession) => {
        this.handleProviderAuth('okta', session)
      })
    }
  }

  public async authenticate(provider: AuthProvider, credentials: any): Promise<AuthResult> {
    try {
      this.emit('authentication-started', { provider, username: credentials.username })

      let result: AuthResult

      switch (provider) {
        case 'local':
          result = await this.authenticateLocal(credentials.username, credentials.password)
          break

        case 'activedirectory':
          if (!this.adService) {
            throw new Error('Active Directory not configured')
          }
          const adResult = await this.adService.authenticate(credentials.username, credentials.password)
          result = this.mapADResult(adResult)
          break

        case 'auth0':
          if (!this.auth0Service) {
            throw new Error('Auth0 not configured')
          }
          const auth0Result = await this.auth0Service.login(credentials.username, credentials.password)
          result = this.mapAuth0Result(auth0Result)
          break

        case 'okta':
          if (!this.oktaService) {
            throw new Error('Okta not configured')
          }
          const oktaResult = await this.oktaService.directLogin(credentials.username, credentials.password)
          result = this.mapOktaResult(oktaResult)
          break

        case 'cloud':
          if (!this.cloudService) {
            throw new Error('Cloud service not configured')
          }
          const cloudSession = await this.cloudService.authenticateWithCloud(credentials)
          result = await this.mapCloudResult(cloudSession)
          break

        default:
          throw new Error(`Unsupported authentication provider: ${provider}`)
      }

      if (result.success && result.session) {
        this.setCurrentSession(result.session)
        this.emit('authentication-success', result)

        // Send telemetry
        if (this.cloudService) {
          await this.cloudService.sendTelemetry({
            userId: result.user!.id,
            eventType: 'login',
            eventData: { provider, success: true }
          })
        }
      } else {
        this.emit('authentication-failed', result)
      }

      return result

    } catch (error) {
      const errorResult: AuthResult = {
        success: false,
        error: error instanceof Error ? error.message : 'Authentication failed'
      }

      this.emit('authentication-error', error)
      return errorResult
    }
  }

  public async authenticateLocal(username: string, password: string): Promise<AuthResult> {
    const credentials = this.store.get(`localUsers.${username}`) as LocalCredentials | undefined

    if (!credentials) {
      return {
        success: false,
        error: 'User not found'
      }
    }

    if (!credentials.isActive) {
      return {
        success: false,
        error: 'Account disabled'
      }
    }

    const isValidPassword = await bcrypt.compare(password, credentials.passwordHash)
    if (!isValidPassword) {
      return {
        success: false,
        error: 'Invalid credentials'
      }
    }

    const user: UnifiedUser = {
      id: username,
      username,
      email: username,
      displayName: username,
      roles: credentials.roles,
      groups: [],
      permissions: this.getRolePermissions(credentials.roles),
      provider: 'local',
      lastLogin: new Date(),
      isActive: true,
      profileData: {}
    }

    const session = this.createSession(user, 'local')

    // Update last login
    this.store.set(`localUsers.${username}.lastLogin`, new Date())

    return {
      success: true,
      session,
      user
    }
  }

  public async createLocalUser(username: string, password: string, roles: string[] = ['user']): Promise<boolean> {
    try {
      if (this.store.has(`localUsers.${username}`)) {
        throw new Error('User already exists')
      }

      const salt = await bcrypt.genSalt(12)
      const passwordHash = await bcrypt.hash(password, salt)

      const credentials: LocalCredentials = {
        username,
        passwordHash,
        salt,
        roles,
        isActive: true,
        createdAt: new Date()
      }

      this.store.set(`localUsers.${username}`, credentials)
      this.emit('local-user-created', { username, roles })

      return true

    } catch (error) {
      this.emit('local-user-creation-failed', { username, error })
      return false
    }
  }

  public async verifyMFA(provider: AuthProvider, mfaData: any): Promise<AuthResult> {
    try {
      let result: AuthResult

      switch (provider) {
        case 'auth0':
          if (!this.auth0Service) {
            throw new Error('Auth0 not configured')
          }
          const auth0Result = await this.auth0Service.loginWithMFA(mfaData.mfaToken, mfaData.otp)
          result = this.mapAuth0Result(auth0Result)
          break

        case 'okta':
          if (!this.oktaService) {
            throw new Error('Okta not configured')
          }
          const oktaResult = await this.oktaService.verifyMFA(mfaData.stateToken, mfaData.factorId, mfaData.passCode)
          result = this.mapOktaResult(oktaResult)
          break

        default:
          throw new Error(`MFA not supported for provider: ${provider}`)
      }

      if (result.success && result.session) {
        this.setCurrentSession(result.session)
        this.emit('mfa-success', result)
      }

      return result

    } catch (error) {
      const errorResult: AuthResult = {
        success: false,
        error: error instanceof Error ? error.message : 'MFA verification failed'
      }

      this.emit('mfa-failed', errorResult)
      return errorResult
    }
  }

  public async logout(): Promise<void> {
    if (this.currentSession) {
      const provider = this.currentSession.provider

      // Logout from specific provider
      try {
        switch (provider) {
          case 'activedirectory':
            this.adService?.disconnect()
            break
          case 'auth0':
            await this.auth0Service?.logout()
            break
          case 'okta':
            await this.oktaService?.logout()
            break
          case 'cloud':
            await this.cloudService?.logout()
            break
        }
      } catch (error) {
        console.warn(`Provider logout failed:`, error)
      }

      // Send telemetry
      if (this.cloudService && this.currentSession.user) {
        await this.cloudService.sendTelemetry({
          userId: this.currentSession.user.id,
          eventType: 'logout',
          eventData: { provider }
        })
      }

      this.clearCurrentSession()
      this.emit('logout-complete')
    }
  }

  public async refreshSession(): Promise<boolean> {
    if (!this.currentSession) {
      return false
    }

    try {
      const provider = this.currentSession.provider

      switch (provider) {
        case 'local':
          // Local sessions don't need refresh, just extend expiry
          this.currentSession.expiresAt = new Date(Date.now() + this.config.session.timeout)
          break

        case 'auth0':
          if (this.auth0Service) {
            const refreshedSession = await this.auth0Service.refreshToken()
            if (refreshedSession) {
              this.currentSession = this.mapAuth0Session(refreshedSession)
            }
          }
          break

        case 'okta':
          if (this.oktaService) {
            const refreshedSession = await this.oktaService.refreshToken()
            if (refreshedSession) {
              this.currentSession = this.mapOktaSession(refreshedSession)
            }
          }
          break

        case 'cloud':
          if (this.cloudService) {
            const refreshedSession = await this.cloudService.refreshSession()
            if (refreshedSession) {
              this.currentSession = await this.mapCloudSession(refreshedSession)
            }
          }
          break
      }

      if (this.currentSession) {
        this.store.set('currentSession', this.currentSession)
        this.emit('session-refreshed', this.currentSession)
        return true
      }

    } catch (error) {
      this.emit('session-refresh-failed', error)
    }

    return false
  }

  public getCurrentSession(): AuthSession | null {
    return this.currentSession
  }

  public getCurrentUser(): UnifiedUser | null {
    return this.currentSession?.user || null
  }

  public isAuthenticated(): boolean {
    return this.currentSession !== null && this.currentSession.expiresAt > new Date()
  }

  public hasRole(role: string): boolean {
    return this.currentSession?.user.roles.includes(role) || false
  }

  public hasPermission(permission: string): boolean {
    return this.currentSession?.user.permissions.includes(permission) || false
  }

  public getAuthorizationUrl(provider: AuthProvider, state?: string): string {
    switch (provider) {
      case 'auth0':
        if (!this.auth0Service) throw new Error('Auth0 not configured')
        return this.auth0Service.getAuthorizationUrl(state)

      case 'okta':
        if (!this.oktaService) throw new Error('Okta not configured')
        return this.oktaService.getAuthorizationUrl(state)

      default:
        throw new Error(`Authorization URL not supported for provider: ${provider}`)
    }
  }

  public async handleAuthorizationCode(provider: AuthProvider, code: string, state?: string): Promise<AuthResult> {
    switch (provider) {
      case 'auth0':
        if (!this.auth0Service) throw new Error('Auth0 not configured')
        const auth0Result = await this.auth0Service.handleAuthorizationCode(code, state)
        return this.mapAuth0Result(auth0Result)

      case 'okta':
        if (!this.oktaService) throw new Error('Okta not configured')
        const oktaResult = await this.oktaService.handleAuthorizationCode(code, state)
        return this.mapOktaResult(oktaResult)

      default:
        throw new Error(`Authorization code handling not supported for provider: ${provider}`)
    }
  }

  private setCurrentSession(session: AuthSession): void {
    this.currentSession = session
    this.store.set('currentSession', session)
    
    // Set session timeout
    if (this.sessionTimeout) {
      clearTimeout(this.sessionTimeout)
    }
    
    const timeToExpiry = session.expiresAt.getTime() - Date.now()
    this.sessionTimeout = setTimeout(() => {
      this.emit('session-expired')
      this.clearCurrentSession()
    }, timeToExpiry)

    this.emit('session-created', session)
  }

  private clearCurrentSession(): void {
    this.currentSession = null
    this.store.delete('currentSession')
    
    if (this.sessionTimeout) {
      clearTimeout(this.sessionTimeout)
      this.sessionTimeout = null
    }

    this.emit('session-cleared')
  }

  private loadPersistedSession(): void {
    const persistedSession = this.store.get('currentSession') as AuthSession | undefined
    
    if (persistedSession && new Date(persistedSession.expiresAt) > new Date()) {
      this.currentSession = persistedSession
      this.emit('session-restored', persistedSession)
    }
  }

  private createSession(user: UnifiedUser, provider: AuthProvider): AuthSession {
    const { v4: uuidv4 } = require('uuid')
    
    return {
      sessionId: uuidv4(),
      user,
      provider,
      expiresAt: new Date(Date.now() + this.config.session.timeout),
      createdAt: new Date(),
      lastActivity: new Date(),
      deviceInfo: {
        id: this.getDeviceId(),
        name: require('os').hostname(),
        os: require('os').platform()
      }
    }
  }

  private getDeviceId(): string {
    let deviceId = this.store.get('deviceId') as string
    if (!deviceId) {
      const { v4: uuidv4 } = require('uuid')
      deviceId = uuidv4()
      this.store.set('deviceId', deviceId)
    }
    return deviceId
  }

  private getRolePermissions(roles: string[]): string[] {
    const permissionMap: Record<string, string[]> = {
      admin: ['read', 'write', 'delete', 'manage_users', 'manage_settings', 'view_audit'],
      user: ['read', 'write'],
      viewer: ['read'],
      security_admin: ['read', 'write', 'manage_security', 'view_audit'],
      auditor: ['read', 'view_audit']
    }

    const permissions = new Set<string>()
    roles.forEach(role => {
      const rolePermissions = permissionMap[role] || []
      rolePermissions.forEach(permission => permissions.add(permission))
    })

    return Array.from(permissions)
  }

  // Mapping methods for different providers
  private mapADResult(result: ADAuthResult): AuthResult {
    if (!result.success || !result.user) {
      return {
        success: false,
        error: result.error,
        requiresMFA: false
      }
    }

    const user: UnifiedUser = {
      id: result.user.id,
      username: result.user.username,
      email: result.user.email,
      displayName: result.user.displayName,
      firstName: result.user.firstName,
      lastName: result.user.lastName,
      roles: result.user.groups,
      groups: result.user.groups,
      permissions: this.getRolePermissions(result.user.groups),
      provider: 'activedirectory',
      lastLogin: result.user.lastLogin,
      isActive: result.user.accountEnabled,
      profileData: result.user
    }

    return {
      success: true,
      session: this.createSession(user, 'activedirectory'),
      user
    }
  }

  private mapAuth0Result(result: Auth0LoginResult): AuthResult {
    if (!result.success || !result.session) {
      return {
        success: false,
        error: result.error,
        requiresMFA: result.requiresMFA,
        mfaData: result.mfaToken ? { mfaToken: result.mfaToken } : undefined
      }
    }

    const session = this.mapAuth0Session(result.session)
    return {
      success: true,
      session,
      user: session.user
    }
  }

  private mapAuth0Session(auth0Session: Auth0Session): AuthSession {
    const user: UnifiedUser = {
      id: auth0Session.user.id,
      username: auth0Session.user.email,
      email: auth0Session.user.email,
      displayName: auth0Session.user.name,
      roles: auth0Session.user.roles,
      groups: auth0Session.user.roles,
      permissions: [...auth0Session.user.permissions, ...this.getRolePermissions(auth0Session.user.roles)],
      provider: 'auth0',
      lastLogin: auth0Session.user.lastLogin,
      isActive: true,
      profileData: auth0Session.user
    }

    return {
      sessionId: require('uuid').v4(),
      user,
      provider: 'auth0',
      accessToken: auth0Session.accessToken,
      refreshToken: auth0Session.refreshToken,
      expiresAt: auth0Session.expiresAt,
      createdAt: new Date(),
      lastActivity: new Date(),
      deviceInfo: {
        id: this.getDeviceId(),
        name: require('os').hostname(),
        os: require('os').platform()
      }
    }
  }

  private mapOktaResult(result: OktaLoginResult): AuthResult {
    if (!result.success || !result.session) {
      return {
        success: false,
        error: result.error,
        requiresMFA: result.requiresMFA,
        mfaData: result.stateToken ? {
          stateToken: result.stateToken,
          factorId: result.factorId,
          factorType: result.factorType
        } : undefined
      }
    }

    const session = this.mapOktaSession(result.session)
    return {
      success: true,
      session,
      user: session.user
    }
  }

  private mapOktaSession(oktaSession: OktaSession): AuthSession {
    const user: UnifiedUser = {
      id: oktaSession.user.id,
      username: oktaSession.user.login,
      email: oktaSession.user.email,
      displayName: oktaSession.user.displayName,
      firstName: oktaSession.user.firstName,
      lastName: oktaSession.user.lastName,
      roles: [...oktaSession.user.roles, ...oktaSession.user.groups],
      groups: oktaSession.user.groups,
      permissions: this.getRolePermissions([...oktaSession.user.roles, ...oktaSession.user.groups]),
      provider: 'okta',
      lastLogin: oktaSession.user.lastLogin,
      isActive: oktaSession.user.status === 'ACTIVE',
      profileData: oktaSession.user
    }

    return {
      sessionId: oktaSession.sessionId,
      user,
      provider: 'okta',
      accessToken: oktaSession.accessToken,
      refreshToken: oktaSession.refreshToken || '',
      expiresAt: oktaSession.expiresAt,
      createdAt: new Date(),
      lastActivity: new Date(),
      deviceInfo: {
        id: this.getDeviceId(),
        name: require('os').hostname(),
        os: require('os').platform()
      }
    }
  }

  private async mapCloudResult(cloudSession: CloudSession): Promise<AuthResult> {
    const session = await this.mapCloudSession(cloudSession)
    return {
      success: true,
      session,
      user: session.user
    }
  }

  private async mapCloudSession(cloudSession: CloudSession): Promise<AuthSession> {
    let userProfile = null
    if (this.cloudService) {
      userProfile = await this.cloudService.fetchUserProfile()
    }

    const user: UnifiedUser = {
      id: cloudSession.userId,
      username: userProfile?.email || cloudSession.userId,
      email: userProfile?.email || '',
      displayName: userProfile?.name || cloudSession.userId,
      roles: userProfile?.roles || [],
      groups: userProfile?.groups || [],
      permissions: this.getRolePermissions(userProfile?.roles || []),
      provider: 'cloud',
      lastLogin: userProfile?.lastLogin,
      isActive: userProfile?.isActive || true,
      profileData: userProfile
    }

    return {
      sessionId: cloudSession.sessionId,
      user,
      provider: 'cloud',
      accessToken: cloudSession.accessToken,
      refreshToken: cloudSession.refreshToken,
      expiresAt: cloudSession.expiresAt,
      createdAt: cloudSession.createdAt,
      lastActivity: cloudSession.lastActivity,
      deviceInfo: cloudSession.deviceInfo
    }
  }

  private handleProviderAuth(provider: AuthProvider, providerSession: any): void {
    // This method handles authentication events from individual providers
    this.emit('provider-authentication', { provider, session: providerSession })
  }

  /**
   * Public method to initialize authentication (used by Electron main process)
   */
  public async initialize(): Promise<void> {
    // Ensure all services are initialized
    if (this.adService && !this.adService['isConnected']) {
      await this.retryHandler.execute(
        () => this.adService!.connect(),
        'active-directory-init'
      )
    }

    this.emit('initialized')
  }

  /**
   * Login method with retry logic for network errors
   */
  public async login(provider: AuthProvider, credentials: any): Promise<AuthResult> {
    const retryResult = await this.retryHandler.execute(
      () => this.authenticate(provider, credentials),
      `login-${provider}`
    )

    if (!retryResult.success) {
      return {
        success: false,
        error: retryResult.error?.message || 'Login failed after multiple attempts'
      }
    }

    return retryResult.data!
  }

  public updateConfig(newConfig: Partial<AuthConfig>): void {
    this.config = { ...this.config, ...newConfig }
    this.emit('config-updated', this.config)
  }

  public destroy(): void {
    this.clearCurrentSession()
    this.cloudService?.destroy()
    this.adService?.destroy()
    this.auth0Service?.destroy()
    this.oktaService?.destroy()
    this.removeAllListeners()
  }
}

// Helper function to create a default authentication manager
export function createAuthManager(config?: Partial<AuthConfig>): AuthenticationManager {
  return new AuthenticationManager(config)
}