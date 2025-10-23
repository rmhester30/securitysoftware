import { AISecurityEngine } from '../src/ai/ai-security-engine'
import { BehavioralAnalyzer } from '../src/ai/analyzers/behavioral-analyzer'
import { ThreatPredictor } from '../src/ai/ml/threat-predictor'
import { AnomalyDetector } from '../src/ai/ml/anomaly-detector'

/**
 * AI Security System Accuracy Benchmarks
 *
 * This suite measures the accuracy of AI components to validate
 * detection and prediction capabilities.
 *
 * Run with: npm run benchmark:accuracy
 */

interface AccuracyResult {
  name: string
  truePositives: number
  trueNegatives: number
  falsePositives: number
  falseNegatives: number
  accuracy: number
  precision: number
  recall: number
  f1Score: number
  specificity: number
}

interface AccuracySuite {
  suiteName: string
  results: AccuracyResult[]
  summary: {
    totalTests: number
    averageAccuracy: number
    averagePrecision: number
    averageRecall: number
    averageF1Score: number
  }
}

class AccuracyBenchmarkRunner {
  private results: AccuracySuite[] = []

  calculateMetrics(
    truePositives: number,
    trueNegatives: number,
    falsePositives: number,
    falseNegatives: number
  ): Omit<AccuracyResult, 'name'> {
    const total = truePositives + trueNegatives + falsePositives + falseNegatives
    const accuracy = (truePositives + trueNegatives) / total
    const precision = truePositives / (truePositives + falsePositives) || 0
    const recall = truePositives / (truePositives + falseNegatives) || 0
    const f1Score = (2 * precision * recall) / (precision + recall) || 0
    const specificity = trueNegatives / (trueNegatives + falsePositives) || 0

    return {
      truePositives,
      trueNegatives,
      falsePositives,
      falseNegatives,
      accuracy,
      precision,
      recall,
      f1Score,
      specificity
    }
  }

  async runAccuracyTest(
    name: string,
    testFn: () => Promise<{ truePositives: number; trueNegatives: number; falsePositives: number; falseNegatives: number }>
  ): Promise<AccuracyResult> {
    console.log(`  Running ${name}...`)

    const confusion = await testFn()
    const metrics = this.calculateMetrics(
      confusion.truePositives,
      confusion.trueNegatives,
      confusion.falsePositives,
      confusion.falseNegatives
    )

    console.log(`  ✓ ${name} completed`)
    console.log(`    Accuracy: ${(metrics.accuracy * 100).toFixed(2)}%`)
    console.log(`    Precision: ${(metrics.precision * 100).toFixed(2)}%`)
    console.log(`    Recall: ${(metrics.recall * 100).toFixed(2)}%\n`)

    return {
      name,
      ...metrics
    }
  }

  async runSuite(
    suiteName: string,
    tests: Array<{
      name: string
      fn: () => Promise<{ truePositives: number; trueNegatives: number; falsePositives: number; falseNegatives: number }>
    }>
  ) {
    console.log(`\n┌─────────────────────────────────────────────┐`)
    console.log(`│ ${suiteName.padEnd(43)} │`)
    console.log(`└─────────────────────────────────────────────┘\n`)

    const suiteResults: AccuracyResult[] = []

    for (const test of tests) {
      try {
        const result = await this.runAccuracyTest(test.name, test.fn)
        suiteResults.push(result)
      } catch (error) {
        console.error(`  ✗ ${test.name} failed:`, error)
      }
    }

    const averageAccuracy = suiteResults.reduce((sum, r) => sum + r.accuracy, 0) / suiteResults.length
    const averagePrecision = suiteResults.reduce((sum, r) => sum + r.precision, 0) / suiteResults.length
    const averageRecall = suiteResults.reduce((sum, r) => sum + r.recall, 0) / suiteResults.length
    const averageF1Score = suiteResults.reduce((sum, r) => sum + r.f1Score, 0) / suiteResults.length

    this.results.push({
      suiteName,
      results: suiteResults,
      summary: {
        totalTests: tests.length,
        averageAccuracy,
        averagePrecision,
        averageRecall,
        averageF1Score
      }
    })
  }

