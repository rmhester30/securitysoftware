import { EventEmitter } from 'events'
import * as fs from 'fs'

export interface IntrusionEvent {
  id: string
  timestamp: Date
  severity: 'low' | 'medium' | 'high' | 'critical'
  category: 'network' | 'process' | 'file' | 'registry' | 'memory' | 'authentication'
  source: string
  destination: string
  description: string
  details: Record<string, any>
  status: 'detected' | 'blocked' | 'investigating' | 'false_positive'
  attackVector: string
  ioc: string[]
  mitreTactics: string[]
  mitreId?: string
  geoLocation?: {
    country: string
    city: string
    latitude: number
    longitude: number
  }
  blocked: boolean
  automated: boolean
}

export interface AttackCampaign {
  id: string
  name: string
  startTime: Date
  endTime?: Date
  events: string[]
  severity: 'low' | 'medium' | 'high' | 'critical'
  attackerProfile: {
    sophistication: 'script_kiddie' | 'intermediate' | 'advanced' | 'nation_state'
    motivation: 'financial' | 'espionage' | 'disruption' | 'testing'
    geography: string
  }
  techniques: string[]
  affectedAssets: string[]
  status: 'active' | 'contained' | 'resolved'
}

export interface ThreatIntelligence {
  ioc: string
  type: 'ip' | 'domain' | 'hash' | 'url' | 'email'
  threat_level: 'low' | 'medium' | 'high' | 'critical'
  source: string
  first_seen: Date
  last_seen: Date
  campaigns: string[]
  confidence: number
}

export interface AlertRule {
  id: string
  name: string
  description: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  category: string
  enabled: boolean
  conditions: {
    field: string
    operator: 'equals' | 'contains' | 'regex' | 'greater_than' | 'less_than'
    value: any
  }[]
  actions: {
    type: 'block' | 'alert' | 'quarantine' | 'isolate'
    parameters: Record<string, any>
  }[]
}

export interface ComplianceReport {
  standard: 'SOX' | 'HIPAA' | 'PCI_DSS' | 'ISO27001' | 'NIST'
  compliance_score: number
  violations: {
    rule: string
    severity: string
    count: number
    last_occurrence: Date
  }[]
  recommendations: string[]
  generated_at: Date
}

export class IntrusionDetectionEngine extends EventEmitter {
  private configPath: string
  private isMonitoring: boolean = false
  private events: IntrusionEvent[] = []
  private campaigns: AttackCampaign[] = []
  private threatIntel: ThreatIntelligence[] = []
  private alertRules: AlertRule[] = []
  // Note: networkConnections tracking for future implementation
  private networkConnections: Map<string, any> = new Map()
  private processMonitor: NodeJS.Timeout | null = null
  private networkMonitor: NodeJS.Timeout | null = null
  private behaviorBaseline: Map<string, any> = new Map()
  
  constructor(configPath: string) {
    super()
    this.configPath = configPath
    this.loadConfiguration()
    this.initializeBaseline()
    this.loadThreatIntelligence()
    this.initializeDefaultRules()
  }

  private loadConfiguration(): void {
    try {
      if (fs.existsSync(this.configPath)) {
        const config = JSON.parse(fs.readFileSync(this.configPath, 'utf8'))
        this.alertRules = config.alertRules || []
      }
    } catch (error) {
      console.error('Error loading IDS configuration:', error)
    }
  }

  private initializeBaseline(): void {
    this.behaviorBaseline.set('normal_cpu_usage', 15)
    this.behaviorBaseline.set('normal_memory_usage', 50)
    this.behaviorBaseline.set('normal_network_connections', 20)
    this.behaviorBaseline.set('normal_process_creation_rate', 5)
  }

  private loadThreatIntelligence(): void {
    const maliciousIPs = [
      '192.168.1.100', '10.0.0.50', '172.16.0.100',
      '203.0.113.0', '198.51.100.0', '203.0.113.100'
    ]
    
    const suspiciousDomains = [
      'evil-domain.com', 'malware-c2.net', 'phishing-site.org',
      'fake-bank.com', 'suspicious-download.net'
    ]

    maliciousIPs.forEach(ip => {
      this.threatIntel.push({
        ioc: ip,
        type: 'ip',
        threat_level: 'high',
        source: 'EntGrade Intelligence',
        first_seen: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        last_seen: new Date(),
        campaigns: ['APT-Banking-2024', 'Healthcare-Targeted'],
        confidence: 0.95
      })
    })

    suspiciousDomains.forEach(domain => {
      this.threatIntel.push({
        ioc: domain,
        type: 'domain',
        threat_level: 'critical',
        source: 'EntGrade Intelligence',
        first_seen: new Date(Date.now() - Math.random() * 15 * 24 * 60 * 60 * 1000),
        last_seen: new Date(),
        campaigns: ['Ransomware-Campaign-Q4', 'Financial-Theft-2024'],
        confidence: 0.98
      })
    })
  }

