import { AuthenticationManager } from './auth'
import type { UnifiedUser } from './auth'
import { createAuthenticationManager, setupDefaultAdmin, printAuthStatus } from './auth/auth-setup'

// Global authentication state
let authManager: AuthenticationManager | null = null
let currentUser: UnifiedUser | null = null
let isAuthenticated = false

/**
 * Initialize the authentication system
 */
export async function initializeAuthentication(): Promise<void> {
  try {
    console.log('🔐 Initializing FusionEdge Authentication System...')
    
    // Create authentication manager
    authManager = createAuthenticationManager()
    
    // Print current configuration status
    printAuthStatus(authManager['config'])
    
    // Set up default admin user
    await setupDefaultAdmin(authManager)
    
    // Set up event listeners
    setupAuthEventListeners()
    
    console.log('✅ Authentication system initialized successfully')
    
  } catch (error) {
    console.error('❌ Failed to initialize authentication system:', error)
    throw error
  }
}

/**
 * Set up authentication event listeners
 */
function setupAuthEventListeners(): void {
  if (!authManager) return

  authManager.on('authentication-success', (result) => {
    currentUser = result.user || null
    isAuthenticated = true
    updateUIForAuthenticatedUser()
  })

  authManager.on('logout-complete', () => {
    currentUser = null
    isAuthenticated = false
    updateUIForLogout()
  })

  authManager.on('session-expired', () => {
    currentUser = null
    isAuthenticated = false
    showSessionExpiredDialog()
  })
}

/**
 * Show login dialog/form
 */
export function showLoginDialog(): void {
  const loginHtml = `
    <div id="login-overlay" class="login-overlay">
      <div class="login-dialog">
        <div class="login-header">
          <h2>🔐 FusionEdge Authentication</h2>
          <p>Please sign in to continue</p>
        </div>
        
        <div class="login-form">
          <div class="provider-tabs">
            <button class="tab-btn active" data-provider="local">Local</button>
            ${authManager?.['config'].providers.activeDirectory ? '<button class="tab-btn" data-provider="activedirectory">Active Directory</button>' : ''}
            ${authManager?.['config'].providers.auth0 ? '<button class="tab-btn" data-provider="auth0">Auth0</button>' : ''}
            ${authManager?.['config'].providers.okta ? '<button class="tab-btn" data-provider="okta">Okta</button>' : ''}
          </div>

          <div class="login-content">
            <div class="form-group">
              <label for="username">Username/Email:</label>
              <input type="text" id="username" placeholder="Enter your username" autofocus>
            </div>
            
            <div class="form-group">
              <label for="password">Password:</label>
              <input type="password" id="password" placeholder="Enter your password">
            </div>
            
            <div class="form-actions">
              <button id="login-btn" class="primary-btn">Sign In</button>
              <button id="cancel-btn" class="secondary-btn">Cancel</button>
            </div>
          </div>

          <div id="login-error" class="error-message" style="display: none;"></div>
          <div id="mfa-section" class="mfa-section" style="display: none;">
            <div class="form-group">
              <label for="mfa-code">MFA Code:</label>
              <input type="text" id="mfa-code" placeholder="Enter MFA code">
            </div>
            <button id="verify-mfa-btn" class="primary-btn">Verify</button>
          </div>
        </div>
      </div>
    </div>
  `

  // Add login dialog to DOM
  document.body.insertAdjacentHTML('beforeend', loginHtml)
  
  // Set up event listeners
  setupLoginEventListeners()
}

/**
 * Set up login dialog event listeners
 */
