// Export all authentication related modules
export { AuthenticationManager, createAuthManager } from './authentication-manager'
export type { 
  AuthProvider, 
  UnifiedUser, 
  AuthSession, 
  AuthResult, 
  LocalCredentials 
} from './authentication-manager'

export { CloudService } from './cloud-service'
export type { 
  CloudUser, 
  CloudSession, 
  CloudTelemetry 
} from './cloud-service'

export { ActiveDirectoryService } from './active-directory'
export type { 
  ADUser, 
  ADGroup, 
  ADAuthResult 
} from './active-directory'

export { Auth0Service } from './auth0-service-simple'
export type { 
  Auth0User, 
  Auth0Session, 
  Auth0LoginResult 
} from './auth0-service-simple'

export { OktaService } from './okta-service-simple'
export type { 
  OktaUser, 
  OktaSession, 
  OktaLoginResult 
} from './okta-service-simple'

export type { 
  CloudConfig, 
  ActiveDirectoryConfig, 
  Auth0Config, 
  OktaConfig, 
  AuthConfig 
} from './cloud-config'
export { defaultCloudConfig, defaultAuthConfig } from './cloud-config'