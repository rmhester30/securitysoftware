import { AISecurityEngine } from '../src/ai/ai-security-engine'
import { AdvancedEncryption } from '../src/ai/encryption/advanced-encryption'
import { BehavioralAnalyzer } from '../src/ai/analyzers/behavioral-analyzer'
import { ThreatPredictor } from '../src/ai/ml/threat-predictor'
import { AnomalyDetector } from '../src/ai/ml/anomaly-detector'
import crypto from 'crypto'

/**
 * AI Security System Performance Benchmarks
 *
 * This suite benchmarks all AI security components to validate
 * performance claims in the documentation.
 *
 * Run with: npm run benchmark:ai
 */

interface BenchmarkResult {
  name: string
  iterations: number
  totalTime: number
  averageTime: number
  minTime: number
  maxTime: number
  opsPerSecond: number
  memoryUsed: number
}

interface BenchmarkSuite {
  suiteName: string
  results: BenchmarkResult[]
  summary: {
    totalTests: number
    totalTime: number
    averageOpsPerSecond: number
    passed: number
    failed: number
  }
}

class BenchmarkRunner {
  private results: BenchmarkSuite[] = []

  async runBenchmark(
    name: string,
    fn: () => Promise<void>,
    iterations: number = 100,
    warmup: number = 10
  ): Promise<BenchmarkResult> {
    // Warmup
    console.log(`  Warming up ${name}...`)
    for (let i = 0; i < warmup; i++) {
      await fn()
    }

    // Force garbage collection if available
    if (global.gc) {
      global.gc()
    }

    const initialMemory = process.memoryUsage().heapUsed
    const times: number[] = []

    console.log(`  Running ${name} (${iterations} iterations)...`)
    const startTime = Date.now()

    for (let i = 0; i < iterations; i++) {
      const iterStart = Date.now()
      await fn()
      const iterEnd = Date.now()
      times.push(iterEnd - iterStart)

      if ((i + 1) % 10 === 0) {
        process.stdout.write(`    Progress: ${i + 1}/${iterations}\r`)
      }
    }

    const endTime = Date.now()
    const finalMemory = process.memoryUsage().heapUsed

    const totalTime = endTime - startTime
    const averageTime = totalTime / iterations
    const minTime = Math.min(...times)
    const maxTime = Math.max(...times)
    const opsPerSecond = 1000 / averageTime
    const memoryUsed = finalMemory - initialMemory

    console.log(`  ✓ ${name} completed\n`)

    return {
      name,
      iterations,
      totalTime,
      averageTime,
      minTime,
      maxTime,
      opsPerSecond,
      memoryUsed
    }
  }

  async runSuite(suiteName: string, tests: Array<{ name: string; fn: () => Promise<void>; iterations?: number }>) {
    console.log(`\n┌─────────────────────────────────────────────┐`)
    console.log(`│ ${suiteName.padEnd(43)} │`)
    console.log(`└─────────────────────────────────────────────┘\n`)

    const suiteResults: BenchmarkResult[] = []
    let passed = 0
    let failed = 0

    for (const test of tests) {
      try {
        const result = await this.runBenchmark(test.name, test.fn, test.iterations || 100)
        suiteResults.push(result)
        passed++
      } catch (error) {
        console.error(`  ✗ ${test.name} failed:`, error)
        failed++
      }
    }

    const totalTime = suiteResults.reduce((sum, r) => sum + r.totalTime, 0)
    const averageOpsPerSecond = suiteResults.reduce((sum, r) => sum + r.opsPerSecond, 0) / suiteResults.length

    this.results.push({
      suiteName,
      results: suiteResults,
      summary: {
        totalTests: tests.length,
        totalTime,
        averageOpsPerSecond,
        passed,
        failed
      }
    })
  }

