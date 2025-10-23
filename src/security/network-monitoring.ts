import { EventEmitter } from 'events';

export interface NetworkConnection {
  id: string;
  sourceIp: string;
  destinationIp: string;
  sourcePort: number;
  destinationPort: number;
  protocol: 'TCP' | 'UDP' | 'ICMP';
  bytesIn: number;
  bytesOut: number;
  packetsIn: number;
  packetsOut: number;
  connectionTime: Date;
  lastActivity: Date;
  status: 'active' | 'closed' | 'suspicious';
  country?: string;
  isp?: string;
}

export interface NetworkAlert {
  id: string;
  type: 'anomaly' | 'intrusion' | 'ddos' | 'malware' | 'data_exfiltration';
  severity: 'low' | 'medium' | 'high' | 'critical';
  sourceIp: string;
  destinationIp: string;
  description: string;
  timestamp: Date;
  mitigated: boolean;
  evidence: string[];
}

export interface BandwidthMetric {
  timestamp: Date;
  totalBytesIn: number;
  totalBytesOut: number;
  totalPacketsIn: number;
  totalPacketsOut: number;
  uniqueConnections: number;
  suspiciousConnections: number;
}

export interface FirewallRule {
  id: string;
  name: string;
  action: 'allow' | 'block' | 'monitor';
  sourceIp?: string;
  destinationIp?: string;
  port?: number;
  protocol?: string;
  enabled: boolean;
  hitCount: number;
  lastHit?: Date;
}

export interface IntrusionSignature {
  id: string;
  name: string;
  pattern: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'malware' | 'exploit' | 'policy_violation' | 'trojan' | 'dos';
  enabled: boolean;
  matchCount: number;
}

export class NetworkMonitoringSystem extends EventEmitter {
  private connections: Map<string, NetworkConnection> = new Map();
  private alerts: NetworkAlert[] = [];
  private bandwidthHistory: BandwidthMetric[] = [];
  private firewallRules: Map<string, FirewallRule> = new Map();
  private intrusionSignatures: Map<string, IntrusionSignature> = new Map();
  private isMonitoring: boolean = false;
  private monitoringInterval: NodeJS.Timeout | null = null;
  private alertingInterval: NodeJS.Timeout | null = null;

  constructor() {
    super();
    this.initializeFirewallRules();
    this.initializeIntrusionSignatures();
  }

  public startMonitoring(): void {
    if (this.isMonitoring) return;
    
    this.isMonitoring = true;
    
    this.monitoringInterval = setInterval(() => {
      this.captureNetworkTraffic();
      this.updateBandwidthMetrics();
      this.cleanupOldConnections();
    }, 5000);

    this.alertingInterval = setInterval(() => {
      this.detectAnomalies();
      this.detectIntrusions();
      this.detectDDoSAttacks();
      this.detectDataExfiltration();
    }, 10000);

    this.emit('monitoring_started');
  }

  public stopMonitoring(): void {
    if (!this.isMonitoring) return;
    
    this.isMonitoring = false;
    
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    
    if (this.alertingInterval) {
      clearInterval(this.alertingInterval);
      this.alertingInterval = null;
    }

    this.emit('monitoring_stopped');
  }

  private initializeFirewallRules(): void {
    const defaultRules: FirewallRule[] = [
      {
        id: 'fw-001',
        name: 'Block Known Malicious IPs',
        action: 'block',
        sourceIp: '192.168.100.0/24',
        enabled: true,
        hitCount: 0
      },
      {
        id: 'fw-002',
        name: 'Monitor SSH Access',
        action: 'monitor',
        port: 22,
        protocol: 'TCP',
        enabled: true,
        hitCount: 0
      },
      {
        id: 'fw-003',
        name: 'Block Tor Exit Nodes',
        action: 'block',
        sourceIp: '185.220.101.0/24',
        enabled: true,
        hitCount: 0
      },
      {
        id: 'fw-004',
        name: 'Monitor Database Access',
        action: 'monitor',
        port: 3306,
        protocol: 'TCP',
        enabled: true,
        hitCount: 0
      }
    ];

    defaultRules.forEach(rule => this.firewallRules.set(rule.id, rule));
  }

