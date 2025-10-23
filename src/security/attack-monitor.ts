import { EventEmitter } from 'events'
import { IntrusionDetectionEngine, type IntrusionEvent, type AttackCampaign } from './intrusion-detection'

export interface AlertConfiguration {
  criticalThreshold: number
  highThreshold: number
  mediumThreshold: number
  enableEmailAlerts: boolean
  enableSmsAlerts: boolean
  enableSlackIntegration: boolean
  alertChannels: {
    email: string[]
    sms: string[]
    slack: string
  }
  escalationRules: {
    autoEscalateAfter: number // minutes
    escalationLevels: string[]
  }
}

export interface SecurityOperationsMetrics {
  currentThreatLevel: 'green' | 'yellow' | 'orange' | 'red'
  eventsPerHour: number
  blockedAttacksPerHour: number
  falsePositiveRate: number
  meanTimeToDetection: number // seconds
  meanTimeToResponse: number // seconds
  activeCampaigns: number
  topAttackers: { ip: string; eventCount: number }[]
  alertsSent: number
  complianceScore: number
}

export interface IncidentResponse {
  id: string
  eventId: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  status: 'new' | 'assigned' | 'in_progress' | 'resolved' | 'false_positive'
  assignedTo?: string
  createdAt: Date
  updatedAt: Date
  resolutionTime?: number
  actions: {
    timestamp: Date
    action: string
    performedBy: string
    details: string
  }[]
  affectedAssets: string[]
  businessImpact: 'none' | 'low' | 'medium' | 'high' | 'critical'
}

export class AttackMonitoringSystem extends EventEmitter {
  private idsEngine: IntrusionDetectionEngine
  private alertConfig: AlertConfiguration
  private activeIncidents: Map<string, IncidentResponse> = new Map()
  private metrics: SecurityOperationsMetrics
  private alertHistory: any[] = []
  
  constructor(idsEngine: IntrusionDetectionEngine) {
    super()
    this.idsEngine = idsEngine
    this.alertConfig = this.getDefaultAlertConfig()
    this.metrics = this.initializeMetrics()
    this.setupEventHandlers()
  }

  private getDefaultAlertConfig(): AlertConfiguration {
    return {
      criticalThreshold: 1,
      highThreshold: 3,
      mediumThreshold: 5,
      enableEmailAlerts: true,
      enableSmsAlerts: true,
      enableSlackIntegration: true,
      alertChannels: {
        email: ['soc@company.com', 'security@company.com'],
        sms: ['+1-555-0123', '+1-555-0124'],
        slack: '#security-alerts'
      },
      escalationRules: {
        autoEscalateAfter: 15,
        escalationLevels: ['L1 SOC Analyst', 'L2 SOC Analyst', 'Security Manager', 'CISO']
      }
    }
  }

  private initializeMetrics(): SecurityOperationsMetrics {
    return {
      currentThreatLevel: 'green',
      eventsPerHour: 0,
      blockedAttacksPerHour: 0,
      falsePositiveRate: 2.3,
      meanTimeToDetection: 45,
      meanTimeToResponse: 180,
      activeCampaigns: 0,
      topAttackers: [],
      alertsSent: 0,
      complianceScore: 98.5
    }
  }

  private setupEventHandlers(): void {
    this.idsEngine.on('intrusion-detected', (event: IntrusionEvent) => {
      this.processSecurityEvent(event)
    })

    this.idsEngine.on('campaign-detected', (campaign: AttackCampaign) => {
      this.processCampaignDetection(campaign)
    })

    setInterval(() => {
      this.updateMetrics()
      this.evaluateThreatLevel()
    }, 30000)
  }

  private processSecurityEvent(event: IntrusionEvent): void {
    this.updateEventMetrics(event)

    if (this.shouldTriggerAlert(event)) {
      this.triggerAlert(event)
    }

    if (this.shouldCreateIncident(event)) {
      this.createIncident(event)
    }

    this.emit('security-event-processed', {
      event,
      alertTriggered: this.shouldTriggerAlert(event),
      incidentCreated: this.shouldCreateIncident(event)
    })
  }

