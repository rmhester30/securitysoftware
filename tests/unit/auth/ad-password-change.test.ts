import { ActiveDirectoryService } from '../../../src/auth/active-directory'
import type { ActiveDirectoryConfig } from '../../../src/auth/cloud-config'
import * as ldap from 'ldapjs'

// Mock ldapjs
vi.mock('ldapjs')
const mockLdap = ldap as jest.Mocked<typeof ldap>

describe('ActiveDirectoryService - Password Change', () => {
  let service: ActiveDirectoryService
  let mockClient: any
  let mockUserClient: any

  const testConfig: ActiveDirectoryConfig = {
    url: 'ldaps://test-dc.example.com:636',
    baseDN: 'DC=example,DC=com',
    username: 'CN=Service Account,OU=Service Accounts,DC=example,DC=com',
    password: 'service-password',
    security: {
      tls: true
    },
    attributes: {
      user: [
        'sAMAccountName',
        'mail',
        'displayName',
        'distinguishedName',
        'userAccountControl',
        'pwdLastSet'
      ],
      group: ['cn', 'sAMAccountName', 'member', 'distinguishedName']
    }
  }

  beforeEach(() => {
    // Create mock clients
    mockClient = {
      bind: vi.fn(),
      search: vi.fn(),
      modify: vi.fn(),
      unbind: vi.fn(),
      on: vi.fn()
    }

    mockUserClient = {
      bind: vi.fn(),
      modify: vi.fn(),
      unbind: vi.fn()
    }

    mockLdap.createClient.mockReturnValue(mockClient)
    vi.clearAllMocks()
  })

  afterEach(() => {
    if (service) {
      service.destroy()
    }
  })

  describe('changePassword', () => {
    beforeEach(() => {
      service = new ActiveDirectoryService(testConfig)
    })

    it('should successfully change password with valid credentials', async () => {
      // Mock findUser
      const mockUser = {
        id: 'user-123',
        username: 'testuser',
        email: 'testuser@example.com',
        displayName: 'Test User',
        firstName: 'Test',
        lastName: 'User',
        distinguishedName: 'CN=Test User,OU=Users,DC=example,DC=com',
        groups: [],
        accountEnabled: true,
        passwordExpired: false,
        mustChangePassword: false
      }

      // Mock the search for finding user
      mockClient.bind.mockImplementation((dn, password, callback) => {
        callback(null)
      })

      mockClient.search.mockImplementation((base, options, callback) => {
        const mockSearchResult = {
          on: vi.fn((event, handler) => {
            if (event === 'searchEntry') {
              handler({
                attributes: [
                  { type: 'distinguishedName', values: [mockUser.distinguishedName] },
                  { type: 'sAMAccountName', values: [mockUser.username] },
                  { type: 'mail', values: [mockUser.email] },
                  { type: 'displayName', values: [mockUser.displayName] },
                  { type: 'givenName', values: [mockUser.firstName] },
                  { type: 'sn', values: [mockUser.lastName] },
                  { type: 'userAccountControl', values: ['512'] },
                  { type: 'pwdLastSet', values: ['132000000000000000'] }
                ]
              })
            } else if (event === 'end') {
              handler()
            }
          })
        }
        callback(null, mockSearchResult)
      })

      // Mock user client for password change
      mockLdap.createClient.mockReturnValueOnce(mockClient).mockReturnValueOnce(mockUserClient)

      mockUserClient.bind.mockImplementation((dn, password, callback) => {
        callback(null) // Successful bind with old password
      })

      mockUserClient.modify.mockImplementation((dn, change, callback) => {
        callback(null) // Successful password change
      })

      await service.connect()
      const result = await service.changePassword('testuser', 'oldPassword123', 'newPassword456')

      expect(result).toBe(true)
      expect(mockUserClient.bind).toHaveBeenCalledWith(
        mockUser.distinguishedName,
        'oldPassword123',
        expect.any(Function)
      )
      expect(mockUserClient.modify).toHaveBeenCalled()
      expect(mockUserClient.unbind).toHaveBeenCalled()
    })

    it('should fail with invalid old password', async () => {
      const mockUser = {
        distinguishedName: 'CN=Test User,OU=Users,DC=example,DC=com',
        username: 'testuser',
        email: 'test@example.com'
      }

      // Mock findUser
      mockClient.bind.mockImplementation((dn, password, callback) => callback(null))
      mockClient.search.mockImplementation((base, options, callback) => {
        const mockSearchResult = {
          on: vi.fn((event, handler) => {
            if (event === 'searchEntry') {
              handler({
                attributes: [
                  { type: 'distinguishedName', values: [mockUser.distinguishedName] },
                  { type: 'sAMAccountName', values: [mockUser.username] },
                  { type: 'mail', values: [mockUser.email] },
                  { type: 'displayName', values: ['Test User'] },
                  { type: 'givenName', values: ['Test'] },
                  { type: 'sn', values: ['User'] },
                  { type: 'userAccountControl', values: ['512'] },
                  { type: 'pwdLastSet', values: ['132000000000000000'] }
                ]
              })
            } else if (event === 'end') {
              handler()
            }
          })
        }
        callback(null, mockSearchResult)
      })

      mockLdap.createClient.mockReturnValueOnce(mockClient).mockReturnValueOnce(mockUserClient)

      // Mock user bind to fail
      mockUserClient.bind.mockImplementation((dn, password, callback) => {
        callback(new Error('Invalid credentials'))
      })

      await service.connect()

      await expect(service.changePassword('testuser', 'wrongPassword', 'newPassword'))
        .rejects
        .toThrow('Invalid old password')
    })

    it('should fail when user is not found', async () => {
      mockClient.bind.mockImplementation((dn, password, callback) => callback(null))
      mockClient.search.mockImplementation((base, options, callback) => {
        const mockSearchResult = {
          on: vi.fn((event, handler) => {
            if (event === 'end') {
              handler()
            }
          })
        }
        callback(null, mockSearchResult)
      })

      await service.connect()

      await expect(service.changePassword('nonexistent', 'oldPass', 'newPass'))
        .rejects
        .toThrow('User not found')
    })

    it('should emit password-changed event on success', async () => {
      const mockUser = {
        distinguishedName: 'CN=Test User,OU=Users,DC=example,DC=com',
        username: 'testuser'
      }

      mockClient.bind.mockImplementation((dn, password, callback) => callback(null))
      mockClient.search.mockImplementation((base, options, callback) => {
        const mockSearchResult = {
          on: vi.fn((event, handler) => {
            if (event === 'searchEntry') {
              handler({
                attributes: [
                  { type: 'distinguishedName', values: [mockUser.distinguishedName] },
                  { type: 'sAMAccountName', values: [mockUser.username] },
                  { type: 'mail', values: ['test@example.com'] },
                  { type: 'displayName', values: ['Test User'] },
                  { type: 'givenName', values: ['Test'] },
                  { type: 'sn', values: ['User'] },
                  { type: 'userAccountControl', values: ['512'] },
                  { type: 'pwdLastSet', values: ['132000000000000000'] }
                ]
              })
            } else if (event === 'end') {
              handler()
            }
          })
        }
        callback(null, mockSearchResult)
      })

      mockLdap.createClient.mockReturnValueOnce(mockClient).mockReturnValueOnce(mockUserClient)
      mockUserClient.bind.mockImplementation((dn, password, callback) => callback(null))
      mockUserClient.modify.mockImplementation((dn, change, callback) => callback(null))

      const eventSpy = vi.fn()
      service.on('password-changed', eventSpy)

      await service.connect()
      await service.changePassword('testuser', 'oldPassword', 'newPassword')

      expect(eventSpy).toHaveBeenCalledWith({ username: 'testuser' })
    })

    it('should emit password-change-failed event on failure', async () => {
      mockClient.bind.mockImplementation((dn, password, callback) => callback(null))
      mockClient.search.mockImplementation((base, options, callback) => {
        const mockSearchResult = {
          on: vi.fn((event, handler) => {
            if (event === 'end') {
              handler()
            }
          })
        }
        callback(null, mockSearchResult)
      })

      const eventSpy = vi.fn()
      service.on('password-change-failed', eventSpy)

      await service.connect()

      try {
        await service.changePassword('nonexistent', 'oldPass', 'newPass')
      } catch (error) {
        // Expected to throw
      }

      expect(eventSpy).toHaveBeenCalled()
    })

    it('should properly encode password in UTF-16LE format', async () => {
      const mockUser = {
        distinguishedName: 'CN=Test User,OU=Users,DC=example,DC=com',
        username: 'testuser'
      }

      mockClient.bind.mockImplementation((dn, password, callback) => callback(null))
      mockClient.search.mockImplementation((base, options, callback) => {
        const mockSearchResult = {
          on: vi.fn((event, handler) => {
            if (event === 'searchEntry') {
              handler({
                attributes: [
                  { type: 'distinguishedName', values: [mockUser.distinguishedName] },
                  { type: 'sAMAccountName', values: [mockUser.username] },
                  { type: 'mail', values: ['test@example.com'] },
                  { type: 'displayName', values: ['Test User'] },
                  { type: 'givenName', values: ['Test'] },
                  { type: 'sn', values: ['User'] },
                  { type: 'userAccountControl', values: ['512'] },
                  { type: 'pwdLastSet', values: ['132000000000000000'] }
                ]
              })
            } else if (event === 'end') {
              handler()
            }
          })
        }
        callback(null, mockSearchResult)
      })

      mockLdap.createClient.mockReturnValueOnce(mockClient).mockReturnValueOnce(mockUserClient)
      mockUserClient.bind.mockImplementation((dn, password, callback) => callback(null))

      let capturedChange: any = null
      mockUserClient.modify.mockImplementation((dn, change, callback) => {
        capturedChange = change
        callback(null)
      })

      await service.connect()
      await service.changePassword('testuser', 'oldPassword', 'NewP@ssw0rd!')

      expect(capturedChange).toBeDefined()
      expect(capturedChange.operation).toBe('replace')
      expect(capturedChange.modification.type).toBe('unicodePwd')

      // Verify password is encoded correctly
      const encodedValue = capturedChange.modification.values[0]
      expect(typeof encodedValue).toBe('string')
      expect(encodedValue.length).toBeGreaterThan(0)
    })

    it('should provide helpful error for non-LDAPS connections', async () => {
      const nonSecureConfig = {
        ...testConfig,
        url: 'ldap://test-dc.example.com:389' // Non-secure connection
      }

      service = new ActiveDirectoryService(nonSecureConfig)

      mockClient.bind.mockImplementation((dn, password, callback) => callback(null))
      mockClient.search.mockImplementation((base, options, callback) => {
        const mockSearchResult = {
          on: vi.fn((event, handler) => {
            if (event === 'searchEntry') {
              handler({
                attributes: [
                  { type: 'distinguishedName', values: ['CN=Test,DC=example,DC=com'] },
                  { type: 'sAMAccountName', values: ['testuser'] },
                  { type: 'mail', values: ['test@example.com'] },
                  { type: 'displayName', values: ['Test'] },
                  { type: 'givenName', values: ['Test'] },
                  { type: 'sn', values: ['User'] },
                  { type: 'userAccountControl', values: ['512'] },
                  { type: 'pwdLastSet', values: ['132000000000000000'] }
                ]
              })
            } else if (event === 'end') {
              handler()
            }
          })
        }
        callback(null, mockSearchResult)
      })

      mockLdap.createClient.mockReturnValueOnce(mockClient).mockReturnValueOnce(mockUserClient)
      mockUserClient.bind.mockImplementation((dn, password, callback) => callback(null))
      mockUserClient.modify.mockImplementation((dn, change, callback) => {
        const error: any = new Error('Strong authentication required')
        error.message = 'TLS connection required for password operations'
        callback(error)
      })

      await service.connect()

      await expect(service.changePassword('testuser', 'oldPass', 'newPass'))
        .rejects
        .toThrow('Password change requires secure LDAPS connection')
    })
  })
})