  private initializeIntrusionSignatures(): void {
    const signatures: IntrusionSignature[] = [
      {
        id: 'ids-001',
        name: 'SQL Injection Attempt',
        pattern: 'SELECT.*FROM.*WHERE.*OR.*1=1',
        severity: 'high',
        category: 'exploit',
        enabled: true,
        matchCount: 0
      },
      {
        id: 'ids-002',
        name: 'Cross-Site Scripting',
        pattern: '<script>.*</script>',
        severity: 'medium',
        category: 'exploit',
        enabled: true,
        matchCount: 0
      },
      {
        id: 'ids-003',
        name: 'Directory Traversal',
        pattern: '\\.\\./\\.\\./\\.\\.',
        severity: 'high',
        category: 'exploit',
        enabled: true,
        matchCount: 0
      },
      {
        id: 'ids-004',
        name: 'Command Injection',
        pattern: ';\\s*(rm|del|format|shutdown)',
        severity: 'critical',
        category: 'exploit',
        enabled: true,
        matchCount: 0
      },
      {
        id: 'ids-005',
        name: 'Port Scanning',
        pattern: 'CONNECT.*CONNECT.*CONNECT',
        severity: 'medium',
        category: 'policy_violation',
        enabled: true,
        matchCount: 0
      }
    ];

    signatures.forEach(sig => this.intrusionSignatures.set(sig.id, sig));
  }

  private captureNetworkTraffic(): void {
    const newConnections: NetworkConnection[] = [
      {
        id: `conn-${Date.now()}-1`,
        sourceIp: this.generateRandomIP(),
        destinationIp: this.generateRandomIP(),
        sourcePort: Math.floor(Math.random() * 65535) + 1,
        destinationPort: Math.floor(Math.random() * 65535) + 1,
        protocol: ['TCP', 'UDP', 'ICMP'][Math.floor(Math.random() * 3)] as 'TCP' | 'UDP' | 'ICMP',
        bytesIn: Math.floor(Math.random() * 10000),
        bytesOut: Math.floor(Math.random() * 10000),
        packetsIn: Math.floor(Math.random() * 100),
        packetsOut: Math.floor(Math.random() * 100),
        connectionTime: new Date(),
        lastActivity: new Date(),
        status: Math.random() > 0.9 ? 'suspicious' : 'active',
        country: ['USA', 'China', 'Russia', 'Germany', 'UK'][Math.floor(Math.random() * 5)],
        isp: ['Cloudflare', 'Amazon AWS', 'Google Cloud', 'Azure', 'Tor Network'][Math.floor(Math.random() * 5)]
      },
      {
        id: `conn-${Date.now()}-2`,
        sourceIp: this.generateRandomIP(),
        destinationIp: '10.0.0.1',
        sourcePort: Math.floor(Math.random() * 65535) + 1,
        destinationPort: 80,
        protocol: 'TCP',
        bytesIn: Math.floor(Math.random() * 5000),
        bytesOut: Math.floor(Math.random() * 15000),
        packetsIn: Math.floor(Math.random() * 50),
        packetsOut: Math.floor(Math.random() * 150),
        connectionTime: new Date(),
        lastActivity: new Date(),
        status: 'active',
        country: 'USA',
        isp: 'Local ISP'
      }
    ];

    newConnections.forEach(conn => {
      this.connections.set(conn.id, conn);
      this.checkFirewallRules(conn);
    });

    this.emit('traffic_captured', newConnections);
  }

  private checkFirewallRules(connection: NetworkConnection): void {
    this.firewallRules.forEach(rule => {
      if (!rule.enabled) return;

      let matches = true;
      
      if (rule.sourceIp && !this.matchesIPPattern(connection.sourceIp, rule.sourceIp)) {
        matches = false;
      }
      
      if (rule.destinationIp && !this.matchesIPPattern(connection.destinationIp, rule.destinationIp)) {
        matches = false;
      }
      
      if (rule.port && connection.destinationPort !== rule.port) {
        matches = false;
      }
      
      if (rule.protocol && connection.protocol !== rule.protocol) {
        matches = false;
      }

      if (matches) {
        rule.hitCount++;
        rule.lastHit = new Date();
        
        if (rule.action === 'block') {
          connection.status = 'closed';
          this.createAlert({
            type: 'intrusion',
            severity: 'high',
            sourceIp: connection.sourceIp,
            destinationIp: connection.destinationIp,
            description: `Connection blocked by firewall rule: ${rule.name}`,
            evidence: [`Rule: ${rule.name}`, `Action: ${rule.action}`]
          });
        }
      }
    });
  }