  private processCampaignDetection(campaign: AttackCampaign): void {
    const incident = this.createCampaignIncident(campaign)
    this.triggerCampaignAlert(campaign)
    
    this.emit('campaign-detected', {
      campaign,
      incident
    })
  }

  private shouldTriggerAlert(event: IntrusionEvent): boolean {
    switch (event.severity) {
      case 'critical':
        return true
      case 'high':
        return this.getRecentEventCount('high') >= this.alertConfig.highThreshold
      case 'medium':
        return this.getRecentEventCount('medium') >= this.alertConfig.mediumThreshold
      default:
        return false
    }
  }

  private shouldCreateIncident(event: IntrusionEvent): boolean {
    return event.severity === 'critical' || event.severity === 'high'
  }

  private getRecentEventCount(severity: string): number {
    const events = this.idsEngine.getActiveEvents()
    return events.filter(e => e.severity === severity).length
  }

  private triggerAlert(event: IntrusionEvent): void {
    const alert = {
      id: `alert-${Date.now()}`,
      timestamp: new Date(),
      event,
      severity: event.severity,
      message: this.generateAlertMessage(event),
      channels: this.determineAlertChannels(event.severity)
    }

    this.alertHistory.unshift(alert)
    this.metrics.alertsSent++

    if (this.alertConfig.enableEmailAlerts) {
      this.sendEmailAlert(alert)
    }

    if (this.alertConfig.enableSmsAlerts && event.severity === 'critical') {
      this.sendSmsAlert(alert)
    }

    if (this.alertConfig.enableSlackIntegration) {
      this.sendSlackAlert(alert)
    }

    this.emit('alert-sent', alert)
  }

  private triggerCampaignAlert(campaign: AttackCampaign): void {
    const alert = {
      id: `campaign-alert-${Date.now()}`,
      timestamp: new Date(),
      campaign,
      severity: 'critical',
      message: `COORDINATED ATTACK DETECTED: ${campaign.name} - ${campaign.events.length} related events`,
      channels: ['email', 'sms', 'slack']
    }

    this.alertHistory.unshift(alert)
    this.sendEmailAlert(alert)
    this.sendSmsAlert(alert)
    this.sendSlackAlert(alert)

    this.emit('campaign-alert-sent', alert)
  }

  private generateAlertMessage(event: IntrusionEvent): string {
    return `[${event.severity.toUpperCase()}] ${event.description}
Source: ${event.source}
Destination: ${event.destination}
Attack Vector: ${event.attackVector}
MITRE Tactics: ${event.mitreTactics.join(', ')}
Status: ${event.blocked ? 'BLOCKED' : 'DETECTED'}
Location: ${event.geoLocation?.city}, ${event.geoLocation?.country}
Time: ${event.timestamp.toISOString()}`
  }

  private determineAlertChannels(severity: string): string[] {
    switch (severity) {
      case 'critical':
        return ['email', 'sms', 'slack']
      case 'high':
        return ['email', 'slack']
      case 'medium':
        return ['slack']
      default:
        return []
    }
  }

  private sendEmailAlert(alert: any): void {
    console.log(`📧 EMAIL ALERT: ${alert.message}`)
    // Integration with email service would go here
  }

  private sendSmsAlert(alert: any): void {
    console.log(`📱 SMS ALERT: ${alert.message || 'Critical security event detected'}`)
    // Integration with SMS service would go here
  }

  private sendSlackAlert(alert: any): void {
    console.log(`💬 SLACK ALERT: ${alert.message} - Posted to ${this.alertConfig.alertChannels.slack}`)
    // Integration with Slack API would go here
  }

