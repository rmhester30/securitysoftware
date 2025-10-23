import { GlobalConfig } from '@jest/types'

export default async function globalTeardown(globalConfig: GlobalConfig, projectConfig: any): Promise<void> {
  console.log('🧹 Cleaning up FusionEdge test environment...')
  
  // Clean up any test files or temporary data
  // Reset environment variables
  delete process.env.FUSIONEDGE_TEST_MODE
  
  console.log('✅ Global test teardown complete')
}