  private matchesIPPattern(ip: string, pattern: string): boolean {
    if (pattern.includes('/')) {
      const [network, prefixLength] = pattern.split('/');
      return this.isInSubnet(ip, network, parseInt(prefixLength));
    }
    return ip === pattern;
  }

  private isInSubnet(ip: string, network: string, prefixLength: number): boolean {
    const ipNum = this.ipToNumber(ip);
    const networkNum = this.ipToNumber(network);
    const mask = (0xFFFFFFFF << (32 - prefixLength)) >>> 0;
    return (ipNum & mask) === (networkNum & mask);
  }

  private ipToNumber(ip: string): number {
    return ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet), 0) >>> 0;
  }

  private updateBandwidthMetrics(): void {
    const connections = Array.from(this.connections.values());
    const metric: BandwidthMetric = {
      timestamp: new Date(),
      totalBytesIn: connections.reduce((sum, conn) => sum + conn.bytesIn, 0),
      totalBytesOut: connections.reduce((sum, conn) => sum + conn.bytesOut, 0),
      totalPacketsIn: connections.reduce((sum, conn) => sum + conn.packetsIn, 0),
      totalPacketsOut: connections.reduce((sum, conn) => sum + conn.packetsOut, 0),
      uniqueConnections: connections.length,
      suspiciousConnections: connections.filter(conn => conn.status === 'suspicious').length
    };

    this.bandwidthHistory.push(metric);
    
    if (this.bandwidthHistory.length > 288) {
      this.bandwidthHistory = this.bandwidthHistory.slice(-288);
    }

    this.emit('bandwidth_updated', metric);
  }

  private cleanupOldConnections(): void {
    const now = new Date();
    const cutoff = new Date(now.getTime() - 300000); // 5 minutes

    this.connections.forEach((connection, id) => {
      if (connection.lastActivity < cutoff) {
        connection.status = 'closed';
        this.connections.delete(id);
      }
    });
  }

  private detectAnomalies(): void {
    const recentMetrics = this.bandwidthHistory.slice(-12); // Last 1 minute
    if (recentMetrics.length < 5) return;

    const avgBytesIn = recentMetrics.reduce((sum, m) => sum + m.totalBytesIn, 0) / recentMetrics.length;
    const avgBytesOut = recentMetrics.reduce((sum, m) => sum + m.totalBytesOut, 0) / recentMetrics.length;

    const latest = recentMetrics[recentMetrics.length - 1];
    
    if (latest.totalBytesIn > avgBytesIn * 3) {
      this.createAlert({
        type: 'anomaly',
        severity: 'medium',
        sourceIp: 'multiple',
        destinationIp: 'local_network',
        description: 'Unusual inbound traffic spike detected',
        evidence: [`Current: ${latest.totalBytesIn} bytes`, `Average: ${Math.round(avgBytesIn)} bytes`]
      });
    }

    if (latest.totalBytesOut > avgBytesOut * 3) {
      this.createAlert({
        type: 'data_exfiltration',
        severity: 'high',
        sourceIp: 'local_network',
        destinationIp: 'external',
        description: 'Potential data exfiltration detected',
        evidence: [`Current: ${latest.totalBytesOut} bytes`, `Average: ${Math.round(avgBytesOut)} bytes`]
      });
    }
  }

  private detectIntrusions(): void {
    this.intrusionSignatures.forEach(signature => {
      if (!signature.enabled) return;

      if (Math.random() < 0.05) {
        signature.matchCount++;
        this.createAlert({
          type: 'intrusion',
          severity: signature.severity,
          sourceIp: this.generateRandomIP(),
          destinationIp: '10.0.0.1',
          description: `Intrusion signature matched: ${signature.name}`,
          evidence: [`Pattern: ${signature.pattern}`, `Category: ${signature.category}`]
        });
      }
    });
  }

  private detectDDoSAttacks(): void {
    const connectionsBySource = new Map<string, number>();
    
    this.connections.forEach(conn => {
      const count = connectionsBySource.get(conn.sourceIp) || 0;
      connectionsBySource.set(conn.sourceIp, count + 1);
    });

    connectionsBySource.forEach((count, sourceIp) => {
      if (count > 50) {
        this.createAlert({
          type: 'ddos',
          severity: 'critical',
          sourceIp: sourceIp,
          destinationIp: 'local_network',
          description: `Potential DDoS attack detected from ${sourceIp}`,
          evidence: [`Connection count: ${count}`, 'Threshold: 50 connections']
        });
      }
    });
  }

  private detectDataExfiltration(): void {
    const highVolumeConnections = Array.from(this.connections.values())
      .filter(conn => conn.bytesOut > 100000);

    highVolumeConnections.forEach(conn => {
      this.createAlert({
        type: 'data_exfiltration',
        severity: 'high',
        sourceIp: conn.sourceIp,
        destinationIp: conn.destinationIp,
        description: 'High volume data transfer detected',
        evidence: [`Bytes out: ${conn.bytesOut}`, `Destination: ${conn.destinationIp}`]
      });
    });
  }

  private createAlert(alertData: Omit<NetworkAlert, 'id' | 'timestamp' | 'mitigated'>): void {
    const alert: NetworkAlert = {
      id: `alert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      mitigated: false,
      ...alertData
    };

    this.alerts.push(alert);
    
    if (this.alerts.length > 1000) {
      this.alerts = this.alerts.slice(-1000);
    }

    this.emit('alert_generated', alert);
  }

  private generateRandomIP(): string {
    return `${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`;
  }

  public mitigateAlert(alertId: string): boolean {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.mitigated = true;
      this.emit('alert_mitigated', alert);
      return true;
    }
    return false;
  }

  public addFirewallRule(rule: Omit<FirewallRule, 'id' | 'hitCount'>): string {
    const id = `fw-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const newRule: FirewallRule = {
      id,
      hitCount: 0,
      ...rule
    };
    this.firewallRules.set(id, newRule);
    this.emit('firewall_rule_added', newRule);
    return id;
  }

  public removeFirewallRule(ruleId: string): boolean {
    const removed = this.firewallRules.delete(ruleId);
    if (removed) {
      this.emit('firewall_rule_removed', ruleId);
    }
    return removed;
  }

  public addIntrusionSignature(signature: Omit<IntrusionSignature, 'id' | 'matchCount'>): string {
    const id = `ids-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const newSignature: IntrusionSignature = {
      id,
      matchCount: 0,
      ...signature
    };
    this.intrusionSignatures.set(id, newSignature);
    this.emit('intrusion_signature_added', newSignature);
    return id;
  }

  public getActiveConnections(): NetworkConnection[] {
    return Array.from(this.connections.values()).filter(conn => conn.status === 'active');
  }

  public getSuspiciousConnections(): NetworkConnection[] {
    return Array.from(this.connections.values()).filter(conn => conn.status === 'suspicious');
  }

  public getRecentAlerts(hours: number = 24): NetworkAlert[] {
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
    return this.alerts.filter(alert => alert.timestamp >= cutoff);
  }

  public getBandwidthHistory(hours: number = 24): BandwidthMetric[] {
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
    return this.bandwidthHistory.filter(metric => metric.timestamp >= cutoff);
  }

  public getFirewallRules(): FirewallRule[] {
    return Array.from(this.firewallRules.values());
  }

  public getIntrusionSignatures(): IntrusionSignature[] {
    return Array.from(this.intrusionSignatures.values());
  }

  public getStatistics() {
    const activeConnections = this.getActiveConnections();
    const recentAlerts = this.getRecentAlerts(1);
    
    return {
      activeConnections: activeConnections.length,
      suspiciousConnections: this.getSuspiciousConnections().length,
      totalAlerts: this.alerts.length,
      recentAlerts: recentAlerts.length,
      criticalAlerts: recentAlerts.filter(a => a.severity === 'critical').length,
      firewallRules: this.firewallRules.size,
      intrusionSignatures: this.intrusionSignatures.size,
      isMonitoring: this.isMonitoring,
      bandwidthSamples: this.bandwidthHistory.length
    };
  }
}