  private createIncident(event: IntrusionEvent): IncidentResponse {
    const incident: IncidentResponse = {
      id: `inc-${Date.now()}`,
      eventId: event.id,
      severity: event.severity,
      status: 'new',
      createdAt: new Date(),
      updatedAt: new Date(),
      actions: [],
      affectedAssets: [event.destination],
      businessImpact: this.assessBusinessImpact(event)
    }

    this.activeIncidents.set(incident.id, incident)
    this.emit('incident-created', incident)
    
    return incident
  }

  private createCampaignIncident(campaign: AttackCampaign): IncidentResponse {
    const incident: IncidentResponse = {
      id: `campaign-inc-${Date.now()}`,
      eventId: campaign.id,
      severity: 'critical',
      status: 'new',
      createdAt: new Date(),
      updatedAt: new Date(),
      actions: [],
      affectedAssets: campaign.affectedAssets,
      businessImpact: 'high'
    }

    this.activeIncidents.set(incident.id, incident)
    this.emit('incident-created', incident)
    
    return incident
  }

  private assessBusinessImpact(event: IntrusionEvent): 'none' | 'low' | 'medium' | 'high' | 'critical' {
    if (event.category === 'authentication' && event.severity === 'critical') {
      return 'critical'
    }
    if (event.blocked) {
      return event.severity === 'critical' ? 'medium' : 'low'
    }
    return event.severity === 'critical' ? 'high' : 'medium'
  }

  private updateEventMetrics(_event: IntrusionEvent): void {
    const oneHour = 60 * 60 * 1000
    const recentEvents = this.idsEngine.getEvents().filter(e => 
      new Date().getTime() - new Date(e.timestamp).getTime() < oneHour
    )

    this.metrics.eventsPerHour = recentEvents.length
    this.metrics.blockedAttacksPerHour = recentEvents.filter(e => e.blocked).length
    this.metrics.activeCampaigns = this.idsEngine.getActiveCampaigns().length

    this.updateTopAttackers()
  }

  private updateTopAttackers(): void {
    const events = this.idsEngine.getEvents(200)
    const attackerCounts = new Map<string, number>()

    events.forEach(event => {
      const count = attackerCounts.get(event.source) || 0
      attackerCounts.set(event.source, count + 1)
    })

    this.metrics.topAttackers = Array.from(attackerCounts.entries())
      .map(([ip, eventCount]) => ({ ip, eventCount }))
      .sort((a, b) => b.eventCount - a.eventCount)
      .slice(0, 10)
  }

  private updateMetrics(): void {
    const recentEvents = this.idsEngine.getActiveEvents()
    
    this.metrics.eventsPerHour = recentEvents.length * 12 // Scale to hourly
    this.metrics.blockedAttacksPerHour = recentEvents.filter(e => e.blocked).length * 12
    this.metrics.activeCampaigns = this.idsEngine.getActiveCampaigns().length
    
    // Simulate realistic metrics
    this.metrics.meanTimeToDetection = 30 + Math.random() * 60
    this.metrics.meanTimeToResponse = 120 + Math.random() * 180
    this.metrics.falsePositiveRate = 1.5 + Math.random() * 3
    this.metrics.complianceScore = 95 + Math.random() * 5
  }

  private evaluateThreatLevel(): void {
    const criticalEvents = this.idsEngine.getActiveEvents().filter(e => e.severity === 'critical').length
    const highEvents = this.idsEngine.getActiveEvents().filter(e => e.severity === 'high').length
    const activeCampaigns = this.idsEngine.getActiveCampaigns().length

    if (criticalEvents > 0 || activeCampaigns > 0) {
      this.metrics.currentThreatLevel = 'red'
    } else if (highEvents > 2) {
      this.metrics.currentThreatLevel = 'orange'
    } else if (highEvents > 0) {
      this.metrics.currentThreatLevel = 'yellow'
    } else {
      this.metrics.currentThreatLevel = 'green'
    }

    this.emit('threat-level-changed', this.metrics.currentThreatLevel)
  }

  public getSecurityMetrics(): SecurityOperationsMetrics {
    return { ...this.metrics }
  }

  public getActiveIncidents(): IncidentResponse[] {
    return Array.from(this.activeIncidents.values()).filter(inc => 
      inc.status !== 'resolved' && inc.status !== 'false_positive'
    )
  }

