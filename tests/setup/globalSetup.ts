import { GlobalConfig } from '@jest/types'

export default async function globalSetup(globalConfig: GlobalConfig, projectConfig: any): Promise<void> {
  console.log('🔧 Setting up FusionEdge test environment...')
  
  // Set test environment variables
  process.env.NODE_ENV = 'test'
  process.env.FUSIONEDGE_TEST_MODE = 'true'
  process.env.FUSIONEDGE_API_URL = 'http://localhost:3001'
  process.env.FUSIONEDGE_AUTH_URL = 'http://localhost:3002'
  
  // Mock console methods to reduce noise in tests
  global.console = {
    ...console,
    log: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }
  
  console.log('✅ Global test setup complete')
}