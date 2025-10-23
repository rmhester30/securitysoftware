import { EventEmitter } from 'events';
import { EndpointManagementSystem } from './endpoint-management';
import { PatchManagementSystem } from './patch-management';
import { EndpointSecuritySystem } from './endpoint-security';
import { NetworkMonitoringSystem } from './network-monitoring';

export interface DashboardMetrics {
  timestamp: Date;
  endpoints: {
    total: number;
    online: number;
    critical: number;
    compliant: number;
  };
  patches: {
    available: number;
    pending: number;
    failed: number;
    upToDate: number;
  };
  security: {
    activeThreats: number;
    quarantinedFiles: number;
    behaviorAlerts: number;
    securityScore: number;
  };
  network: {
    activeConnections: number;
    suspiciousConnections: number;
    criticalAlerts: number;
    bandwidthUtilization: number;
  };
  overallRiskScore: number;
  complianceScore: number;
}

export interface SecurityIncident {
  id: string;
  type: 'endpoint' | 'network' | 'patch' | 'compliance';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  affectedSystems: string[];
  timestamp: Date;
  status: 'open' | 'investigating' | 'resolved' | 'closed';
  assignedTo?: string;
  resolutionTime?: Date;
  tags: string[];
}

export interface ComplianceReport {
  framework: string;
  overallScore: number;
  controls: {
    id: string;
    name: string;
    status: 'compliant' | 'non_compliant' | 'partial';
    score: number;
    lastAssessed: Date;
    findings: string[];
  }[];
  lastUpdated: Date;
}

export class SecurityDashboard extends EventEmitter {
  private endpointManagement: EndpointManagementSystem;
  private patchManagement: PatchManagementSystem;
  private endpointSecurity: EndpointSecuritySystem;
  private networkMonitoring: NetworkMonitoringSystem;
  
  private metricsHistory: DashboardMetrics[] = [];
  private incidents: SecurityIncident[] = [];
  private complianceReports: Map<string, ComplianceReport> = new Map();
  private updateInterval: NodeJS.Timeout | null = null;
  private isRunning: boolean = false;

  constructor() {
    super();
    this.endpointManagement = new EndpointManagementSystem();
    this.patchManagement = new PatchManagementSystem();
    this.endpointSecurity = new EndpointSecuritySystem();
    this.networkMonitoring = new NetworkMonitoringSystem();
    
    this.setupEventListeners();
    this.initializeComplianceFrameworks();
  }

  public async start(): Promise<void> {
    if (this.isRunning) return;
    
    this.isRunning = true;
    
    await this.endpointManagement.startDiscovery();
    this.patchManagement.startAutomaticScanning();
    this.endpointSecurity.startMonitoring();
    this.networkMonitoring.startMonitoring();
    
    this.updateInterval = setInterval(() => {
      this.updateMetrics();
      this.checkForIncidents();
      this.updateComplianceScores();
    }, 30000); // Update every 30 seconds
    
    this.emit('dashboard_started');
  }

  public async stop(): Promise<void> {
    if (!this.isRunning) return;
    
    this.isRunning = false;
    
    this.endpointManagement.stopDiscovery();
    this.patchManagement.stopAutomaticScanning();
    this.endpointSecurity.stopMonitoring();
    this.networkMonitoring.stopMonitoring();
    
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
    
    this.emit('dashboard_stopped');
  }

