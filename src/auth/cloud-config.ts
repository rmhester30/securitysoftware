export interface CloudConfig {
  provider: 'aws' | 'azure' | 'gcp' | 'hybrid'
  region?: string
  endpoints: {
    api: string
    auth: string
    telemetry?: string
  }
  credentials: {
    clientId: string
    clientSecret?: string
    tenantId?: string
  }
  features: {
    sso: boolean
    mfa: boolean
    conditionalAccess: boolean
    deviceCompliance: boolean
  }
}

export interface ActiveDirectoryConfig {
  domain: string
  url: string
  baseDN: string
  username: string
  password: string
  attributes: {
    user: string[]
    group: string[]
  }
  security: {
    tls: boolean
    certificate?: string
  }
}

export interface Auth0Config {
  domain: string
  clientId: string
  clientSecret: string
  audience?: string
  scope: string
  redirectUri: string
  logoutUri: string
}

export interface OktaConfig {
  domain: string
  clientId: string
  clientSecret: string
  redirectUri: string
  logoutRedirectUri: string
  scopes: string[]
  pkce: boolean
}

export interface AuthConfig {
  providers: {
    activeDirectory?: ActiveDirectoryConfig
    auth0?: Auth0Config
    okta?: OktaConfig
  }
  cloud: CloudConfig
  session: {
    timeout: number
    refreshThreshold: number
    maxConcurrentSessions: number
  }
  security: {
    enforcePasswordPolicy: boolean
    requireMFA: boolean
    allowGuestAccess: boolean
    auditLogging: boolean
  }
}

export const defaultCloudConfig: CloudConfig = {
  provider: 'hybrid',
  endpoints: {
    api: process.env.FUSIONEDGE_API_URL || 'https://api.fusionedge.com',
    auth: process.env.FUSIONEDGE_AUTH_URL || 'https://auth.fusionedge.com',
    telemetry: process.env.FUSIONEDGE_TELEMETRY_URL || 'https://telemetry.fusionedge.com'
  },
  credentials: {
    clientId: process.env.FUSIONEDGE_CLIENT_ID || '',
    clientSecret: process.env.FUSIONEDGE_CLIENT_SECRET || '',
    tenantId: process.env.FUSIONEDGE_TENANT_ID || ''
  },
  features: {
    sso: true,
    mfa: true,
    conditionalAccess: true,
    deviceCompliance: true
  }
}

export const defaultAuthConfig: AuthConfig = {
  providers: {},
  cloud: defaultCloudConfig,
  session: {
    timeout: 8 * 60 * 60 * 1000, // 8 hours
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