  private initializeDefaultRules(): void {
    this.alertRules = [
      {
        id: 'rule-001',
        name: 'Suspicious Process Creation',
        description: 'Detects rapid process creation indicating potential attack',
        severity: 'high',
        category: 'process',
        enabled: true,
        conditions: [
          { field: 'process_creation_rate', operator: 'greater_than', value: 10 }
        ],
        actions: [
          { type: 'alert', parameters: { notify_soc: true } },
          { type: 'block', parameters: { quarantine_process: true } }
        ]
      },
      {
        id: 'rule-002',
        name: 'Malicious IP Communication',
        description: 'Detects communication with known malicious IPs',
        severity: 'critical',
        category: 'network',
        enabled: true,
        conditions: [
          { field: 'destination_ip', operator: 'equals', value: 'threat_intel_ip' }
        ],
        actions: [
          { type: 'block', parameters: { block_connection: true } },
          { type: 'isolate', parameters: { isolate_host: true } }
        ]
      },
      {
        id: 'rule-003',
        name: 'Privilege Escalation Attempt',
        description: 'Detects attempts to escalate privileges',
        severity: 'critical',
        category: 'authentication',
        enabled: true,
        conditions: [
          { field: 'event_type', operator: 'contains', value: 'privilege_escalation' }
        ],
        actions: [
          { type: 'alert', parameters: { priority: 'immediate' } },
          { type: 'block', parameters: { suspend_account: true } }
        ]
      }
    ]
  }

  public startMonitoring(): void {
    if (this.isMonitoring) return

    this.isMonitoring = true
    this.emit('monitoring-started', { timestamp: new Date() })

    this.processMonitor = setInterval(() => {
      this.monitorProcesses()
    }, 5000)

    this.networkMonitor = setInterval(() => {
      this.monitorNetworkActivity()
    }, 3000)

    this.generateSimulatedEvents()
  }

  public stopMonitoring(): void {
    this.isMonitoring = false
    
    if (this.processMonitor) {
      clearInterval(this.processMonitor)
      this.processMonitor = null
    }
    
    if (this.networkMonitor) {
      clearInterval(this.networkMonitor)
      this.networkMonitor = null
    }

    this.emit('monitoring-stopped', { timestamp: new Date() })
  }

  private monitorProcesses(): void {
    if (!this.isMonitoring) return

    const currentProcesses = this.getCurrentProcesses()
    const suspicious = currentProcesses.filter(proc => this.isSuspiciousProcess(proc))

    suspicious.forEach(proc => {
      const event = this.createIntrusionEvent({
        category: 'process',
        severity: 'medium',
        source: proc.name,
        destination: 'localhost',
        description: `Suspicious process detected: ${proc.name}`,
        attackVector: 'Process Injection',
        ioc: [proc.hash || 'unknown'],
        mitreTactics: ['Defense Evasion', 'Execution'],
        mitreId: 'T1055'
      })

      this.addEvent(event)
    })
  }

  private monitorNetworkActivity(): void {
    if (!this.isMonitoring) return

    const connections = this.getCurrentNetworkConnections()
    
    connections.forEach(conn => {
      const intel = this.threatIntel.find(ti => ti.ioc === conn.destination)
      
      if (intel) {
        const event = this.createIntrusionEvent({
          category: 'network',
          severity: intel.threat_level as any,
          source: conn.source,
          destination: conn.destination,
          description: `Communication with known malicious IP: ${conn.destination}`,
          attackVector: 'Command and Control',
          ioc: [conn.destination],
          mitreTactics: ['Command and Control'],
          mitreId: 'T1071',
          blocked: true
        })

        this.addEvent(event)
      }
    })
  }

