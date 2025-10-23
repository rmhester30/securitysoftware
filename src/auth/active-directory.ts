import { EventEmitter } from 'events'
import * as ldap from 'ldapjs'
import type { ActiveDirectoryConfig } from './cloud-config'

export interface ADUser {
  id: string
  username: string
  email: string
  displayName: string
  firstName: string
  lastName: string
  department?: string
  title?: string
  manager?: string
  groups: string[]
  lastLogin?: Date
  accountEnabled: boolean
  passwordExpired: boolean
  mustChangePassword: boolean
  distinguishedName: string
}

export interface ADGroup {
  id: string
  name: string
  description?: string
  members: string[]
  distinguishedName: string
  groupType: 'security' | 'distribution'
}

export interface ADAuthResult {
  success: boolean
  user?: ADUser
  error?: string
  requiresPasswordChange?: boolean
  accountLocked?: boolean
}

export class ActiveDirectoryService extends EventEmitter {
  private config: ActiveDirectoryConfig
  private client: ldap.Client | null = null
  private isConnected: boolean = false

  constructor(config: ActiveDirectoryConfig) {
    super()
    this.config = config
  }

  public async connect(): Promise<boolean> {
    try {
      const ldapOptions: ldap.ClientOptions = {
        url: this.config.url,
        timeout: 10000,
        connectTimeout: 10000,
      }

      if (this.config.security.tls) {
        ldapOptions.tlsOptions = {
          rejectUnauthorized: false // In production, use proper certificates
        }
      }

      this.client = ldap.createClient(ldapOptions)

      return new Promise((resolve, reject) => {
        if (!this.client) {
          reject(new Error('Failed to create LDAP client'))
          return
        }

        this.client.bind(this.config.username, this.config.password, (err) => {
          if (err) {
            this.emit('connection-failed', err)
            reject(err)
            return
          }

          this.isConnected = true
          this.emit('connected')
          resolve(true)
        })

        this.client.on('error', (err) => {
          this.isConnected = false
          this.emit('connection-error', err)
        })

        this.client.on('close', () => {
          this.isConnected = false
          this.emit('disconnected')
        })
      })

    } catch (error) {
      this.emit('connection-failed', error)
      throw error
    }
  }