function setupLoginEventListeners(): void {
  const overlay = document.getElementById('login-overlay')
  const loginBtn = document.getElementById('login-btn')
  const cancelBtn = document.getElementById('cancel-btn')
  const verifyMfaBtn = document.getElementById('verify-mfa-btn')
  const tabBtns = document.querySelectorAll('.tab-btn')
  
  let selectedProvider = 'local'
  let mfaData: any = null

  // Provider tab switching
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'))
      btn.classList.add('active')
      selectedProvider = btn.getAttribute('data-provider') || 'local'
    })
  })

  // Login button
  loginBtn?.addEventListener('click', async () => {
    const username = (document.getElementById('username') as HTMLInputElement)?.value
    const password = (document.getElementById('password') as HTMLInputElement)?.value
    
    if (!username || !password) {
      showLoginError('Please enter both username and password')
      return
    }

    setLoginLoading(true)
    
    try {
      const result = await authManager?.authenticate(selectedProvider as any, { username, password })
      
      if (result?.success) {
        hideLoginDialog()
      } else if (result?.requiresMFA) {
        showMFASection(result.mfaData)
        mfaData = result.mfaData
      } else {
        showLoginError(result?.error || 'Authentication failed')
      }
    } catch (error) {
      showLoginError(error instanceof Error ? error.message : 'Login failed')
    } finally {
      setLoginLoading(false)
    }
  })

  // MFA verification
  verifyMfaBtn?.addEventListener('click', async () => {
    const mfaCode = (document.getElementById('mfa-code') as HTMLInputElement)?.value
    
    if (!mfaCode) {
      showLoginError('Please enter MFA code')
      return
    }

    try {
      const result = await authManager?.verifyMFA(selectedProvider as any, {
        ...(mfaData || {}),
        otp: mfaCode,
        passCode: mfaCode
      })
      
      if (result?.success) {
        hideLoginDialog()
      } else {
        showLoginError(result?.error || 'MFA verification failed')
      }
    } catch (error) {
      showLoginError(error instanceof Error ? error.message : 'MFA verification failed')
    }
  })

  // Cancel button
  cancelBtn?.addEventListener('click', () => {
    hideLoginDialog()
  })

  // Enter key support
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && overlay?.style.display !== 'none') {
      const mfaSection = document.getElementById('mfa-section')
      if (mfaSection?.style.display !== 'none') {
        verifyMfaBtn?.click()
      } else {
        loginBtn?.click()
      }
    }
  })
}

/**
 * Show login error message
 */
function showLoginError(message: string): void {
  const errorDiv = document.getElementById('login-error')
  if (errorDiv) {
    errorDiv.textContent = message
    errorDiv.style.display = 'block'
  }
}

/**
 * Show MFA section
 */
function showMFASection(_mfaData: any): void {
  const mfaSection = document.getElementById('mfa-section')
  if (mfaSection) {
    mfaSection.style.display = 'block'
  }
}

/**
 * Set login button loading state
 */
function setLoginLoading(loading: boolean): void {
  const loginBtn = document.getElementById('login-btn') as HTMLButtonElement
  if (loginBtn) {
    loginBtn.disabled = loading
    loginBtn.textContent = loading ? 'Signing In...' : 'Sign In'
  }
}

/**
 * Hide login dialog
 */
function hideLoginDialog(): void {
  const overlay = document.getElementById('login-overlay')
  overlay?.remove()
}

/**
 * Update UI after successful authentication
 */
function updateUIForAuthenticatedUser(): void {
  if (!currentUser) return

  // Update user role in the existing app
  if (currentUser.roles.includes('admin')) {
    (window as any).userRole = 'admin'
  } else {
    (window as any).userRole = 'user'
  }

  // Add user info to the UI
  addUserInfoToSidebar()
  
  // Trigger app re-render if function exists
  if (typeof (window as any).renderApp === 'function') {
    (window as any).renderApp()
  }
}

/**
 * Add user info to sidebar
 */
function addUserInfoToSidebar(): void {
  if (!currentUser) return

  const sidebar = document.querySelector('.sidebar')
  if (!sidebar) return

  // Remove existing user info
  const existingUserInfo = sidebar.querySelector('.user-info')
  existingUserInfo?.remove()

  // Add new user info
  const userInfoHtml = `
    <div class="user-info">
      <div class="user-avatar">
        ${currentUser.displayName.charAt(0).toUpperCase()}
      </div>
      <div class="user-details">
        <div class="user-name">${currentUser.displayName}</div>
        <div class="user-role">${currentUser.roles.join(', ')}</div>
        <div class="user-provider">${currentUser.provider}</div>
      </div>
      <button class="logout-btn" onclick="logout()">🚪</button>
    </div>
  `

  sidebar.insertAdjacentHTML('beforeend', userInfoHtml)
}

/**
 * Update UI after logout
 */
function updateUIForLogout(): void {
  // Reset to guest/default state
  (window as any).userRole = 'user'
  
  // Remove user info
  const userInfo = document.querySelector('.user-info')
  userInfo?.remove()
  
  // Show login dialog
  showLoginDialog()
}

/**
 * Show session expired dialog
 */
function showSessionExpiredDialog(): void {
  alert('Your session has expired. Please log in again.')
  showLoginDialog()
}

/**
 * Public logout function
 */
export async function logout(): Promise<void> {
  if (authManager) {
    await authManager.logout()
  }
}

/**
 * Check if user is authenticated
 */
export function isUserAuthenticated(): boolean {
  return isAuthenticated && authManager?.isAuthenticated() || false
}

/**
 * Get current user
 */
export function getCurrentUser(): UnifiedUser | null {
  return currentUser
}

/**
 * Get authentication manager (for advanced use)
 */
export function getAuthManager(): AuthenticationManager | null {
  return authManager
}

// Make logout function available globally
(window as any).logout = logout

// Auto-initialize on module load
initializeAuthentication().catch(console.error)