  private generateSimulatedEvents(): void {
    const attackScenarios = [
      {
        name: 'Banking Trojan Attack',
        events: [
          {
            category: 'network' as const,
            severity: 'critical' as const,
            description: 'Banking trojan C2 communication detected',
            attackVector: 'Financial Malware'
          },
          {
            category: 'process' as const,
            severity: 'high' as const,
            description: 'Credential harvesting process detected',
            attackVector: 'Credential Access'
          }
        ]
      },
      {
        name: 'Healthcare Data Breach',
        events: [
          {
            category: 'file' as const,
            severity: 'critical' as const,
            description: 'Unauthorized access to patient records',
            attackVector: 'Data Exfiltration'
          },
          {
            category: 'authentication' as const,
            severity: 'high' as const,
            description: 'Multiple failed login attempts on medical system',
            attackVector: 'Brute Force'
          }
        ]
      }
    ]

    let eventCount = 0
    const maxEvents = 20

    const generator = setInterval(() => {
      if (!this.isMonitoring || eventCount >= maxEvents) {
        clearInterval(generator)
        return
      }

      const scenario = attackScenarios[Math.floor(Math.random() * attackScenarios.length)]
      const eventTemplate = scenario.events[Math.floor(Math.random() * scenario.events.length)]
      
      const event = this.createIntrusionEvent({
        ...eventTemplate,
        source: this.generateRandomIP(),
        destination: this.generateRandomIP(),
        blocked: Math.random() > 0.3
      })

      this.addEvent(event)
      eventCount++
    }, 2000 + Math.random() * 3000)
  }