  public async authenticate(username: string, password: string): Promise<ADAuthResult> {
    if (!this.isConnected || !this.client) {
      await this.connect()
    }

    try {
      // First, find the user's DN
      const user = await this.findUser(username)
      if (!user) {
        return {
          success: false,
          error: 'User not found'
        }
      }

      // Check if account is enabled
      if (!user.accountEnabled) {
        return {
          success: false,
          error: 'Account disabled',
          accountLocked: true
        }
      }

      // Attempt to bind with user credentials
      const authResult = await this.bindAsUser(user.distinguishedName, password)
      
      if (authResult.success) {
        // Update last login time
        user.lastLogin = new Date()
        
        this.emit('authentication-success', { user, timestamp: new Date() })
        
        return {
          success: true,
          user,
          requiresPasswordChange: user.mustChangePassword
        }
      } else {
        this.emit('authentication-failed', { username, error: authResult.error })
        return authResult
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Authentication failed'
      this.emit('authentication-error', { username, error: errorMessage })
      
      return {
        success: false,
        error: errorMessage
      }
    }
  }

  public async findUser(username: string): Promise<ADUser | null> {
    if (!this.client) {
      throw new Error('Not connected to Active Directory')
    }

    const searchFilter = `(|(sAMAccountName=${username})(userPrincipalName=${username})(mail=${username}))`
    
    return new Promise((resolve, reject) => {
      if (!this.client) {
        reject(new Error('LDAP client not available'))
        return
      }

      const searchOptions: ldap.SearchOptions = {
        filter: searchFilter,
        scope: 'sub',
        attributes: this.config.attributes.user
      }

      this.client.search(this.config.baseDN, searchOptions, (err, res) => {
        if (err) {
          reject(err)
          return
        }

        let user: ADUser | null = null

        res.on('searchEntry', (entry) => {
          const attributes = (entry as any).pojo?.attributes || entry.attributes
          
          user = {
            id: this.getAttributeValue(attributes, 'objectGUID') || this.getAttributeValue(attributes, 'sAMAccountName'),
            username: this.getAttributeValue(attributes, 'sAMAccountName'),
            email: this.getAttributeValue(attributes, 'mail') || this.getAttributeValue(attributes, 'userPrincipalName'),
            displayName: this.getAttributeValue(attributes, 'displayName'),
            firstName: this.getAttributeValue(attributes, 'givenName'),
            lastName: this.getAttributeValue(attributes, 'sn'),
            department: this.getAttributeValue(attributes, 'department'),
            title: this.getAttributeValue(attributes, 'title'),
            manager: this.getAttributeValue(attributes, 'manager'),
            groups: [], // Will be populated separately
            distinguishedName: this.getAttributeValue(attributes, 'distinguishedName'),
            accountEnabled: !this.isAccountDisabled(attributes),
            passwordExpired: this.isPasswordExpired(attributes),
            mustChangePassword: this.mustChangePassword(attributes)
          }
        })

        res.on('error', (err) => {
          reject(err)
        })

        res.on('end', async () => {
          if (user) {
            // Get user's groups
            user.groups = await this.getUserGroups(user.distinguishedName)
          }
          resolve(user)
        })
      })
    })
  }

  public async getUserGroups(userDN: string): Promise<string[]> {
    if (!this.client) {
      return []
    }

    const searchFilter = `(member=${userDN})`
    
    return new Promise((resolve, reject) => {
      if (!this.client) {
        reject(new Error('LDAP client not available'))
        return
      }

      const searchOptions: ldap.SearchOptions = {
        filter: searchFilter,
        scope: 'sub',
        attributes: ['cn', 'sAMAccountName']
      }

      const groups: string[] = []

      this.client.search(this.config.baseDN, searchOptions, (err, res) => {
        if (err) {
          reject(err)
          return
        }

        res.on('searchEntry', (entry) => {
          const attributes = (entry as any).pojo?.attributes || entry.attributes
          const groupName = this.getAttributeValue(attributes, 'sAMAccountName') || 
                           this.getAttributeValue(attributes, 'cn')
          if (groupName) {
            groups.push(groupName)
          }
        })

        res.on('error', (err) => {
          reject(err)
        })

        res.on('end', () => {
          resolve(groups)
        })
      })
    })
  }

  public async getGroup(groupName: string): Promise<ADGroup | null> {
    if (!this.client) {
      throw new Error('Not connected to Active Directory')
    }

    const searchFilter = `(|(sAMAccountName=${groupName})(cn=${groupName}))`
    
    return new Promise((resolve, reject) => {
      if (!this.client) {
        reject(new Error('LDAP client not available'))
        return
      }

      const searchOptions: ldap.SearchOptions = {
        filter: searchFilter,
        scope: 'sub',
        attributes: this.config.attributes.group
      }

      let group: ADGroup | null = null

      this.client.search(this.config.baseDN, searchOptions, (err, res) => {
        if (err) {
          reject(err)
          return
        }

        res.on('searchEntry', (entry) => {
          const attributes = (entry as any).pojo?.attributes || entry.attributes
          
          group = {
            id: this.getAttributeValue(attributes, 'objectGUID') || this.getAttributeValue(attributes, 'sAMAccountName'),
            name: this.getAttributeValue(attributes, 'sAMAccountName') || this.getAttributeValue(attributes, 'cn'),
            description: this.getAttributeValue(attributes, 'description'),
            members: this.getAttributeValues(attributes, 'member') || [],
            distinguishedName: this.getAttributeValue(attributes, 'distinguishedName'),
            groupType: this.getGroupType(attributes)
          }
        })

        res.on('error', (err) => {
          reject(err)
        })

        res.on('end', () => {
          resolve(group)
        })
      })
    })
  }

  public async changePassword(username: string, oldPassword: string, newPassword: string): Promise<boolean> {
    try {
      // First, find the user to get their DN
      const user = await this.findUser(username)
      if (!user) {
        throw new Error('User not found')
      }

      // Create a new client with the user's credentials (they need to authenticate with old password)
      const userClient = ldap.createClient({
        url: this.config.url,
        timeout: 10000,
        connectTimeout: 10000,
      })

      // Bind as the user with their old password
      await new Promise<void>((resolve, reject) => {
        userClient.bind(user.distinguishedName, oldPassword, (err) => {
          if (err) {
            reject(new Error('Invalid old password'))
          } else {
            resolve()
          }
        })
      })

      // Perform password change using LDAP modify operation
      // This requires the connection to use SSL/TLS (ldaps://)
      const passwordChangeOp = new ldap.Change({
        operation: 'replace',
        modification: new ldap.Attribute({
          type: 'unicodePwd',
          vals: [this.encodePassword(newPassword)]
        })
      })

      await new Promise<void>((resolve, reject) => {
        userClient.modify(user.distinguishedName, passwordChangeOp, (err) => {
          if (err) {
            reject(new Error(`Password change failed: ${err.message}`))
          } else {
            resolve()
          }
        })
      })

      // Clean up the user client
      userClient.unbind()

      this.emit('password-changed', { username })
      return true

    } catch (error: any) {
      this.emit('password-change-failed', error)

      // Check if it's an SSL/TLS error
      if (error.message?.includes('TLS') || error.message?.includes('SSL')) {
        throw new Error('Password change requires secure LDAPS connection. Ensure server URL uses ldaps:// protocol.')
      }

      throw error
    }
  }

  private encodePassword(password: string): string {
    // Active Directory requires passwords to be in UTF-16LE encoding with quotes
    // Format: "password" encoded as UTF-16LE
    const quoted = `"${password}"`
    const buffer = Buffer.from(quoted, 'utf16le')
    return buffer.toString('binary')
  }

  public async testConnection(): Promise<boolean> {
    try {
      if (!this.isConnected) {
        await this.connect()
      }
      
      // Test with a simple search
      await this.findUser('nonexistent-test-user')
      return true // If we get here, connection is working
      
    } catch (error) {
      return false
    }
  }

  private async bindAsUser(userDN: string, password: string): Promise<ADAuthResult> {
    if (!this.client) {
      return { success: false, error: 'No LDAP client available' }
    }

    return new Promise((resolve) => {
      // Create a separate client for user authentication
      const userClient = ldap.createClient({
        url: this.config.url,
        timeout: 5000,
        connectTimeout: 5000,
      })

      userClient.bind(userDN, password, (err) => {
        userClient.unbind()
        
        if (err) {
          if (err.name === 'InvalidCredentialsError') {
            resolve({ success: false, error: 'Invalid credentials' })
          } else if (err.name === 'InappropriateAuthenticationError') {
            resolve({ success: false, error: 'Account locked or disabled' })
          } else {
            resolve({ success: false, error: err.message })
          }
        } else {
          resolve({ success: true })
        }
      })
    })
  }

  private getAttributeValue(attributes: any[], name: string): string {
    const attr = attributes.find(a => a.type.toLowerCase() === name.toLowerCase())
    return attr && attr.values && attr.values.length > 0 ? attr.values[0] : ''
  }

  private getAttributeValues(attributes: any[], name: string): string[] {
    const attr = attributes.find(a => a.type.toLowerCase() === name.toLowerCase())
    return attr && attr.values ? attr.values : []
  }

  private isAccountDisabled(attributes: any[]): boolean {
    const userAccountControl = this.getAttributeValue(attributes, 'userAccountControl')
    if (userAccountControl) {
      const uac = parseInt(userAccountControl, 10)
      return (uac & 0x02) !== 0 // UF_ACCOUNTDISABLE
    }
    return false
  }

  private isPasswordExpired(attributes: any[]): boolean {
    const pwdLastSet = this.getAttributeValue(attributes, 'pwdLastSet')
    if (pwdLastSet === '0') {
      return true
    }
    // Additional logic for password expiration policy would go here
    return false
  }

  private mustChangePassword(attributes: any[]): boolean {
    const pwdLastSet = this.getAttributeValue(attributes, 'pwdLastSet')
    return pwdLastSet === '0'
  }

  private getGroupType(attributes: any[]): 'security' | 'distribution' {
    const groupType = this.getAttributeValue(attributes, 'groupType')
    if (groupType) {
      const gt = parseInt(groupType, 10)
      return (gt & 0x80000000) !== 0 ? 'security' : 'distribution'
    }
    return 'security'
  }

  public disconnect(): void {
    if (this.client) {
      this.client.unbind()
      this.client = null
    }
    this.isConnected = false
    this.emit('disconnected')
  }

  public destroy(): void {
    this.disconnect()
    this.removeAllListeners()
  }
}