  private setupEventListeners(): void {
    this.endpointSecurity.on('threat_detected', (threat) => {
      this.createIncident({
        type: 'endpoint',
        severity: threat.severity as 'low' | 'medium' | 'high' | 'critical',
        title: `Security Threat Detected: ${threat.type}`,
        description: threat.description,
        affectedSystems: [threat.deviceId],
        tags: ['threat_detection', threat.type, 'automated']
      });
    });

    this.networkMonitoring.on('alert_generated', (alert) => {
      this.createIncident({
        type: 'network',
        severity: alert.severity,
        title: `Network Alert: ${alert.type}`,
        description: alert.description,
        affectedSystems: [alert.sourceIp, alert.destinationIp],
        tags: ['network_security', alert.type, 'automated']
      });
    });

    this.patchManagement.on('patch_failed', (failureData) => {
      this.createIncident({
        type: 'patch',
        severity: 'medium',
        title: `Patch Installation Failed`,
        description: `Failed to install patch on device ${failureData.deviceId}`,
        affectedSystems: [failureData.deviceId],
        tags: ['patch_management', 'failure', 'automated']
      });
    });

    this.endpointManagement.on('device_discovered', (device) => {
      if (device.riskLevel === 'critical') {
        this.createIncident({
          type: 'endpoint',
          severity: 'high',
          title: 'Critical Risk Device Discovered',
          description: `Device ${device.name} discovered with critical risk level`,
          affectedSystems: [device.id],
          tags: ['device_discovery', 'critical_risk', 'automated']
        });
      }
    });
  }

  private initializeComplianceFrameworks(): void {
    const frameworks = ['ISO 27001', 'NIST CSF', 'SOC 2', 'PCI DSS'];
    
    frameworks.forEach(framework => {
      const report: ComplianceReport = {
        framework,
        overallScore: Math.floor(Math.random() * 30) + 70, // 70-100%
        controls: this.generateComplianceControls(framework),
        lastUpdated: new Date()
      };
      this.complianceReports.set(framework, report);
    });
  }