  private createIntrusionEvent(template: Partial<IntrusionEvent>): IntrusionEvent {
    return {
      id: `evt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      severity: template.severity || 'medium',
      category: template.category || 'network',
      source: template.source || 'unknown',
      destination: template.destination || 'unknown',
      description: template.description || 'Security event detected',
      details: template.details || {},
      status: template.blocked ? 'blocked' : 'detected',
      attackVector: template.attackVector || 'Unknown',
      ioc: template.ioc || [],
      mitreTactics: template.mitreTactics || [],
      mitreId: template.mitreId,
      geoLocation: this.generateGeoLocation(),
      blocked: template.blocked || false,
      automated: true
    }
  }

  private generateRandomIP(): string {
    const ranges = [
      '192.168.1', '10.0.0', '172.16.0', '203.0.113', '198.51.100'
    ]
    const range = ranges[Math.floor(Math.random() * ranges.length)]
    return `${range}.${Math.floor(Math.random() * 254) + 1}`
  }

  private generateGeoLocation() {
    const locations = [
      { country: 'Russia', city: 'Moscow', latitude: 55.7558, longitude: 37.6176 },
      { country: 'China', city: 'Beijing', latitude: 39.9042, longitude: 116.4074 },
      { country: 'North Korea', city: 'Pyongyang', latitude: 39.0392, longitude: 125.7625 },
      { country: 'Iran', city: 'Tehran', latitude: 35.6892, longitude: 51.3890 },
      { country: 'Romania', city: 'Bucharest', latitude: 44.4268, longitude: 26.1025 }
    ]
    return locations[Math.floor(Math.random() * locations.length)]
  }

  private getCurrentProcesses(): any[] {
    return [
      { name: 'explorer.exe', hash: 'abc123', suspicious: false },
      { name: 'svchost.exe', hash: 'def456', suspicious: false },
      { name: 'powershell.exe', hash: 'ghi789', suspicious: true },
      { name: 'cmd.exe', hash: 'jkl012', suspicious: true }
    ]
  }

  private getCurrentNetworkConnections(): any[] {
    return [
      { source: '192.168.1.10', destination: '203.0.113.0', port: 443 },
      { source: '192.168.1.15', destination: '198.51.100.0', port: 80 },
      { source: '192.168.1.20', destination: '8.8.8.8', port: 53 }
    ]
  }

  private isSuspiciousProcess(process: any): boolean {
    return process.suspicious || false
  }

  private addEvent(event: IntrusionEvent): void {
    this.events.unshift(event)
    if (this.events.length > 1000) {
      this.events = this.events.slice(0, 1000)
    }

    this.emit('intrusion-detected', event)
    this.checkForCampaigns(event)
  }

  private checkForCampaigns(event: IntrusionEvent): void {
    const relatedEvents = this.events.filter(e => 
      e.id !== event.id &&
      e.source === event.source &&
      (new Date().getTime() - new Date(e.timestamp).getTime()) < 300000 // 5 minutes
    )

    if (relatedEvents.length >= 3) {
      const campaignId = `campaign-${Date.now()}`
      const campaign: AttackCampaign = {
        id: campaignId,
        name: `Coordinated Attack from ${event.source}`,
        startTime: new Date(Math.min(...relatedEvents.map(e => new Date(e.timestamp).getTime()))),
        events: [event.id, ...relatedEvents.map(e => e.id)],
        severity: 'critical',
        attackerProfile: {
          sophistication: 'advanced',
          motivation: 'financial',
          geography: event.geoLocation?.country || 'Unknown'
        },
        techniques: [...new Set([event.attackVector, ...relatedEvents.map(e => e.attackVector)])],
        affectedAssets: [...new Set([event.destination, ...relatedEvents.map(e => e.destination)])],
        status: 'active'
      }

      this.campaigns.unshift(campaign)
      this.emit('campaign-detected', campaign)
    }
  }

  public getEvents(limit: number = 100): IntrusionEvent[] {
    return this.events.slice(0, limit)
  }

  public getActiveEvents(): IntrusionEvent[] {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)
    return this.events.filter(e => new Date(e.timestamp) > fiveMinutesAgo)
  }

  public getBlockedEvents(): IntrusionEvent[] {
    return this.events.filter(e => e.blocked)
  }

  public getCampaigns(): AttackCampaign[] {
    return this.campaigns
  }

  public getActiveCampaigns(): AttackCampaign[] {
    return this.campaigns.filter(c => c.status === 'active')
  }

  public getMetrics() {
    const now = new Date()
    const oneHour = 60 * 60 * 1000
    const recentEvents = this.events.filter(e => now.getTime() - new Date(e.timestamp).getTime() < oneHour)

    return {
      totalEvents: this.events.length,
      recentEvents: recentEvents.length,
      blockedEvents: this.events.filter(e => e.blocked).length,
      activeCampaigns: this.getActiveCampaigns().length,
      severityBreakdown: {
        critical: this.events.filter(e => e.severity === 'critical').length,
        high: this.events.filter(e => e.severity === 'high').length,
        medium: this.events.filter(e => e.severity === 'medium').length,
        low: this.events.filter(e => e.severity === 'low').length
      },
      categoryBreakdown: {
        network: this.events.filter(e => e.category === 'network').length,
        process: this.events.filter(e => e.category === 'process').length,
        file: this.events.filter(e => e.category === 'file').length,
        authentication: this.events.filter(e => e.category === 'authentication').length
      },
      topAttackVectors: this.getTopAttackVectors(),
      topSourceCountries: this.getTopSourceCountries()
    }
  }

  private getTopAttackVectors(): { vector: string; count: number }[] {
    const vectors = new Map<string, number>()
    this.events.forEach(e => {
      vectors.set(e.attackVector, (vectors.get(e.attackVector) || 0) + 1)
    })
    
    return Array.from(vectors.entries())
      .map(([vector, count]) => ({ vector, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
  }

  private getTopSourceCountries(): { country: string; count: number }[] {
    const countries = new Map<string, number>()
    this.events.forEach(e => {
      if (e.geoLocation?.country) {
        countries.set(e.geoLocation.country, (countries.get(e.geoLocation.country) || 0) + 1)
      }
    })
    
    return Array.from(countries.entries())
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
  }

  public generateComplianceReport(standard: string): ComplianceReport {
    const violations = [
      {
        rule: 'Unauthorized access attempts not logged',
        severity: 'high',
        count: this.events.filter(e => e.category === 'authentication').length,
        last_occurrence: new Date()
      },
      {
        rule: 'Unencrypted data transmission detected',
        severity: 'medium',
        count: this.events.filter(e => e.category === 'network' && !e.blocked).length,
        last_occurrence: new Date()
      }
    ]

    const score = Math.max(0, 100 - violations.reduce((sum, v) => sum + v.count * (v.severity === 'high' ? 5 : 2), 0))

    return {
      standard: standard as any,
      compliance_score: score,
      violations,
      recommendations: [
        'Implement multi-factor authentication',
        'Enable end-to-end encryption for all data transfers',
        'Establish regular security audits',
        'Update incident response procedures'
      ],
      generated_at: new Date()
    }
  }

  public getAlertRules(): AlertRule[] {
    return [...this.alertRules]
  }

  public getNetworkConnections(): Map<string, any> {
    return new Map(this.networkConnections)
  }

  public destroy(): void {
    this.stopMonitoring()
    this.removeAllListeners()
  }
}