  printResults() {
    console.log(`\n\n╔═══════════════════════════════════════════════════════════════════╗`)
    console.log(`║          AI SECURITY SYSTEM PERFORMANCE BENCHMARKS               ║`)
    console.log(`╚═══════════════════════════════════════════════════════════════════╝\n`)

    for (const suite of this.results) {
      console.log(`\n${suite.suiteName}`)
      console.log(`${'='.repeat(suite.suiteName.length)}\n`)

      for (const result of suite.results) {
        console.log(`${result.name}:`)
        console.log(`  Average: ${result.averageTime.toFixed(2)}ms`)
        console.log(`  Min: ${result.minTime.toFixed(2)}ms`)
        console.log(`  Max: ${result.maxTime.toFixed(2)}ms`)
        console.log(`  Ops/sec: ${result.opsPerSecond.toFixed(2)}`)
        console.log(`  Memory: ${(result.memoryUsed / 1024 / 1024).toFixed(2)}MB`)
        console.log(`  Status: ${result.averageTime < 100 ? '✓ PASS' : '⚠ WARN'} (${result.iterations} iterations)`)
        console.log()
      }

      console.log(`Suite Summary:`)
      console.log(`  Total Tests: ${suite.summary.totalTests}`)
      console.log(`  Passed: ${suite.summary.passed}`)
      console.log(`  Failed: ${suite.summary.failed}`)
      console.log(`  Total Time: ${suite.summary.totalTime.toFixed(2)}ms`)
      console.log(`  Average Ops/sec: ${suite.summary.averageOpsPerSecond.toFixed(2)}`)
      console.log()
    }

    // Overall summary
    const totalTests = this.results.reduce((sum, s) => sum + s.summary.totalTests, 0)
    const totalPassed = this.results.reduce((sum, s) => sum + s.summary.passed, 0)
    const totalFailed = this.results.reduce((sum, s) => sum + s.summary.failed, 0)
    const totalTime = this.results.reduce((sum, s) => sum + s.summary.totalTime, 0)

    console.log(`\n╔═══════════════════════════════════════════════════════════════════╗`)
    console.log(`║                        OVERALL SUMMARY                           ║`)
    console.log(`╚═══════════════════════════════════════════════════════════════════╝\n`)
    console.log(`Total Benchmarks: ${totalTests}`)
    console.log(`Passed: ${totalPassed} (${((totalPassed / totalTests) * 100).toFixed(1)}%)`)
    console.log(`Failed: ${totalFailed}`)
    console.log(`Total Execution Time: ${(totalTime / 1000).toFixed(2)}s`)
    console.log()

    // Performance targets
    console.log(`\n╔═══════════════════════════════════════════════════════════════════╗`)
    console.log(`║                     PERFORMANCE TARGETS                          ║`)
    console.log(`╚═══════════════════════════════════════════════════════════════════╝\n`)
    console.log(`Target: Event Analysis < 50ms        - ${this.checkTarget('Event Analysis', 50)}`)
    console.log(`Target: Threat Prediction < 100ms    - ${this.checkTarget('Threat Prediction', 100)}`)
    console.log(`Target: Encryption (1KB) < 10ms      - ${this.checkTarget('Encrypt 1KB', 10)}`)
    console.log(`Target: Anomaly Detection < 100ms    - ${this.checkTarget('Anomaly Detection', 100)}`)
    console.log()
  }

  private checkTarget(testName: string, targetMs: number): string {
    for (const suite of this.results) {
      const result = suite.results.find(r => r.name.includes(testName))
      if (result) {
        if (result.averageTime < targetMs) {
          return `✓ PASS (${result.averageTime.toFixed(2)}ms)`
        } else {
          return `✗ FAIL (${result.averageTime.toFixed(2)}ms)`
        }
      }
    }
    return '? NOT FOUND'
  }

  exportResults(filename: string) {
    const report = {
      timestamp: new Date().toISOString(),
      platform: process.platform,
      nodeVersion: process.version,
      cpuCount: require('os').cpus().length,
      totalMemory: require('os').totalmem(),
      results: this.results
    }

    require('fs').writeFileSync(filename, JSON.stringify(report, null, 2))
    console.log(`\nBenchmark results exported to ${filename}`)
  }
}

