// Simple test to verify authentication system works
console.log('🧪 Testing EntGradeSec Authentication System...\n')

// Test 1: Basic imports
try {
  console.log('📦 Testing imports...')
  
  // Test if we can import the authentication manager
  const authModule = require('./dist/auth/authentication-manager.js')
  console.log('✅ Authentication manager import successful')
  
  // Test config import
  const configModule = require('./dist/auth/cloud-config.js')
  console.log('✅ Configuration import successful')
  
  console.log('\n🎉 All imports successful!')
  console.log('\n📋 Next steps:')
  console.log('1. Configure your authentication providers in auth-config.json')
  console.log('2. Run the application with: npm run electron-dev')
  console.log('3. Use the login dialog to test authentication')
  console.log('\n💡 Default local admin credentials:')
  console.log('   Username: admin')
  console.log('   Password: admin123')
  console.log('   (⚠️  Change this password immediately!)')
  
} catch (error) {
  console.error('❌ Import test failed:', error.message)
  console.log('\nTry building the project first with: npm run build')
}