  printResults() {
    console.log(`\n\n╔═══════════════════════════════════════════════════════════════════╗`)
    console.log(`║          AI SECURITY SYSTEM ACCURACY BENCHMARKS                  ║`)
    console.log(`╚═══════════════════════════════════════════════════════════════════╝\n`)

    for (const suite of this.results) {
      console.log(`\n${suite.suiteName}`)
      console.log(`${'='.repeat(suite.suiteName.length)}\n`)

      for (const result of suite.results) {
        console.log(`${result.name}:`)
        console.log(`  Confusion Matrix:`)
        console.log(`    TP: ${result.truePositives.toString().padEnd(5)} FP: ${result.falsePositives}`)
        console.log(`    FN: ${result.falseNegatives.toString().padEnd(5)} TN: ${result.trueNegatives}`)
        console.log(`  Metrics:`)
        console.log(`    Accuracy:    ${(result.accuracy * 100).toFixed(2)}%`)
        console.log(`    Precision:   ${(result.precision * 100).toFixed(2)}%`)
        console.log(`    Recall:      ${(result.recall * 100).toFixed(2)}%`)
        console.log(`    F1 Score:    ${(result.f1Score * 100).toFixed(2)}%`)
        console.log(`    Specificity: ${(result.specificity * 100).toFixed(2)}%`)
        console.log(`  Status: ${result.accuracy >= 0.95 ? '✓ EXCELLENT' : result.accuracy >= 0.90 ? '✓ GOOD' : result.accuracy >= 0.80 ? '⚠ ACCEPTABLE' : '✗ NEEDS IMPROVEMENT'}`)
        console.log()
      }

      console.log(`Suite Summary:`)
      console.log(`  Average Accuracy:  ${(suite.summary.averageAccuracy * 100).toFixed(2)}%`)
      console.log(`  Average Precision: ${(suite.summary.averagePrecision * 100).toFixed(2)}%`)
      console.log(`  Average Recall:    ${(suite.summary.averageRecall * 100).toFixed(2)}%`)
      console.log(`  Average F1 Score:  ${(suite.summary.averageF1Score * 100).toFixed(2)}%`)
      console.log()
    }

    // Overall summary
    const overallAccuracy = this.results.reduce((sum, s) => sum + s.summary.averageAccuracy, 0) / this.results.length
    const overallPrecision = this.results.reduce((sum, s) => sum + s.summary.averagePrecision, 0) / this.results.length
    const overallRecall = this.results.reduce((sum, s) => sum + s.summary.averageRecall, 0) / this.results.length
    const overallF1 = this.results.reduce((sum, s) => sum + s.summary.averageF1Score, 0) / this.results.length

    console.log(`\n╔═══════════════════════════════════════════════════════════════════╗`)
    console.log(`║                        OVERALL METRICS                           ║`)
    console.log(`╚═══════════════════════════════════════════════════════════════════╝\n`)
    console.log(`Overall Accuracy:  ${(overallAccuracy * 100).toFixed(2)}%`)
    console.log(`Overall Precision: ${(overallPrecision * 100).toFixed(2)}%`)
    console.log(`Overall Recall:    ${(overallRecall * 100).toFixed(2)}%`)
    console.log(`Overall F1 Score:  ${(overallF1 * 100).toFixed(2)}%`)
    console.log()

    // Target validation
    console.log(`\n╔═══════════════════════════════════════════════════════════════════╗`)
    console.log(`║                      ACCURACY TARGETS                            ║`)
    console.log(`╚═══════════════════════════════════════════════════════════════════╝\n`)
    console.log(`Target: Threat Detection > 98%  - ${overallAccuracy >= 0.98 ? '✓ PASS' : overallAccuracy >= 0.95 ? '⚠ CLOSE' : '✗ FAIL'} (${(overallAccuracy * 100).toFixed(2)}%)`)
    console.log(`Target: Precision > 95%         - ${overallPrecision >= 0.95 ? '✓ PASS' : overallPrecision >= 0.90 ? '⚠ CLOSE' : '✗ FAIL'} (${(overallPrecision * 100).toFixed(2)}%)`)
    console.log(`Target: Recall > 95%            - ${overallRecall >= 0.95 ? '✓ PASS' : overallRecall >= 0.90 ? '⚠ CLOSE' : '✗ FAIL'} (${(overallRecall * 100).toFixed(2)}%)`)
    console.log(`Target: False Positive < 2%     - ${this.checkFPR()}`)
    console.log()
  }

