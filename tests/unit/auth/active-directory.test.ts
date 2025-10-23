import { describe, expect, test, it, beforeEach, afterEach, beforeAll, afterAll, vi } from 'vitest'
import { ActiveDirectoryService } from '../../../src/auth/active-directory.js'
import type { ActiveDirectoryConfig } from '../../../src/auth/cloud-config.js'

// Mock ldapjs
const mockClient = {
  bind: vi.fn(),
  search: vi.fn(),
  unbind: vi.fn(),
  on: vi.fn(),
}

vi.mock('ldapjs', () => ({
  createClient: vi.fn(() => mockClient),
}))

describe('ActiveDirectoryService', () => {
  let adService: ActiveDirectoryService
  let mockConfig: ActiveDirectoryConfig

  beforeEach(() => {
    mockConfig = {
      domain: 'test.local',
      url: 'ldap://test.local:389',
      baseDN: 'DC=test,DC=local',
      username: 'CN=service,DC=test,DC=local',
      password: 'service-password',
      attributes: {
        user: ['sAMAccountName', 'displayName', 'mail'],
        group: ['sAMAccountName', 'cn', 'member']
      },
      security: {
        tls: false
      }
    }
    
    adService = new ActiveDirectoryService(mockConfig)
    vi.clearAllMocks()
  })

  afterEach(() => {
    adService.destroy()
  })

  describe('Connection', () => {
    test('should connect successfully', async () => {
      mockClient.bind.mockImplementation((dn, password, callback) => {
        callback(null) // Success
      })

      const result = await adService.connect()
      expect(result).toBe(true)
      expect(mockClient.bind).toHaveBeenCalledWith(
        mockConfig.username,
        mockConfig.password,
        expect.any(Function)
      )
    })

    test('should handle connection failure', async () => {
      mockClient.bind.mockImplementation((dn, password, callback) => {
        callback(new Error('Connection failed'))
      })

      await expect(adService.connect()).rejects.toThrow('Connection failed')
    })

    test('should test connection', async () => {
      mockClient.bind.mockImplementation((dn, password, callback) => {
        callback(null)
      })

      const result = await adService.testConnection()
      expect(result).toBe(true)
    })
  })

  describe('User Authentication', () => {
    test('should authenticate user successfully', async () => {
      // Mock successful connection
      mockClient.bind.mockImplementation((dn, password, callback) => {
        callback(null)
      })

      // Mock user search
      const mockSearchResult = {
        on: vi.fn().mockImplementation((event, handler) => {
          if (event === 'searchEntry') {
            handler({
              pojo: {
                attributes: [
                  { type: 'sAMAccountName', values: ['testuser'] },
                  { type: 'displayName', values: ['Test User'] },
                  { type: 'mail', values: ['test@test.local'] },
                  { type: 'distinguishedName', values: ['CN=testuser,DC=test,DC=local'] },
                  { type: 'userAccountControl', values: ['512'] }, // Normal account
                ]
              }
            })
          } else if (event === 'end') {
            handler()
          }
        })
      }

      mockClient.search.mockImplementation((baseDN, options, callback) => {
        callback(null, mockSearchResult)
      })

      await adService.connect()
      const result = await adService.authenticate('testuser', 'password123')

      expect(result.success).toBe(true)
      expect(result.user?.username).toBe('testuser')
      expect(result.user?.email).toBe('test@test.local')
    })

    test('should fail authentication for non-existent user', async () => {
      mockClient.bind.mockImplementation((dn, password, callback) => {
        callback(null)
      })

      const mockSearchResult = {
        on: vi.fn().mockImplementation((event, handler) => {
          if (event === 'end') {
            handler()
          }
        })
      }

      mockClient.search.mockImplementation((baseDN, options, callback) => {
        callback(null, mockSearchResult)
      })

      await adService.connect()
      const result = await adService.authenticate('nonexistent', 'password')

      expect(result.success).toBe(false)
      expect(result.error).toBe('User not found')
    })

    test('should fail authentication for disabled account', async () => {
      mockClient.bind.mockImplementation((dn, password, callback) => {
        callback(null)
      })

      const mockSearchResult = {
        on: vi.fn().mockImplementation((event, handler) => {
          if (event === 'searchEntry') {
            handler({
              pojo: {
                attributes: [
                  { type: 'sAMAccountName', values: ['testuser'] },
                  { type: 'userAccountControl', values: ['514'] }, // Disabled account
                  { type: 'distinguishedName', values: ['CN=testuser,DC=test,DC=local'] },
                ]
              }
            })
          } else if (event === 'end') {
            handler()
          }
        })
      }

      mockClient.search.mockImplementation((baseDN, options, callback) => {
        callback(null, mockSearchResult)
      })

      await adService.connect()
      const result = await adService.authenticate('testuser', 'password')

      expect(result.success).toBe(false)
      expect(result.error).toBe('Account disabled')
    })
  })

  describe('User Search', () => {
    test('should find user by username', async () => {
      mockClient.bind.mockImplementation((dn, password, callback) => {
        callback(null)
      })

      const mockSearchResult = {
        on: vi.fn().mockImplementation((event, handler) => {
          if (event === 'searchEntry') {
            handler({
              pojo: {
                attributes: [
                  { type: 'sAMAccountName', values: ['testuser'] },
                  { type: 'displayName', values: ['Test User'] },
                  { type: 'mail', values: ['test@test.local'] },
                  { type: 'distinguishedName', values: ['CN=testuser,DC=test,DC=local'] },
                ]
              }
            })
          } else if (event === 'end') {
            handler()
          }
        })
      }

      mockClient.search.mockImplementation((baseDN, options, callback) => {
        callback(null, mockSearchResult)
      })

      const user = await adService.findUser('testuser')

      expect(user).toBeDefined()
      expect(user?.username).toBe('testuser')
      expect(user?.displayName).toBe('Test User')
    })

    test('should return null for non-existent user', async () => {
      const mockSearchResult = {
        on: vi.fn().mockImplementation((event, handler) => {
          if (event === 'end') {
            handler()
          }
        })
      }

      mockClient.search.mockImplementation((baseDN, options, callback) => {
        callback(null, mockSearchResult)
      })

      const user = await adService.findUser('nonexistent')
      expect(user).toBeNull()
    })
  })

  describe('Group Operations', () => {
    test('should get user groups', async () => {
      const mockSearchResult = {
        on: vi.fn().mockImplementation((event, handler) => {
          if (event === 'searchEntry') {
            handler({
              pojo: {
                attributes: [
                  { type: 'sAMAccountName', values: ['TestGroup'] },
                  { type: 'cn', values: ['Test Group'] },
                ]
              }
            })
          } else if (event === 'end') {
            handler()
          }
        })
      }

      mockClient.search.mockImplementation((baseDN, options, callback) => {
        callback(null, mockSearchResult)
      })

      const groups = await adService.getUserGroups('CN=testuser,DC=test,DC=local')

      expect(groups).toHaveLength(1)
      expect(groups[0]).toBe('TestGroup')
    })

    test('should get group details', async () => {
      const mockSearchResult = {
        on: vi.fn().mockImplementation((event, handler) => {
          if (event === 'searchEntry') {
            handler({
              pojo: {
                attributes: [
                  { type: 'sAMAccountName', values: ['TestGroup'] },
                  { type: 'cn', values: ['Test Group'] },
                  { type: 'description', values: ['Test group description'] },
                  { type: 'member', values: ['CN=user1,DC=test,DC=local', 'CN=user2,DC=test,DC=local'] },
                  { type: 'distinguishedName', values: ['CN=TestGroup,DC=test,DC=local'] },
                ]
              }
            })
          } else if (event === 'end') {
            handler()
          }
        })
      }

      mockClient.search.mockImplementation((baseDN, options, callback) => {
        callback(null, mockSearchResult)
      })

      const group = await adService.getGroup('TestGroup')

      expect(group).toBeDefined()
      expect(group?.name).toBe('TestGroup')
      expect(group?.description).toBe('Test group description')
      expect(group?.members).toHaveLength(2)
    })
  })

  describe('Error Handling', () => {
    test('should handle search errors', async () => {
      mockClient.search.mockImplementation((baseDN, options, callback) => {
        callback(new Error('Search failed'))
      })

      await expect(adService.findUser('testuser')).rejects.toThrow('Search failed')
    })

    test('should handle missing client', async () => {
      adService['client'] = null
      
      await expect(adService.findUser('testuser')).rejects.toThrow('Not connected to Active Directory')
    })
  })
})