import { AuthenticationManager } from './index'
import type { AuthConfig } from './index'
import fs from 'fs'
import path from 'path'

/**
 * Loads authentication configuration from file
 */
export function loadAuthConfig(configPath?: string): AuthConfig {
  const defaultConfigPath = path.join(process.cwd(), 'auth-config.json')
  const configFile = configPath || defaultConfigPath

  try {
    if (fs.existsSync(configFile)) {
      const configData = fs.readFileSync(configFile, 'utf8')
      const config = JSON.parse(configData) as AuthConfig
      
      console.log('✅ Authentication configuration loaded from:', configFile)
      return config
    } else {
      console.warn('⚠️  Authentication config file not found, using defaults')
      console.log('📝 Create auth-config.json from auth-config.example.json to configure providers')
      
      // Return minimal config for local authentication only
      return {
        providers: {},
        cloud: {
          provider: 'hybrid',
          endpoints: {
            api: 'https://api.fusionedge.com',
            auth: 'https://auth.fusionedge.com'
          },
          credentials: {
            clientId: ''
          },
          features: {
            sso: false,
            mfa: false,
            conditionalAccess: false,
            deviceCompliance: false
          }
        },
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
    }
  } catch (error) {
    console.error('❌ Failed to load authentication config:', error)
    throw new Error(`Authentication configuration error: ${error}`)
  }
}

/**
 * Creates and initializes the authentication manager
 */
export function createAuthenticationManager(configPath?: string): AuthenticationManager {
  const config = loadAuthConfig(configPath)
  const authManager = new AuthenticationManager(config)

  // Set up event listeners for debugging
  authManager.on('authentication-started', (data) => {
    console.log(`🔐 Authentication started for ${data.username} using ${data.provider}`)
  })

  authManager.on('authentication-success', (result) => {
    console.log(`✅ Authentication successful for ${result.user?.displayName} (${result.user?.provider})`)
  })

  authManager.on('authentication-failed', (result) => {
    console.log(`❌ Authentication failed: ${result.error}`)
  })

  authManager.on('session-created', (session) => {
    console.log(`📝 Session created for ${session.user.displayName} (expires: ${session.expiresAt})`)
  })

  authManager.on('session-expired', () => {
    console.log('⏰ Session expired')
  })

  authManager.on('logout-complete', () => {
    console.log('👋 Logout complete')
  })

  return authManager
}

/**
 * Sets up a default local admin user for initial setup
 */
export async function setupDefaultAdmin(authManager: AuthenticationManager): Promise<void> {
  try {
    // Check if admin user already exists
    const hasAdmin = await authManager.createLocalUser('admin', 'admin123', ['admin'])
    
    if (hasAdmin) {
      console.log('👤 Default admin user created (username: admin, password: admin123)')
      console.log('⚠️  SECURITY: Change the default password immediately!')
    } else {
      console.log('👤 Admin user already exists')
    }
  } catch (error) {
    console.log('👤 Admin user already exists or creation failed')
  }
}

/**
 * Validates the authentication configuration
 */
export function validateAuthConfig(config: AuthConfig): string[] {
  const warnings: string[] = []

  // Check for provider configurations
  if (!config.providers.activeDirectory && 
      !config.providers.auth0 && 
      !config.providers.okta) {
    warnings.push('No external authentication providers configured - only local authentication available')
  }

  // Check Active Directory config
  if (config.providers.activeDirectory) {
    const ad = config.providers.activeDirectory
    if (!ad.domain || !ad.url || !ad.baseDN) {
      warnings.push('Active Directory configuration incomplete')
    }
  }

  // Check Auth0 config
  if (config.providers.auth0) {
    const auth0 = config.providers.auth0
    if (!auth0.domain || !auth0.clientId || !auth0.clientSecret) {
      warnings.push('Auth0 configuration incomplete')
    }
  }

  // Check Okta config
  if (config.providers.okta) {
    const okta = config.providers.okta
    if (!okta.domain || !okta.clientId || !okta.clientSecret) {
      warnings.push('Okta configuration incomplete')
    }
  }

  // Check cloud config
  if (!config.cloud.credentials.clientId) {
    warnings.push('Cloud service not configured - some features may be limited')
  }

  return warnings
}

/**
 * Prints configuration status
 */
export function printAuthStatus(config: AuthConfig): void {
  console.log('\n🔐 FusionEdge Authentication Status')
  console.log('=====================================')
  
  console.log('\n📋 Available Providers:')
  console.log(`   Local Authentication: ✅ Always available`)
  console.log(`   Active Directory: ${config.providers.activeDirectory ? '✅ Configured' : '❌ Not configured'}`)
  console.log(`   Auth0: ${config.providers.auth0 ? '✅ Configured' : '❌ Not configured'}`)
  console.log(`   Okta: ${config.providers.okta ? '✅ Configured' : '❌ Not configured'}`)
  console.log(`   Cloud Service: ${config.cloud.credentials.clientId ? '✅ Configured' : '❌ Not configured'}`)

  console.log('\n⚙️  Session Settings:')
  console.log(`   Timeout: ${Math.round(config.session.timeout / (60 * 1000))} minutes`)
  console.log(`   Max Concurrent: ${config.session.maxConcurrentSessions}`)
  console.log(`   MFA Required: ${config.security.requireMFA ? 'Yes' : 'No'}`)

  const warnings = validateAuthConfig(config)
  if (warnings.length > 0) {
    console.log('\n⚠️  Configuration Warnings:')
    warnings.forEach(warning => console.log(`   • ${warning}`))
  }

  console.log('\n')
}