  private checkFPR(): string {
    let totalFP = 0
    let totalTN = 0

    for (const suite of this.results) {
      for (const result of suite.results) {
        totalFP += result.falsePositives
        totalTN += result.trueNegatives
      }
    }

    const fpr = totalFP / (totalFP + totalTN)
    if (fpr < 0.02) {
      return `✓ PASS (${(fpr * 100).toFixed(2)}%)`
    } else if (fpr < 0.05) {
      return `⚠ ACCEPTABLE (${(fpr * 100).toFixed(2)}%)`
    } else {
      return `✗ FAIL (${(fpr * 100).toFixed(2)}%)`
    }
  }

  exportResults(filename: string) {
    const report = {
      timestamp: new Date().toISOString(),
      platform: process.platform,
      nodeVersion: process.version,
      results: this.results
    }

    require('fs').writeFileSync(filename, JSON.stringify(report, null, 2))
    console.log(`\nAccuracy results exported to ${filename}`)
  }
}

// Main accuracy benchmark execution
async function main() {
  const runner = new AccuracyBenchmarkRunner()

  // 1. Anomaly Detection Accuracy
  await runner.runSuite('Anomaly Detection Accuracy', [
    {
      name: 'Known Anomaly Detection',
      fn: async () => {
        const detector = new AnomalyDetector()
        await detector.initialize()
        detector.start()

        let tp = 0,
          tn = 0,
          fp = 0,
          fn = 0

        // Train with normal data
        const normalData = Array.from({ length: 200 }, (_, i) => ({
          type: 'normal',
          value: 50 + Math.random() * 10,
          action: 'regular-activity',
          timestamp: Date.now() - (i * 1000)
        }))

        for (const event of normalData) {
          await detector.detect(event)
        }

        // Test with normal events (should have low score)
        for (let i = 0; i < 50; i++) {
          const score = await detector.detect({
            type: 'normal',
            value: 50 + Math.random() * 10,
            action: 'regular-activity',
            timestamp: Date.now()
          })

          if (score < 0.7) tn++ // Correctly identified as normal
          else fp++ // Incorrectly flagged as anomaly
        }

        // Test with anomalous events (should have high score)
        for (let i = 0; i < 50; i++) {
          const score = await detector.detect({
            type: 'anomaly',
            value: 500 + Math.random() * 100,
            action: 'suspicious-activity',
            timestamp: Date.now()
          })

          if (score >= 0.7) tp++ // Correctly identified as anomaly
          else fn++ // Missed anomaly
        }

        detector.stop()
        return { truePositives: tp, trueNegatives: tn, falsePositives: fp, falseNegatives: fn }
      }
    },
    {
      name: 'Pattern-based Anomaly Detection',
      fn: async () => {
        const detector = new AnomalyDetector()
        await detector.initialize()
        detector.start()

        let tp = 0,
          tn = 0,
          fp = 0,
          fn = 0

        // Create pattern A (normal)
        for (let i = 0; i < 100; i++) {
          await detector.detect({
            type: 'pattern',
            a: 1,
            b: 2,
            c: 3,
            timestamp: Date.now() - (i * 1000)
          })
        }

        // Test pattern A (should be normal)
        for (let i = 0; i < 30; i++) {
          const score = await detector.detect({
            type: 'pattern',
            a: 1 + Math.random() * 0.1,
            b: 2 + Math.random() * 0.1,
            c: 3 + Math.random() * 0.1,
            timestamp: Date.now()
          })

          if (score < 0.7) tn++
          else fp++
        }

        // Test pattern B (should be anomaly)
        for (let i = 0; i < 30; i++) {
          const score = await detector.detect({
            type: 'pattern',
            a: 100,
            b: 200,
            c: 300,
            timestamp: Date.now()
          })

          if (score >= 0.7) tp++
          else fn++
        }

        detector.stop()
        return { truePositives: tp, trueNegatives: tn, falsePositives: fp, falseNegatives: fn }
      }
    }
  ])

  // 2. Threat Prediction Accuracy
  await runner.runSuite('Threat Prediction Accuracy', [
    {
      name: 'Ransomware Detection',
      fn: async () => {
        const predictor = new ThreatPredictor()
        await predictor.initialize()

        let tp = 0,
          tn = 0,
          fp = 0,
          fn = 0

        // Ransomware indicators (should detect)
        const ransomwareEvents = [
          { type: 'file', action: 'mass-encryption', filesModified: 1000, timestamp: Date.now() },
          { type: 'file', action: 'backup-deletion', timestamp: Date.now() },
          { type: 'file', action: 'encryption-detected', encryptionType: 'asymmetric', timestamp: Date.now() },
          { type: 'network', action: 'tor-connection', timestamp: Date.now() },
          { type: 'file', action: 'ransom-note-creation', timestamp: Date.now() }
        ]

        for (const event of ransomwareEvents) {
          const prediction = await predictor.predict(event)
          if (prediction.category.toLowerCase().includes('ransomware') && prediction.confidence > 0.7) {
            tp++
          } else {
            fn++
          }
        }

        // Normal file operations (should not detect)
        const normalEvents = [
          { type: 'file', action: 'open', filename: 'document.docx', timestamp: Date.now() },
          { type: 'file', action: 'save', filename: 'spreadsheet.xlsx', timestamp: Date.now() },
          { type: 'file', action: 'read', filename: 'readme.txt', timestamp: Date.now() }
        ]

        for (const event of normalEvents) {
          const prediction = await predictor.predict(event)
          if (prediction.category.toLowerCase().includes('ransomware') && prediction.confidence > 0.7) {
            fp++
          } else {
            tn++
          }
        }

        return { truePositives: tp, trueNegatives: tn, falsePositives: fp, falseNegatives: fn }
      }
    },
    {
      name: 'Data Exfiltration Detection',
      fn: async () => {
        const predictor = new ThreatPredictor()
        await predictor.initialize()

        let tp = 0,
          tn = 0,
          fp = 0,
          fn = 0

        // Exfiltration indicators (should detect)
        const exfiltrationEvents = [
          { type: 'network', action: 'large-upload', dataSize: 10000000000, destination: 'external', timestamp: Date.now() },
          { type: 'file', action: 'archive-creation', size: 5000000000, timestamp: Date.now() },
          { type: 'network', action: 'dns-tunneling', timestamp: Date.now() },
          { type: 'file', action: 'bulk-read', filesAccessed: 5000, timestamp: Date.now() }
        ]

        for (const event of exfiltrationEvents) {
          const prediction = await predictor.predict(event)
          if (prediction.category.toLowerCase().includes('exfiltration') && prediction.confidence > 0.6) {
            tp++
          } else {
            fn++
          }
        }

        // Normal network activity (should not detect)
        const normalEvents = [
          { type: 'network', action: 'email-send', dataSize: 5000, timestamp: Date.now() },
          { type: 'network', action: 'web-browse', url: 'https://google.com', timestamp: Date.now() },
          { type: 'file', action: 'download', size: 1000000, timestamp: Date.now() }
        ]

        for (const event of normalEvents) {
          const prediction = await predictor.predict(event)
          if (prediction.category.toLowerCase().includes('exfiltration') && prediction.confidence > 0.6) {
            fp++
          } else {
            tn++
          }
        }

        return { truePositives: tp, trueNegatives: tn, falsePositives: fp, falseNegatives: fn }
      }
    }
  ])

  // 3. Behavioral Analysis Accuracy
  await runner.runSuite('Behavioral Analysis Accuracy', [
    {
      name: 'Anomalous Behavior Detection',
      fn: async () => {
        const analyzer = new BehavioralAnalyzer()
        await analyzer.initialize()
        analyzer.start()

        let tp = 0,
          tn = 0,
          fp = 0,
          fn = 0

        // Establish normal pattern for user
        const userId = 'test-user'
        for (let i = 0; i < 50; i++) {
          await analyzer.analyze({
            userId,
            action: 'login',
            location: 'New York',
            device: 'laptop',
            timestamp: Date.now() - (i * 86400000) // Daily
          })
        }

        // Test normal behavior (should have low risk)
        for (let i = 0; i < 20; i++) {
          const score = await analyzer.analyze({
            userId,
            action: 'login',
            location: 'New York',
            device: 'laptop',
            timestamp: Date.now()
          })

          if (score < 0.5) tn++
          else fp++
        }

        // Test anomalous behavior (should have high risk)
        const anomalousTests = [
          { userId, action: 'login', location: 'Russia', device: 'unknown', timestamp: Date.now() },
          { userId, action: 'login', location: 'North Korea', device: 'laptop', timestamp: Date.now() },
          { userId, action: 'mass-download', filesAccessed: 5000, location: 'New York', timestamp: Date.now() }
        ]

        for (const test of anomalousTests) {
          const score = await analyzer.analyze(test)

          if (score >= 0.5) tp++
          else fn++
        }

        analyzer.stop()
        return { truePositives: tp, trueNegatives: tn, falsePositives: fp, falseNegatives: fn }
      }
    },
    {
      name: 'Impossible Travel Detection',
      fn: async () => {
        const analyzer = new BehavioralAnalyzer()
        await analyzer.initialize()
        analyzer.start()

        let tp = 0,
          tn = 0,
          fp = 0,
          fn = 0

        const userId = 'travel-user'

        // Login from New York
        await analyzer.analyze({
          userId,
          action: 'login',
          location: 'New York, US',
          timestamp: Date.now() - 3600000
        })

        // Possible travel scenarios (should be normal)
        const possibleTravel = [
          { userId, action: 'login', location: 'New York, US', timestamp: Date.now() }, // Same location
          { userId, action: 'login', location: 'Boston, US', timestamp: Date.now() + 86400000 } // Next day
        ]

        for (const test of possibleTravel) {
          const score = await analyzer.analyze(test)
          if (score < 0.7) tn++
          else fp++
        }

        // Impossible travel scenarios (should be anomalous)
        const impossibleTravel = [
          { userId, action: 'login', location: 'Tokyo, Japan', timestamp: Date.now() }, // 1 hour later, different continent
          { userId, action: 'login', location: 'Sydney, Australia', timestamp: Date.now() + 7200000 } // 2 hours later
        ]

        for (const test of impossibleTravel) {
          const score = await analyzer.analyze(test)
          if (score >= 0.7) tp++
          else fn++
        }

        analyzer.stop()
        return { truePositives: tp, trueNegatives: tn, falsePositives: fp, falseNegatives: fn }
      }
    }
  ])

  // Print and export results
  runner.printResults()
  runner.exportResults('accuracy-results.json')

  console.log('\n✓ All accuracy benchmarks completed!\n')
}

// Run accuracy benchmarks
if (require.main === module) {
  main().catch(console.error)
}

export { AccuracyBenchmarkRunner, main }