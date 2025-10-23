import { EventEmitter } from 'events'
// import * as os from 'os' // Unused
import * as crypto from 'crypto'

export interface Endpoint {
  id: string
  hostname: string
  ipAddress: string
  macAddress: string
  operatingSystem: {
    name: string
    version: string
    build: string
    architecture: string
  }
  lastSeen: Date
  status: 'online' | 'offline' | 'compromised' | 'maintenance'
  securityAgent: {
    installed: boolean
    version: string
    lastUpdate: Date
    status: 'active' | 'inactive' | 'error'
  }
  vulnerabilities: Vulnerability[]
  installedSoftware: InstalledSoftware[]
  hardwareInfo: {
    cpu: string
    memory: number
    storage: number
    manufacturer: string
    model: string
  }
  location: {
    building?: string
    floor?: string
    room?: string
    department?: string
  }
  compliance: {
    score: number
    lastAudit: Date
    violations: string[]
  }
  riskScore: number
  tags: string[]
}

export interface Vulnerability {
  cveId: string
  severity: 'critical' | 'high' | 'medium' | 'low'
  score: number
  title: string
  description: string
  affectedSoftware: string
  patchAvailable: boolean
  exploitAvailable: boolean
  firstDetected: Date
  status: 'open' | 'patched' | 'mitigated' | 'false_positive'
}

export interface InstalledSoftware {
  name: string
  version: string
  vendor: string
  installDate: Date
  size: number
  category: string
  isSystemCritical: boolean
  hasVulnerabilities: boolean
  licenseStatus: 'valid' | 'expired' | 'unknown'
}

export interface EndpointPolicy {
  id: string
  name: string
  description: string
  rules: PolicyRule[]
  appliesTo: string[]
  enabled: boolean
  createdDate: Date
  lastModified: Date
}

export interface PolicyRule {
  type: 'firewall' | 'antivirus' | 'encryption' | 'software_restriction' | 'usb_control'
  action: 'allow' | 'block' | 'alert' | 'quarantine'
  conditions: Record<string, any>
  parameters: Record<string, any>
}

export class EndpointManagementSystem extends EventEmitter {
  private endpoints: Map<string, Endpoint> = new Map()
  private policies: Map<string, EndpointPolicy> = new Map()
  private discoveryEnabled: boolean = false
  private discoveryInterval: NodeJS.Timeout | null = null
  private monitoringInterval: NodeJS.Timeout | null = null

  constructor() {
    super()
    this.initializeDefaultPolicies()
    this.startDiscovery()
  }

  private initializeDefaultPolicies(): void {
    const defaultPolicy: EndpointPolicy = {
      id: 'default-security-policy',
      name: 'Default Security Policy',
      description: 'Standard security configuration for all endpoints',
      rules: [
        {
          type: 'firewall',
          action: 'block',
          conditions: { incomingConnections: 'unauthorized' },
          parameters: { exceptions: ['known_services'] }
        },
        {
          type: 'antivirus',
          action: 'quarantine',
          conditions: { threatDetected: true },
          parameters: { realTimeScanning: true }
        },
        {
          type: 'encryption',
          action: 'allow',
          conditions: { diskEncryption: 'required' },
          parameters: { algorithm: 'AES-256' }
        },
        {
          type: 'usb_control',
          action: 'alert',
          conditions: { usbDevice: 'connected' },
          parameters: { logActivity: true }
        }
      ],
      appliesTo: ['all'],
      enabled: true,
      createdDate: new Date(),
      lastModified: new Date()
    }

    this.policies.set(defaultPolicy.id, defaultPolicy)
  }

  public startDiscovery(): void {
    if (this.discoveryEnabled) return

    this.discoveryEnabled = true
    this.emit('discovery-started')

    // Initial discovery
    this.performNetworkDiscovery()

    // Periodic discovery every 5 minutes
    this.discoveryInterval = setInterval(() => {
      this.performNetworkDiscovery()
    }, 5 * 60 * 1000)

    // Status monitoring every 30 seconds
    this.monitoringInterval = setInterval(() => {
      this.monitorEndpointStatus()
    }, 30 * 1000)
  }