// Main benchmark execution
async function main() {
  const runner = new BenchmarkRunner()

  // 1. AI Security Engine Benchmarks
  let aiEngine: AISecurityEngine
  await runner.runSuite('AI Security Engine', [
    {
      name: 'AI Engine Initialization',
      fn: async () => {
        const engine = new AISecurityEngine()
        await engine.start()
        await engine.stop()
      },
      iterations: 10
    },
    {
      name: 'Event Analysis (Simple)',
      fn: async () => {
        if (!aiEngine) {
          aiEngine = new AISecurityEngine()
          await aiEngine.start()
        }
        await aiEngine.analyzeEvent({
          type: 'authentication',
          action: 'login',
          userId: 'user123',
          timestamp: Date.now()
        })
      },
      iterations: 100
    },
    {
      name: 'Event Analysis (Complex)',
      fn: async () => {
        if (!aiEngine) {
          aiEngine = new AISecurityEngine()
          await aiEngine.start()
        }
        await aiEngine.analyzeEvent({
          type: 'security',
          action: 'suspicious-activity',
          userId: 'user456',
          sourceIP: '192.168.1.100',
          location: 'New York',
          device: 'laptop',
          userAgent: 'Mozilla/5.0...',
          timestamp: Date.now()
        })
      },
      iterations: 100
    },
    {
      name: 'Threat Prediction',
      fn: async () => {
        if (!aiEngine) {
          aiEngine = new AISecurityEngine()
          await aiEngine.start()
        }
        await aiEngine.predictThreats(3600000)
      },
      iterations: 50
    },
    {
      name: 'Concurrent Event Analysis (10 events)',
      fn: async () => {
        if (!aiEngine) {
          aiEngine = new AISecurityEngine()
          await aiEngine.start()
        }
        const events = Array.from({ length: 10 }, (_, i) => ({
          type: 'test',
          action: 'concurrent',
          userId: `user${i}`,
          timestamp: Date.now()
        }))
        await Promise.all(events.map(e => aiEngine.analyzeEvent(e)))
      },
      iterations: 50
    }
  ])

  // 2. Encryption Benchmarks
  let encryption: AdvancedEncryption
  await runner.runSuite('Advanced Encryption', [
    {
      name: 'Encryption Initialization',
      fn: async () => {
        new AdvancedEncryption()
      },
      iterations: 100
    },
    {
      name: 'Encrypt 1KB',
      fn: async () => {
        if (!encryption) {
          encryption = new AdvancedEncryption()
        }
        const data = Buffer.alloc(1024)
        crypto.randomFillSync(data)
        await encryption.encrypt(data)
      },
      iterations: 100
    },
    {
      name: 'Encrypt 10KB',
      fn: async () => {
        if (!encryption) {
          encryption = new AdvancedEncryption()
        }
        const data = Buffer.alloc(10 * 1024)
        crypto.randomFillSync(data)
        await encryption.encrypt(data)
      },
      iterations: 100
    },
    {
      name: 'Encrypt 100KB',
      fn: async () => {
        if (!encryption) {
          encryption = new AdvancedEncryption()
        }
        const data = Buffer.alloc(100 * 1024)
        crypto.randomFillSync(data)
        await encryption.encrypt(data)
      },
      iterations: 50
    },
    {
      name: 'Encrypt + Decrypt 1KB',
      fn: async () => {
        if (!encryption) {
          encryption = new AdvancedEncryption()
        }
        const data = Buffer.alloc(1024)
        crypto.randomFillSync(data)
        const encrypted = await encryption.encrypt(data)
        await encryption.decrypt(encrypted)
      },
      iterations: 100
    },
    {
      name: 'Homomorphic Encryption',
      fn: async () => {
        if (!encryption) {
          encryption = new AdvancedEncryption({ enableHomomorphic: true })
        }
        await encryption.homomorphicEncrypt(12345)
      },
      iterations: 50
    },
    {
      name: 'Zero-Knowledge Proof Generation',
      fn: async () => {
        if (!encryption) {
          encryption = new AdvancedEncryption({ enableZeroKnowledge: true })
        }
        const secret = crypto.randomBytes(32)
        encryption.generateZeroKnowledgeProof(secret)
      },
      iterations: 50
    },
    {
      name: 'Quantum-Resistant Encryption 1KB',
      fn: async () => {
        const qEncryption = new AdvancedEncryption({ algorithm: 'quantum-resistant' })
        const data = Buffer.alloc(1024)
        crypto.randomFillSync(data)
        await qEncryption.encrypt(data)
      },
      iterations: 50
    }
  ])

  // 3. Behavioral Analyzer Benchmarks
  let analyzer: BehavioralAnalyzer
  await runner.runSuite('Behavioral Analyzer', [
    {
      name: 'Analyzer Initialization',
      fn: async () => {
        const a = new BehavioralAnalyzer()
        await a.initialize()
        a.start()
        a.stop()
      },
      iterations: 10
    },
    {
      name: 'Behavior Analysis (New User)',
      fn: async () => {
        if (!analyzer) {
          analyzer = new BehavioralAnalyzer()
          await analyzer.initialize()
          analyzer.start()
        }
        await analyzer.analyze({
          userId: `new-user-${Math.random()}`,
          action: 'login',
          location: 'New York',
          timestamp: Date.now()
        })
      },
      iterations: 100
    },
    {
      name: 'Behavior Analysis (Existing User)',
      fn: async () => {
        if (!analyzer) {
          analyzer = new BehavioralAnalyzer()
          await analyzer.initialize()
          analyzer.start()
        }
        await analyzer.analyze({
          userId: 'existing-user',
          action: 'login',
          location: 'New York',
          timestamp: Date.now()
        })
      },
      iterations: 100
    },
    {
      name: 'Concurrent Behavior Analysis (10 users)',
      fn: async () => {
        if (!analyzer) {
          analyzer = new BehavioralAnalyzer()
          await analyzer.initialize()
          analyzer.start()
        }
        const events = Array.from({ length: 10 }, (_, i) => ({
          userId: `concurrent-user-${i}`,
          action: 'login',
          timestamp: Date.now()
        }))
        await Promise.all(events.map(e => analyzer.analyze(e)))
      },
      iterations: 50
    }
  ])

  // 4. Threat Predictor Benchmarks
  let predictor: ThreatPredictor
  await runner.runSuite('Threat Predictor', [
    {
      name: 'Predictor Initialization',
      fn: async () => {
        const p = new ThreatPredictor()
        await p.initialize()
      },
      iterations: 10
    },
    {
      name: 'Single Event Prediction',
      fn: async () => {
        if (!predictor) {
          predictor = new ThreatPredictor()
          await predictor.initialize()
        }
        await predictor.predict({
          type: 'security',
          action: 'suspicious',
          timestamp: Date.now()
        })
      },
      iterations: 100
    },
    {
      name: 'Future Threat Prediction (10 events)',
      fn: async () => {
        if (!predictor) {
          predictor = new ThreatPredictor()
          await predictor.initialize()
        }
        const events = Array.from({ length: 10 }, (_, i) => ({
          type: 'security',
          action: 'event',
          sequence: i,
          timestamp: Date.now() - (i * 60000)
        }))
        await predictor.predictFutureThreats(events, 3600000)
      },
      iterations: 50
    },
    {
      name: 'Future Threat Prediction (100 events)',
      fn: async () => {
        if (!predictor) {
          predictor = new ThreatPredictor()
          await predictor.initialize()
        }
        const events = Array.from({ length: 100 }, (_, i) => ({
          type: 'security',
          action: 'event',
          sequence: i,
          timestamp: Date.now() - (i * 60000)
        }))
        await predictor.predictFutureThreats(events, 3600000)
      },
      iterations: 20
    }
  ])

  // 5. Anomaly Detector Benchmarks
  let detector: AnomalyDetector
  await runner.runSuite('Anomaly Detector', [
    {
      name: 'Detector Initialization',
      fn: async () => {
        const d = new AnomalyDetector()
        await d.initialize()
        d.start()
        d.stop()
      },
      iterations: 10
    },
    {
      name: 'Anomaly Detection (Simple)',
      fn: async () => {
        if (!detector) {
          detector = new AnomalyDetector()
          await detector.initialize()
          detector.start()
        }
        await detector.detect({
          type: 'network',
          action: 'connection',
          timestamp: Date.now()
        })
      },
      iterations: 100
    },
    {
      name: 'Anomaly Detection (Complex)',
      fn: async () => {
        if (!detector) {
          detector = new AnomalyDetector()
          await detector.initialize()
          detector.start()
        }
        await detector.detect({
          type: 'security',
          action: 'complex-event',
          userId: 'user123',
          sourceIP: '192.168.1.100',
          features: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          timestamp: Date.now()
        })
      },
      iterations: 100
    },
    {
      name: 'Concurrent Anomaly Detection (10 events)',
      fn: async () => {
        if (!detector) {
          detector = new AnomalyDetector()
          await detector.initialize()
          detector.start()
        }
        const events = Array.from({ length: 10 }, (_, i) => ({
          type: 'concurrent',
          action: 'test',
          value: i,
          timestamp: Date.now()
        }))
        await Promise.all(events.map(e => detector.detect(e)))
      },
      iterations: 50
    }
  ])

  // Print and export results
  runner.printResults()
  runner.exportResults('benchmark-results.json')

  // Cleanup
  if (aiEngine) await aiEngine.stop()
  if (analyzer) analyzer.stop()
  if (detector) detector.stop()

  console.log('\n✓ All benchmarks completed!\n')
}

// Run benchmarks
if (require.main === module) {
  main().catch(console.error)
}

export { BenchmarkRunner, main }