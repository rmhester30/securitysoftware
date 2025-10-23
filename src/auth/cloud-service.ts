import { EventEmitter } from 'events'
import fetch from 'node-fetch'
import Store from 'electron-store'
import type { CloudConfig } from './cloud-config'

export interface CloudUser {
  id: string
  email: string
  name: string
  roles: string[]
  groups: string[]
  lastLogin: Date
  isActive: boolean
  tenantId?: string
}

export interface CloudSession {
  sessionId: string
  userId: string
  accessToken: string
  refreshToken?: string
  expiresAt: Date
  createdAt: Date
  lastActivity: Date
  deviceInfo: {
    id: string
    name: string
    os: string
    browser: string
  }
}

export interface CloudTelemetry {
  userId: string
  eventType: 'login' | 'logout' | 'action' | 'error'
  eventData: any
  timestamp: Date
  clientVersion: string
  deviceInfo: any
}

export class CloudService extends EventEmitter {
  private config: CloudConfig
  private store: Store
  private currentSession: CloudSession | null = null
  private syncInterval: NodeJS.Timeout | null = null

  constructor(config: CloudConfig) {
    super()
    this.config = config
    this.store = new Store({
      name: 'entgrade-cloud',
      encryptionKey: 'entgrade-cloud-encryption-key'
    })
    
    this.initializeCloudConnection()
  }

  private async initializeCloudConnection(): Promise<void> {
    try {
      const response = await fetch(`${this.config.endpoints.api}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'EntGradeSec-Desktop/1.0.0'
        }
      })

      if (response.ok) {
        this.emit('cloud-connected')
        this.startPeriodicSync()
      } else {
        this.emit('cloud-connection-failed', { status: response.status })
      }
    } catch (error) {
      this.emit('cloud-connection-failed', { error: error instanceof Error ? error.message : 'Unknown error' })
    }
  }

  public async authenticateWithCloud(credentials: any): Promise<CloudSession> {
    try {
      const response = await fetch(`${this.config.endpoints.auth}/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Client-ID': this.config.credentials.clientId
        },
        body: JSON.stringify({
          ...credentials,
          client_id: this.config.credentials.clientId,
          client_secret: this.config.credentials.clientSecret,
          grant_type: 'password'
        })
      })

      if (!response.ok) {
        throw new Error(`Authentication failed: ${response.statusText}`)
      }

      const tokenData = await response.json() as any
      
      const session: CloudSession = {
        sessionId: this.generateSessionId(),
        userId: tokenData.user_id,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token,
        expiresAt: new Date(Date.now() + tokenData.expires_in * 1000),
        createdAt: new Date(),
        lastActivity: new Date(),
        deviceInfo: {
          id: this.getDeviceId(),
          name: require('os').hostname(),
          os: require('os').platform(),
          browser: 'Electron'
        }
      }

      this.currentSession = session
      this.store.set('currentSession', session)
      
      this.emit('authentication-success', session)
      return session

    } catch (error) {
      this.emit('authentication-failed', error)
      throw error
    }
  }

  public async refreshSession(): Promise<CloudSession | null> {
    if (!this.currentSession?.refreshToken) {
      return null
    }

    try {
      const response = await fetch(`${this.config.endpoints.auth}/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.currentSession.refreshToken}`
        },
        body: JSON.stringify({
          refresh_token: this.currentSession.refreshToken,
          client_id: this.config.credentials.clientId
        })
      })

      if (!response.ok) {
        throw new Error('Token refresh failed')
      }

      const tokenData = await response.json() as any
      
      this.currentSession = {
        ...this.currentSession,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token || this.currentSession.refreshToken,
        expiresAt: new Date(Date.now() + tokenData.expires_in * 1000),
        lastActivity: new Date()
      }

      this.store.set('currentSession', this.currentSession)
      this.emit('session-refreshed', this.currentSession)
      
      return this.currentSession

    } catch (error) {
      this.emit('session-refresh-failed', error)
      await this.logout()
      return null
    }
  }

  public async logout(): Promise<void> {
    if (this.currentSession) {
      try {
        await fetch(`${this.config.endpoints.auth}/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.currentSession.accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            session_id: this.currentSession.sessionId
          })
        })
      } catch (error) {
        // Log error but don't throw - logout should always succeed locally
        console.warn('Cloud logout failed:', error)
      }

      this.currentSession = null
      this.store.delete('currentSession')
      this.emit('logout-complete')
    }
  }

  public async syncSecurityData(data: any): Promise<void> {
    if (!this.currentSession) {
      throw new Error('No active session')
    }

    try {
      const response = await fetch(`${this.config.endpoints.api}/sync/security`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.currentSession.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          tenant_id: this.config.credentials.tenantId,
          device_id: this.getDeviceId(),
          data,
          timestamp: new Date().toISOString()
        })
      })

      if (!response.ok) {
        throw new Error(`Sync failed: ${response.statusText}`)
      }

      this.emit('sync-complete', data)

    } catch (error) {
      this.emit('sync-failed', error)
      throw error
    }
  }

  public async sendTelemetry(telemetry: Omit<CloudTelemetry, 'timestamp' | 'clientVersion' | 'deviceInfo'>): Promise<void> {
    if (!this.config.endpoints.telemetry || !this.currentSession) {
      return
    }

    const fullTelemetry: CloudTelemetry = {
      ...telemetry,
      timestamp: new Date(),
      clientVersion: '1.0.0',
      deviceInfo: this.currentSession.deviceInfo
    }

    try {
      await fetch(`${this.config.endpoints.telemetry}/events`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.currentSession.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(fullTelemetry)
      })
    } catch (error) {
      // Telemetry failures should not affect application functionality
      console.warn('Telemetry send failed:', error)
    }
  }

  public async fetchUserProfile(): Promise<CloudUser | null> {
    if (!this.currentSession) {
      return null
    }

    try {
      const response = await fetch(`${this.config.endpoints.api}/user/profile`, {
        headers: {
          'Authorization': `Bearer ${this.currentSession.accessToken}`
        }
      })

      if (!response.ok) {
        throw new Error('Failed to fetch user profile')
      }

      return await response.json() as CloudUser

    } catch (error) {
      this.emit('profile-fetch-failed', error)
      return null
    }
  }

  public getCurrentSession(): CloudSession | null {
    return this.currentSession
  }

  public isConnected(): boolean {
    return this.currentSession !== null && this.currentSession.expiresAt > new Date()
  }

  private startPeriodicSync(): void {
    this.syncInterval = setInterval(async () => {
      if (this.currentSession) {
        // Check if token needs refresh
        const timeToExpiry = this.currentSession.expiresAt.getTime() - Date.now()
        if (timeToExpiry < 5 * 60 * 1000) { // 5 minutes
          await this.refreshSession()
        }

        // Send heartbeat
        this.emit('heartbeat')
      }
    }, 60000) // Every minute
  }

  private generateSessionId(): string {
    const { v4: uuidv4 } = require('uuid')
    return uuidv4()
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

  public destroy(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
    }
    this.removeAllListeners()
  }
}