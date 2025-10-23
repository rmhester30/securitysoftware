# Production Setup Guide

This guide walks you through setting up EntGradeSec for production deployment with proper authentication credentials and security configurations.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Authentication Configuration](#authentication-configuration)
  - [Local Authentication](#local-authentication)
  - [Active Directory (LDAP)](#active-directory-ldap)
  - [Auth0](#auth0)
  - [Okta](#okta)
  - [Cloud Service](#cloud-service)
- [Security Hardening](#security-hardening)
- [Environment Variables](#environment-variables)
- [Testing Configuration](#testing-configuration)
- [Deployment Checklist](#deployment-checklist)

---

## Prerequisites

Before starting production setup, ensure you have:

1. **Node.js** 18.x or higher
2. **npm** 9.x or higher
3. Access to your authentication provider (AD, Auth0, Okta, etc.)
4. SSL/TLS certificates (for LDAPS)
5. Admin credentials for your auth provider

---

## Authentication Configuration

### Configuration File Setup

1. **Copy the example configuration:**
   ```bash
   cp auth-config.example.json auth-config.json
   ```

2. **Secure the configuration file:**
   ```bash
   chmod 600 auth-config.json
   ```

3. **Add to .gitignore** (if not already present):
   ```bash
   echo "auth-config.json" >> .gitignore
   ```

---

### Local Authentication

Configure local username/password authentication:

```json
{
  "providers": {
    "local": {
      "enabled": true,
      "users": [
        {
          "username": "admin",
          "passwordHash": "$2b$10$...",
          "email": "admin@company.com",
          "roles": ["admin", "security-analyst"],
          "displayName": "Administrator"
        }
      ],
      "passwordPolicy": {
        "minLength": 12,
        "requireUppercase": true,
        "requireLowercase": true,
        "requireNumbers": true,
        "requireSpecialChars": true,
        "preventReuse": 5
      }
    }
  }
}
```

#### Generating Password Hashes

Use bcrypt to hash passwords:

```javascript
const bcrypt = require('bcrypt');
const hash = await bcrypt.hash('YourStrongPassword!123', 10);
console.log(hash);
```

Or use the provided CLI tool:

```bash
npm run hash-password -- "YourStrongPassword!123"
```

**Security Note:** Never store plaintext passwords. Always use bcrypt hashes with salt rounds ≥ 10.

---

### Active Directory (LDAP)

Configure enterprise Active Directory integration:

```json
{
  "providers": {
    "activeDirectory": {
      "enabled": true,
      "url": "ldaps://dc.company.com:636",
      "baseDN": "DC=company,DC=com",
      "username": "CN=EntGradeSec Service,OU=Service Accounts,DC=company,DC=com",
      "password": "SERVICE_ACCOUNT_PASSWORD",
      "security": {
        "tls": true,
        "allowUnauthorized": false,
        "ca": "/path/to/ca-certificate.pem"
      },
      "attributes": {
        "user": [
          "sAMAccountName",
          "mail",
          "displayName",
          "givenName",
          "sn",
          "distinguishedName",
          "userAccountControl",
          "pwdLastSet",
          "department",
          "title",
          "manager"
        ],
        "group": [
          "cn",
          "sAMAccountName",
          "member",
          "distinguishedName",
          "description"
        ]
      }
    }
  }
}
```

#### Setup Steps

1. **Create a Service Account:**
   - Open Active Directory Users and Computers
   - Create new user: `EntGradeSec Service`
   - Set a strong password
   - Check "Password never expires"
   - Add to appropriate security groups

2. **Grant Required Permissions:**
   ```powershell
   # Grant read permissions on domain
   dsacls "DC=company,DC=com" /G "CN=EntGradeSec Service,OU=Service Accounts,DC=company,DC=com:GR"
   ```

3. **Enable LDAPS (Port 636):**
   - Install AD Certificate Services
   - Configure SSL/TLS certificate on domain controller
   - Test connection: `ldp.exe` tool

4. **Export CA Certificate:**
   ```bash
   # On domain controller
   certutil -ca.cert ca-cert.cer

   # Convert to PEM format
   openssl x509 -inform der -in ca-cert.cer -out ca-cert.pem
   ```

5. **Test Connection:**
   ```bash
   npm run test:ad-connection
   ```

#### Password Change Configuration

For password change functionality:

1. **Must use LDAPS** (`ldaps://` not `ldap://`)
2. **Service account needs elevated permissions:**
   ```powershell
   # Grant password reset rights
   dsacls "OU=Users,DC=company,DC=com" /G "CN=EntGradeSec Service,OU=Service Accounts,DC=company,DC=com:CA;Reset Password"
   ```

---

### Auth0

Configure Auth0 OAuth 2.0 integration:

```json
{
  "providers": {
    "auth0": {
      "enabled": true,
      "domain": "YOUR_TENANT.auth0.com",
      "clientId": "YOUR_CLIENT_ID",
      "clientSecret": "YOUR_CLIENT_SECRET",
      "audience": "https://YOUR_API_IDENTIFIER",
      "scope": "openid profile email offline_access",
      "redirectUri": "https://your-app.com/callback"
    }
  }
}
```

#### Setup Steps

1. **Create Auth0 Application:**
   - Go to [Auth0 Dashboard](https://manage.auth0.com)
   - Applications → Create Application
   - Choose "Regular Web Application"
   - Name: "EntGradeSec"

2. **Configure Application Settings:**
   - **Allowed Callback URLs:** `https://your-app.com/callback`
   - **Allowed Logout URLs:** `https://your-app.com/logout`
   - **Allowed Web Origins:** `https://your-app.com`
   - **Grant Types:** Enable "Password", "Authorization Code", "Refresh Token"

3. **Copy Credentials:**
   - Domain: `YOUR_TENANT.auth0.com`
   - Client ID: (from Settings tab)
   - Client Secret: (from Settings tab)

4. **Enable MFA (Recommended):**
   - Security → Multi-factor Auth
   - Enable "One-time Password" or "Push notifications"
   - Configure policy: "Always" or "Adaptive"

5. **Create API (if needed):**
   - Applications → APIs → Create API
   - Identifier: `https://entgradesec-api` (use as `audience`)

6. **Test Integration:**
   ```bash
   npm run test:auth0
   ```

#### MFA Configuration

For MFA support, ensure:
- MFA is enabled in Auth0 dashboard
- Grant type `http://auth0.com/oauth/grant-type/mfa-otp` is allowed
- Client has appropriate scopes

---

### Okta

Configure Okta OIDC integration:

```json
{
  "providers": {
    "okta": {
      "enabled": true,
      "domain": "YOUR_ORG.okta.com",
      "clientId": "YOUR_CLIENT_ID",
      "clientSecret": "YOUR_CLIENT_SECRET",
      "redirectUri": "https://your-app.com/callback",
      "scopes": ["openid", "profile", "email", "offline_access"]
    }
  }
}
```

#### Setup Steps

1. **Create Okta Application:**
   - Go to [Okta Admin Console](https://YOUR_ORG-admin.okta.com)
   - Applications → Create App Integration
   - Choose "OIDC - OpenID Connect"
   - Choose "Web Application"

2. **Configure Application:**
   - **App integration name:** EntGradeSec
   - **Grant type:** Authorization Code, Refresh Token, Resource Owner Password
   - **Sign-in redirect URIs:** `https://your-app.com/callback`
   - **Sign-out redirect URIs:** `https://your-app.com/logout`

3. **Copy Credentials:**
   - Client ID: (from General tab)
   - Client Secret: (from General tab)
   - Okta domain: `YOUR_ORG.okta.com`

4. **Configure MFA:**
   - Security → Multifactor → Factor Types
   - Enable desired factors (Okta Verify, SMS, Email, etc.)
   - Create MFA policy under Sign On Policies

5. **Assign Users/Groups:**
   - Applications → EntGradeSec → Assignments
   - Assign users or groups that should have access

6. **Test Integration:**
   ```bash
   npm run test:okta
   ```

#### Direct Authentication Flow

The Okta service supports direct authentication (username/password) with MFA:

1. Call `directLogin(username, password)`
2. If MFA required, response contains `stateToken` and `factorId`
3. Call `verifyMFA(stateToken, factorId, passCode)` to complete

---

### Cloud Service

Configure custom cloud authentication:

```json
{
  "providers": {
    "cloud": {
      "enabled": true,
      "baseUrl": "https://api.your-cloud.com",
      "apiKey": "YOUR_API_KEY",
      "apiSecret": "YOUR_API_SECRET",
      "region": "us-east-1",
      "timeout": 10000
    }
  }
}
```

#### Setup Steps

1. **Generate API Credentials:**
   - Log in to your cloud provider dashboard
   - Navigate to API settings or developer console
   - Create new API key pair
   - Copy API Key and API Secret

2. **Configure Permissions:**
   - Ensure API key has permissions for:
     - User authentication
     - User profile retrieval
     - Session management

3. **Test Connection:**
   ```bash
   npm run test:cloud-service
   ```

---

## Security Hardening

### 1. Session Management

Configure secure session settings in `auth-config.json`:

```json
{
  "session": {
    "timeout": 3600,
    "refreshThreshold": 300,
    "maxConcurrent": 3,
    "extendOnActivity": true
  }
}
```

### 2. Rate Limiting

Protect against brute force attacks:

```json
{
  "security": {
    "rateLimit": {
      "maxAttempts": 5,
      "windowMs": 900000,
      "blockDuration": 3600000
    }
  }
}
```

### 3. Audit Logging

Enable comprehensive audit logging:

```json
{
  "audit": {
    "enabled": true,
    "logFile": "/var/log/entgradesec/auth-audit.log",
    "logLevel": "info",
    "includeIP": true,
    "includeUserAgent": true
  }
}
```

### 4. Encryption

Ensure all sensitive data is encrypted:

- **In Transit:** Use TLS 1.2+ for all connections
- **At Rest:** Encrypt `auth-config.json` using OS-level encryption
- **Secrets:** Use environment variables or secret management systems

---

## Environment Variables

For additional security, use environment variables for sensitive values:

```bash
# .env.production
NODE_ENV=production

# Active Directory
AD_SERVICE_PASSWORD=your-service-account-password

# Auth0
AUTH0_CLIENT_SECRET=your-auth0-client-secret

# Okta
OKTA_CLIENT_SECRET=your-okta-client-secret

# Cloud Service
CLOUD_API_SECRET=your-cloud-api-secret

# Session Secret
SESSION_SECRET=generate-strong-random-secret
```

Update `auth-config.json` to reference environment variables:

```json
{
  "providers": {
    "activeDirectory": {
      "password": "${AD_SERVICE_PASSWORD}"
    }
  }
}
```

### Generating Strong Secrets

```bash
# Generate 32-byte random secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Testing Configuration

### 1. Validate Configuration

```bash
npm run validate-config
```

### 2. Test Individual Providers

```bash
# Test Active Directory
npm run test:ad-connection

# Test Auth0
npm run test:auth0

# Test Okta
npm run test:okta

# Test Cloud Service
npm run test:cloud-service
```

### 3. Integration Tests

```bash
npm run test:integration
```

### 4. Security Audit

```bash
npm audit
npm run security-scan
```

---

## Deployment Checklist

Before deploying to production:

- [ ] All authentication providers configured with production credentials
- [ ] `auth-config.json` secured with proper file permissions (600)
- [ ] SSL/TLS certificates installed and valid
- [ ] LDAPS configured for Active Directory
- [ ] MFA enabled for all providers
- [ ] Session timeout configured appropriately
- [ ] Rate limiting enabled
- [ ] Audit logging enabled
- [ ] Environment variables set in production environment
- [ ] All tests passing (`npm run test`)
- [ ] Security audit clean (`npm audit`)
- [ ] Documentation reviewed
- [ ] Backup and recovery procedures documented
- [ ] Monitoring and alerting configured
- [ ] Firewall rules configured
- [ ] Database connections secured (if applicable)
- [ ] API endpoints protected with authentication
- [ ] CORS configured correctly
- [ ] Content Security Policy (CSP) configured

---

## Troubleshooting

### Active Directory Issues

**Problem:** "Cannot connect to LDAPS"
- Verify domain controller has valid SSL certificate
- Check firewall allows port 636
- Test with `ldp.exe` or `openssl s_client -connect dc.company.com:636`

**Problem:** "Access denied"
- Verify service account credentials
- Check service account has read permissions on baseDN
- Ensure service account is not locked or expired

### Auth0 Issues

**Problem:** "invalid_client"
- Verify client ID and secret are correct
- Check application type is "Regular Web Application"
- Ensure grant types are properly configured

**Problem:** "MFA not working"
- Verify MFA is enabled in Auth0 dashboard
- Check MFA policy is assigned to users
- Ensure correct grant type is enabled

### Okta Issues

**Problem:** "Authentication failed"
- Verify Okta domain is correct (should be `YOUR_ORG.okta.com`)
- Check client credentials are correct
- Ensure users are assigned to the application

**Problem:** "MFA verification failed"
- Verify MFA factor is enrolled for user
- Check stateToken is still valid (expires after 5 minutes)
- Ensure correct factorId is used

---

## Security Best Practices

1. **Credential Rotation:**
   - Rotate service account passwords every 90 days
   - Rotate API keys every 180 days
   - Update SSL/TLS certificates before expiration

2. **Principle of Least Privilege:**
   - Grant minimum required permissions
   - Use dedicated service accounts
   - Regularly audit permissions

3. **Monitoring:**
   - Monitor authentication failures
   - Alert on unusual login patterns
   - Track API usage and errors

4. **Backup:**
   - Backup `auth-config.json` securely
   - Document recovery procedures
   - Test restoration process

5. **Updates:**
   - Keep dependencies up to date
   - Apply security patches promptly
   - Review security advisories

---

## Support

For production support:
- **Documentation:** See `docs/` directory
- **Issues:** https://github.com/your-org/entgradesec/issues
- **Security:** security@your-company.com

---

**Last Updated:** 2025-10-18
**Version:** 1.0.0