  public stopDiscovery(): void {
    this.discoveryEnabled = false
    
    if (this.discoveryInterval) {
      clearInterval(this.discoveryInterval)
      this.discoveryInterval = null
    }

    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval)
      this.monitoringInterval = null
    }

    this.emit('discovery-stopped')
  }

  private async performNetworkDiscovery(): Promise<void> {
    // Simulate network discovery - in real implementation, this would scan network ranges
    const simulatedEndpoints = this.generateSimulatedEndpoints()
    
    for (const endpoint of simulatedEndpoints) {
      const existingEndpoint = this.endpoints.get(endpoint.id)
      
      if (existingEndpoint) {
        // Update existing endpoint
        existingEndpoint.lastSeen = new Date()
        existingEndpoint.status = endpoint.status
        this.emit('endpoint-updated', existingEndpoint)
      } else {
        // Add new endpoint
        this.endpoints.set(endpoint.id, endpoint)
        this.emit('endpoint-discovered', endpoint)
      }
    }

    // Simulate vulnerability scanning
    await this.performVulnerabilityScanning()
  }

  private generateSimulatedEndpoints(): Endpoint[] {
    const endpoints: Endpoint[] = []
    const osTypes = [
      { name: 'Windows', version: '11 Pro', build: '22000.1' },
      { name: 'Windows', version: '10 Enterprise', build: '19044.1' },
      { name: 'macOS', version: '13.2', build: '22D49' },
      { name: 'Ubuntu', version: '22.04 LTS', build: '5.15.0' },
      { name: 'Red Hat Enterprise Linux', version: '9.1', build: '5.14.0' }
    ]

    const departments = ['IT', 'Finance', 'HR', 'Sales', 'Engineering', 'Marketing']

    for (let i = 0; i < 15; i++) {
      const os = osTypes[Math.floor(Math.random() * osTypes.length)]
      const department = departments[Math.floor(Math.random() * departments.length)]
      
      const endpoint: Endpoint = {
        id: crypto.randomUUID(),
        hostname: `WS-${department.toUpperCase()}-${String(i + 1).padStart(3, '0')}`,
        ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 254) + 1}`,
        macAddress: this.generateMacAddress(),
        operatingSystem: {
          name: os.name,
          version: os.version,
          build: os.build,
          architecture: Math.random() > 0.5 ? 'x64' : 'arm64'
        },
        lastSeen: new Date(),
        status: Math.random() > 0.1 ? 'online' : 'offline',
        securityAgent: {
          installed: Math.random() > 0.05,
          version: '2.3.1',
          lastUpdate: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
          status: Math.random() > 0.1 ? 'active' : 'error'
        },
        vulnerabilities: this.generateVulnerabilities(),
        installedSoftware: this.generateInstalledSoftware(),
        hardwareInfo: {
          cpu: Math.random() > 0.5 ? 'Intel Core i7-12700K' : 'AMD Ryzen 7 5800X',
          memory: Math.random() > 0.5 ? 16 : 32,
          storage: Math.random() > 0.5 ? 512 : 1024,
          manufacturer: Math.random() > 0.5 ? 'Dell' : 'HP',
          model: `OptiPlex ${7000 + Math.floor(Math.random() * 1000)}`
        },
        location: {
          building: 'Main Campus',
          floor: `Floor ${Math.floor(Math.random() * 5) + 1}`,
          department: department
        },
        compliance: {
          score: Math.floor(Math.random() * 40) + 60, // 60-100
          lastAudit: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
          violations: Math.random() > 0.7 ? ['Outdated antivirus', 'Missing encryption'] : []
        },
        riskScore: Math.floor(Math.random() * 100),
        tags: [department.toLowerCase(), os.name.toLowerCase()]
      }

      endpoints.push(endpoint)
    }

    return endpoints
  }

  private generateMacAddress(): string {
    const chars = '0123456789ABCDEF'
    let mac = ''
    for (let i = 0; i < 6; i++) {
      if (i > 0) mac += ':'
      mac += chars[Math.floor(Math.random() * 16)]
      mac += chars[Math.floor(Math.random() * 16)]
    }
    return mac
  }

  private generateVulnerabilities(): Vulnerability[] {
    const vulns: Vulnerability[] = []
    const cveList = [
      { id: 'CVE-2024-0001', title: 'Remote Code Execution in Windows Service', software: 'Windows' },
      { id: 'CVE-2024-0002', title: 'Privilege Escalation in Chrome Browser', software: 'Google Chrome' },
      { id: 'CVE-2024-0003', title: 'Buffer Overflow in PDF Reader', software: 'Adobe Acrobat' },
      { id: 'CVE-2024-0004', title: 'SQL Injection in Web Framework', software: 'Apache Struts' },
      { id: 'CVE-2024-0005', title: 'Cross-Site Scripting in Browser Engine', software: 'Mozilla Firefox' }
    ]

    // Random number of vulnerabilities per endpoint
    const vulnCount = Math.floor(Math.random() * 4)
    for (let i = 0; i < vulnCount; i++) {
      const cve = cveList[Math.floor(Math.random() * cveList.length)]
      const severity: Vulnerability['severity'] = ['critical', 'high', 'medium', 'low'][Math.floor(Math.random() * 4)] as any

      vulns.push({
        cveId: cve.id,
        severity,
        score: severity === 'critical' ? 9.0 + Math.random() : 
               severity === 'high' ? 7.0 + Math.random() * 2 :
               severity === 'medium' ? 4.0 + Math.random() * 3 : Math.random() * 4,
        title: cve.title,
        description: `Critical security vulnerability affecting ${cve.software}`,
        affectedSoftware: cve.software,
        patchAvailable: Math.random() > 0.3,
        exploitAvailable: Math.random() > 0.7,
        firstDetected: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        status: Math.random() > 0.6 ? 'open' : 'patched'
      })
    }

    return vulns
  }

  private generateInstalledSoftware(): InstalledSoftware[] {
    const software = [
      { name: 'Microsoft Office 365', vendor: 'Microsoft', category: 'Productivity' },
      { name: 'Google Chrome', vendor: 'Google', category: 'Browser' },
      { name: 'Adobe Acrobat Reader', vendor: 'Adobe', category: 'Document Viewer' },
      { name: 'Slack', vendor: 'Slack Technologies', category: 'Communication' },
      { name: 'Zoom', vendor: 'Zoom Video Communications', category: 'Video Conferencing' },
      { name: 'Visual Studio Code', vendor: 'Microsoft', category: 'Development' },
      { name: 'Norton Antivirus', vendor: 'NortonLifeLock', category: 'Security' }
    ]

    return software.map(app => ({
      name: app.name,
      version: `${Math.floor(Math.random() * 10) + 1}.${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 100)}`,
      vendor: app.vendor,
      installDate: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000),
      size: Math.floor(Math.random() * 2000) + 100, // MB
      category: app.category,
      isSystemCritical: app.category === 'Security',
      hasVulnerabilities: Math.random() > 0.7,
      licenseStatus: Math.random() > 0.1 ? 'valid' : 'expired'
    }))
  }

  private async performVulnerabilityScanning(): Promise<void> {
    // Simulate vulnerability scanning for all endpoints
    for (const [_endpointId, endpoint] of this.endpoints) {
      // Randomly add new vulnerabilities
      if (Math.random() > 0.9) {
        const newVuln = this.generateVulnerabilities()[0]
        if (newVuln) {
          endpoint.vulnerabilities.push(newVuln)
          this.emit('vulnerability-detected', { endpoint, vulnerability: newVuln })
        }
      }

      // Update risk score based on vulnerabilities
      endpoint.riskScore = this.calculateRiskScore(endpoint)
    }
  }

  private calculateRiskScore(endpoint: Endpoint): number {
    let score = 0
    
    // Vulnerability scoring
    endpoint.vulnerabilities.forEach(vuln => {
      if (vuln.status === 'open') {
        switch (vuln.severity) {
          case 'critical': score += 25; break
          case 'high': score += 15; break
          case 'medium': score += 8; break
          case 'low': score += 3; break
        }
      }
    })

    // Security agent status
    if (!endpoint.securityAgent.installed) score += 20
    if (endpoint.securityAgent.status !== 'active') score += 15

    // Compliance violations
    score += endpoint.compliance.violations.length * 10

    // Outdated software
    const outdatedSoftware = endpoint.installedSoftware.filter(s => s.hasVulnerabilities)
    score += outdatedSoftware.length * 5

    return Math.min(score, 100)
  }

  private monitorEndpointStatus(): void {
    for (const [_endpointId, endpoint] of this.endpoints) {
      // Simulate status changes
      if (Math.random() > 0.95) {
        const oldStatus = endpoint.status
        endpoint.status = Math.random() > 0.8 ? 'offline' : 'online'
        
        if (oldStatus !== endpoint.status) {
          this.emit('endpoint-status-changed', { endpoint, oldStatus, newStatus: endpoint.status })
        }
      }

      // Check for compromised endpoints
      if (endpoint.riskScore > 80 && Math.random() > 0.98) {
        endpoint.status = 'compromised'
        this.emit('endpoint-compromised', endpoint)
      }
    }
  }

  public getEndpoints(): Endpoint[] {
    return Array.from(this.endpoints.values())
  }

  public getEndpoint(id: string): Endpoint | undefined {
    return this.endpoints.get(id)
  }

  public getEndpointsByStatus(status: Endpoint['status']): Endpoint[] {
    return this.getEndpoints().filter(e => e.status === status)
  }

  public getHighRiskEndpoints(threshold: number = 70): Endpoint[] {
    return this.getEndpoints().filter(e => e.riskScore >= threshold)
  }

  public getEndpointsWithVulnerabilities(): Endpoint[] {
    return this.getEndpoints().filter(e => e.vulnerabilities.some(v => v.status === 'open'))
  }

  public deployPolicy(policyId: string, endpointIds: string[]): void {
    const policy = this.policies.get(policyId)
    if (!policy) {
      throw new Error(`Policy ${policyId} not found`)
    }

    endpointIds.forEach(endpointId => {
      const endpoint = this.endpoints.get(endpointId)
      if (endpoint) {
        // Simulate policy deployment
        this.emit('policy-deployed', { endpoint, policy })
      }
    })
  }

  public quarantineEndpoint(_endpointId: string): void {
    const endpoint = this.endpoints.get(_endpointId)
    if (endpoint) {
      endpoint.status = 'maintenance'
      this.emit('endpoint-quarantined', endpoint)
    }
  }

  public updateSecurityAgent(_endpointId: string): void {
    const endpoint = this.endpoints.get(_endpointId)
    if (endpoint) {
      endpoint.securityAgent.version = '2.4.0'
      endpoint.securityAgent.lastUpdate = new Date()
      endpoint.securityAgent.status = 'active'
      this.emit('security-agent-updated', endpoint)
    }
  }

  public getStatistics() {
    const endpoints = this.getEndpoints()
    const total = endpoints.length
    const online = endpoints.filter(e => e.status === 'online').length
    const compromised = endpoints.filter(e => e.status === 'compromised').length
    const highRisk = endpoints.filter(e => e.riskScore >= 70).length
    const withVulns = endpoints.filter(e => e.vulnerabilities.some(v => v.status === 'open')).length
    const unprotected = endpoints.filter(e => !e.securityAgent.installed || e.securityAgent.status !== 'active').length

    return {
      totalEndpoints: total,
      onlineEndpoints: online,
      offlineEndpoints: total - online,
      compromisedEndpoints: compromised,
      highRiskEndpoints: highRisk,
      endpointsWithVulnerabilities: withVulns,
      unprotectedEndpoints: unprotected,
      averageRiskScore: endpoints.reduce((sum, e) => sum + e.riskScore, 0) / total,
      complianceScore: endpoints.reduce((sum, e) => sum + e.compliance.score, 0) / total,
      osDistribution: this.getOSDistribution(endpoints),
      departmentDistribution: this.getDepartmentDistribution(endpoints)
    }
  }

  private getOSDistribution(endpoints: Endpoint[]) {
    const distribution: Record<string, number> = {}
    endpoints.forEach(e => {
      const os = e.operatingSystem.name
      distribution[os] = (distribution[os] || 0) + 1
    })
    return distribution
  }

  private getDepartmentDistribution(endpoints: Endpoint[]) {
    const distribution: Record<string, number> = {}
    endpoints.forEach(e => {
      const dept = e.location.department || 'Unknown'
      distribution[dept] = (distribution[dept] || 0) + 1
    })
    return distribution
  }

  public destroy(): void {
    this.stopDiscovery()
    this.removeAllListeners()
  }
}