  public getAllIncidents(): IncidentResponse[] {
    return Array.from(this.activeIncidents.values())
  }

  public getAlertHistory(limit: number = 50): any[] {
    return this.alertHistory.slice(0, limit)
  }

  public updateIncident(incidentId: string, updates: Partial<IncidentResponse>): boolean {
    const incident = this.activeIncidents.get(incidentId)
    if (!incident) return false

    Object.assign(incident, updates, { updatedAt: new Date() })
    
    if (updates.status === 'resolved') {
      incident.resolutionTime = new Date().getTime() - incident.createdAt.getTime()
    }

    this.emit('incident-updated', incident)
    return true
  }

  public addIncidentAction(incidentId: string, action: string, performedBy: string, details: string): boolean {
    const incident = this.activeIncidents.get(incidentId)
    if (!incident) return false

    incident.actions.push({
      timestamp: new Date(),
      action,
      performedBy,
      details
    })

    incident.updatedAt = new Date()
    this.emit('incident-action-added', { incident, action })
    return true
  }

  public getIncidentStatistics() {
    const allIncidents = this.getAllIncidents()
    const resolved = allIncidents.filter(inc => inc.status === 'resolved')
    
    return {
      total: allIncidents.length,
      active: this.getActiveIncidents().length,
      resolved: resolved.length,
      averageResolutionTime: resolved.length > 0 ? 
        resolved.reduce((sum, inc) => sum + (inc.resolutionTime || 0), 0) / resolved.length : 0,
      severityDistribution: {
        critical: allIncidents.filter(inc => inc.severity === 'critical').length,
        high: allIncidents.filter(inc => inc.severity === 'high').length,
        medium: allIncidents.filter(inc => inc.severity === 'medium').length,
        low: allIncidents.filter(inc => inc.severity === 'low').length
      }
    }
  }

  public generateExecutiveDashboard() {
    const metrics = this.getSecurityMetrics()
    const incidentStats = this.getIncidentStatistics()
    const idsMetrics = this.idsEngine.getMetrics()

    return {
      summary: {
        threatLevel: metrics.currentThreatLevel,
        activeThreats: metrics.activeCampaigns,
        eventsToday: idsMetrics.totalEvents,
        blockedAttacks: idsMetrics.blockedEvents,
        complianceScore: metrics.complianceScore
      },
      performance: {
        meanTimeToDetection: `${Math.round(metrics.meanTimeToDetection)}s`,
        meanTimeToResponse: `${Math.round(metrics.meanTimeToResponse / 60)}m`,
        falsePositiveRate: `${metrics.falsePositiveRate.toFixed(1)}%`,
        systemUptime: '99.97%'
      },
      incidents: incidentStats,
      topThreats: idsMetrics.topAttackVectors,
      geographicThreats: idsMetrics.topSourceCountries,
      trendData: this.generateTrendData()
    }
  }

  private generateTrendData() {
    const hours = 24
    const data = []
    
    for (let i = hours; i >= 0; i--) {
      const hour = new Date(Date.now() - i * 60 * 60 * 1000)
      data.push({
        hour: hour.getHours(),
        events: Math.floor(Math.random() * 50) + 10,
        blocked: Math.floor(Math.random() * 30) + 5,
        alerts: Math.floor(Math.random() * 10)
      })
    }
    
    return data
  }

  public updateAlertConfiguration(config: Partial<AlertConfiguration>): void {
    this.alertConfig = { ...this.alertConfig, ...config }
    this.emit('alert-config-updated', this.alertConfig)
  }

  public startMonitoring(): void {
    this.idsEngine.startMonitoring()
    this.emit('monitoring-started')
  }

  public stopMonitoring(): void {
    this.idsEngine.stopMonitoring()
    this.emit('monitoring-stopped')
  }

  public destroy(): void {
    this.idsEngine.destroy()
    this.removeAllListeners()
  }
}