  private generateComplianceControls(framework: string): ComplianceReport['controls'] {
    const controlTemplates = {
      'ISO 27001': [
        { id: 'A.5.1.1', name: 'Information Security Policies' },
        { id: 'A.6.1.1', name: 'Information Security Roles and Responsibilities' },
        { id: 'A.8.1.1', name: 'Inventory of Assets' },
        { id: 'A.12.1.1', name: 'Documented Operating Procedures' },
        { id: 'A.16.1.1', name: 'Incident Management Responsibilities' }
      ],
      'NIST CSF': [
        { id: 'ID.AM-1', name: 'Physical devices and systems inventory' },
        { id: 'PR.AC-1', name: 'Identity and credential management' },
        { id: 'DE.AE-1', name: 'Baseline network operations' },
        { id: 'RS.RP-1', name: 'Response plan execution' },
        { id: 'RC.RP-1', name: 'Recovery plan execution' }
      ],
      'SOC 2': [
        { id: 'CC1.1', name: 'Control Environment' },
        { id: 'CC2.1', name: 'Communication and Information' },
        { id: 'CC3.1', name: 'Risk Assessment' },
        { id: 'CC4.1', name: 'Monitoring Activities' },
        { id: 'CC5.1', name: 'Control Activities' }
      ],
      'PCI DSS': [
        { id: 'Req 1', name: 'Install and maintain firewall configuration' },
        { id: 'Req 2', name: 'Remove default passwords and security parameters' },
        { id: 'Req 3', name: 'Protect stored cardholder data' },
        { id: 'Req 4', name: 'Encrypt transmission of cardholder data' },
        { id: 'Req 5', name: 'Protect systems against malware' }
      ]
    };

    const templates = controlTemplates[framework as keyof typeof controlTemplates] || [];
    
    return templates.map(template => ({
      ...template,
      status: ['compliant', 'non_compliant', 'partial'][Math.floor(Math.random() * 3)] as 'compliant' | 'non_compliant' | 'partial',
      score: Math.floor(Math.random() * 40) + 60, // 60-100%
      lastAssessed: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000), // Last 30 days
      findings: Math.random() > 0.7 ? [`Finding for ${template.name}`] : []
    }));
  }

  private updateMetrics(): void {
    const endpointStats = this.endpointManagement.getStatistics();
    const patchStats = this.patchManagement.getStatistics();
    const securityStats = this.endpointSecurity.getStatistics();
    const networkStats = this.networkMonitoring.getStatistics();

    const metrics: DashboardMetrics = {
      timestamp: new Date(),
      endpoints: {
        total: endpointStats.totalEndpoints,
        online: endpointStats.onlineEndpoints,
        critical: endpointStats.highRiskEndpoints,
        compliant: endpointStats.totalEndpoints - endpointStats.unprotectedEndpoints
      },
      patches: {
        available: patchStats.totalPatches,
        pending: patchStats.pendingDeployments,
        failed: patchStats.failedDeployments,
        upToDate: patchStats.completedDeployments
      },
      security: {
        activeThreats: securityStats.criticalEvents,
        quarantinedFiles: securityStats.highSeverityEvents,
        behaviorAlerts: securityStats.openEvents,
        securityScore: this.calculateSecurityScore()
      },
      network: {
        activeConnections: networkStats.activeConnections,
        suspiciousConnections: networkStats.suspiciousConnections,
        criticalAlerts: networkStats.criticalAlerts,
        bandwidthUtilization: Math.floor(Math.random() * 40) + 30 // 30-70%
      },
      overallRiskScore: this.calculateOverallRiskScore(),
      complianceScore: this.calculateOverallComplianceScore()
    };

    this.metricsHistory.push(metrics);
    
    if (this.metricsHistory.length > 1440) { // Keep 24 hours of data (30-second intervals)
      this.metricsHistory = this.metricsHistory.slice(-1440);
    }

    this.emit('metrics_updated', metrics);
  }

  private checkForIncidents(): void {
    const openIncidents = this.incidents.filter(inc => inc.status === 'open');
    
    openIncidents.forEach(incident => {
      if (Math.random() < 0.1) { // 10% chance per update cycle
        incident.status = 'investigating';
        this.emit('incident_updated', incident);
      } else if (Math.random() < 0.05) { // 5% chance to resolve
        incident.status = 'resolved';
        incident.resolutionTime = new Date();
        this.emit('incident_resolved', incident);
      }
    });
  }

  private updateComplianceScores(): void {
    this.complianceReports.forEach((report, _framework) => {
      report.controls.forEach(control => {
        if (Math.random() < 0.02) { // 2% chance to update status
          control.status = ['compliant', 'non_compliant', 'partial'][Math.floor(Math.random() * 3)] as 'compliant' | 'non_compliant' | 'partial';
          control.lastAssessed = new Date();
        }
      });
      
      report.overallScore = Math.round(
        report.controls.reduce((sum, control) => sum + control.score, 0) / report.controls.length
      );
      report.lastUpdated = new Date();
    });
  }

  private calculateSecurityScore(): number {
    const securityStats = this.endpointSecurity.getStatistics();
    const networkStats = this.networkMonitoring.getStatistics();
    
    let score = 100;
    
    score -= securityStats.criticalEvents * 10;
    score -= networkStats.criticalAlerts * 15;
    score -= networkStats.suspiciousConnections * 2;
    
    return Math.max(0, Math.min(100, score));
  }

  private calculateOverallRiskScore(): number {
    const endpointStats = this.endpointManagement.getStatistics();
    const securityStats = this.endpointSecurity.getStatistics();
    const networkStats = this.networkMonitoring.getStatistics();
    
    let riskScore = 0;
    
    riskScore += endpointStats.highRiskEndpoints * 20;
    riskScore += securityStats.criticalEvents * 15;
    riskScore += networkStats.criticalAlerts * 10;
    riskScore += this.incidents.filter(inc => inc.status === 'open' && inc.severity === 'critical').length * 25;
    
    return Math.min(100, riskScore);
  }

  private calculateOverallComplianceScore(): number {
    const scores = Array.from(this.complianceReports.values()).map(report => report.overallScore);
    return scores.length > 0 ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : 0;
  }

  private createIncident(incidentData: Omit<SecurityIncident, 'id' | 'timestamp' | 'status'>): void {
    const incident: SecurityIncident = {
      id: `inc-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      timestamp: new Date(),
      status: 'open',
      ...incidentData
    };

    this.incidents.push(incident);
    
    if (this.incidents.length > 10000) {
      this.incidents = this.incidents.slice(-10000);
    }

    this.emit('incident_created', incident);
  }

  public resolveIncident(incidentId: string, assignedTo?: string): boolean {
    const incident = this.incidents.find(inc => inc.id === incidentId);
    if (incident) {
      incident.status = 'resolved';
      incident.resolutionTime = new Date();
      if (assignedTo) incident.assignedTo = assignedTo;
      this.emit('incident_resolved', incident);
      return true;
    }
    return false;
  }

  public assignIncident(incidentId: string, assignedTo: string): boolean {
    const incident = this.incidents.find(inc => inc.id === incidentId);
    if (incident) {
      incident.assignedTo = assignedTo;
      incident.status = 'investigating';
      this.emit('incident_assigned', incident);
      return true;
    }
    return false;
  }

  public getCurrentMetrics(): DashboardMetrics | null {
    return this.metricsHistory.length > 0 ? this.metricsHistory[this.metricsHistory.length - 1] : null;
  }

  public getMetricsHistory(hours: number = 24): DashboardMetrics[] {
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
    return this.metricsHistory.filter(metric => metric.timestamp >= cutoff);
  }

  public getIncidents(status?: SecurityIncident['status']): SecurityIncident[] {
    return status ? this.incidents.filter(inc => inc.status === status) : this.incidents;
  }

  public getComplianceReports(): ComplianceReport[] {
    return Array.from(this.complianceReports.values());
  }

  public getComplianceReport(framework: string): ComplianceReport | undefined {
    return this.complianceReports.get(framework);
  }

  public exportSecurityReport(): any {
    const currentMetrics = this.getCurrentMetrics();
    const openIncidents = this.getIncidents('open');
    const complianceReports = this.getComplianceReports();

    return {
      reportDate: new Date(),
      executiveSummary: {
        overallRiskScore: currentMetrics?.overallRiskScore || 0,
        complianceScore: currentMetrics?.complianceScore || 0,
        openIncidents: openIncidents.length,
        criticalIncidents: openIncidents.filter(inc => inc.severity === 'critical').length
      },
      endpoints: currentMetrics?.endpoints,
      security: currentMetrics?.security,
      network: currentMetrics?.network,
      compliance: complianceReports,
      incidents: openIncidents,
      recommendations: this.generateRecommendations()
    };
  }

  private generateRecommendations(): string[] {
    const recommendations: string[] = [];
    const currentMetrics = this.getCurrentMetrics();
    
    if (!currentMetrics) return recommendations;

    if (currentMetrics.security.activeThreats > 0) {
      recommendations.push('Immediate action required: Active security threats detected');
    }
    
    if (currentMetrics.overallRiskScore > 70) {
      recommendations.push('High risk environment detected - review security controls');
    }
    
    if (currentMetrics.endpoints.critical > 0) {
      recommendations.push('Critical endpoints require immediate attention');
    }
    
    if (currentMetrics.patches.failed > 5) {
      recommendations.push('Review patch deployment process - multiple failures detected');
    }
    
    if (currentMetrics.complianceScore < 80) {
      recommendations.push('Compliance score below threshold - address control gaps');
    }

    return recommendations;
  }

  public getSystemStatistics() {
    return {
      isRunning: this.isRunning,
      metricsHistorySize: this.metricsHistory.length,
      totalIncidents: this.incidents.length,
      complianceFrameworks: this.complianceReports.size,
      lastUpdate: this.metricsHistory.length > 0 ? this.metricsHistory[this.metricsHistory.length - 1].timestamp : null
    };
  }
}