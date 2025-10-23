# AI Security System Benchmarks

This directory contains comprehensive performance and accuracy benchmarks for the AI Security System.

## Overview

The benchmark suite includes:

1. **Performance Benchmarks** (`ai-benchmarks.ts`) - Measures speed and resource usage
2. **Accuracy Benchmarks** (`accuracy-benchmarks.ts`) - Measures detection accuracy and false positive rates

## Running Benchmarks

### Performance Benchmarks

Measures execution speed, throughput, and memory usage:

```bash
npm run benchmark:ai
```

This will test:
- AI Security Engine initialization and event analysis
- Advanced Encryption (standard, quantum-resistant, homomorphic)
- Behavioral Analyzer performance
- Threat Predictor speed
- Anomaly Detector throughput

**Expected Results:**
- Event Analysis: <50ms average
- Threat Prediction: <100ms average
- Encryption (1KB): <10ms
- Anomaly Detection: <100ms

### Accuracy Benchmarks

Measures detection accuracy, precision, recall, and F1 scores:

```bash
npm run benchmark:accuracy
```

This will test:
- Anomaly detection accuracy
- Threat prediction accuracy (ransomware, exfiltration, etc.)
- Behavioral analysis accuracy
- False positive rates

**Expected Results:**
- Threat Detection Accuracy: >98%
- Precision: >95%
- Recall: >95%
- False Positive Rate: <2%

## Benchmark Results

Results are automatically exported to JSON files:
- `benchmark-results.json` - Performance metrics
- `accuracy-results.json` - Accuracy metrics

### Result Format

Performance results include:
```json
{
  "timestamp": "2025-10-18T...",
  "platform": "darwin",
  "nodeVersion": "v20.x.x",
  "results": [
    {
      "suiteName": "AI Security Engine",
      "results": [
        {
          "name": "Event Analysis",
          "iterations": 100,
          "averageTime": 45.2,
          "opsPerSecond": 22.1,
          "memoryUsed": 1048576
        }
      ]
    }
  ]
}
```

Accuracy results include:
```json
{
  "timestamp": "2025-10-18T...",
  "results": [
    {
      "suiteName": "Anomaly Detection Accuracy",
      "results": [
        {
          "name": "Known Anomaly Detection",
          "truePositives": 48,
          "trueNegatives": 47,
          "falsePositives": 3,
          "falseNegatives": 2,
          "accuracy": 0.95,
          "precision": 0.94,
          "recall": 0.96,
          "f1Score": 0.95
        }
      ]
    }
  ]
}
```

## Interpreting Results

### Performance Metrics

- **Average Time**: Mean execution time per operation (lower is better)
- **Ops/Second**: Operations per second throughput (higher is better)
- **Memory Used**: Memory consumed during test (lower is better)

**Performance Targets:**
- ✓ PASS: Meets or exceeds target
- ⚠ WARN: Within 20% of target
- ✗ FAIL: Does not meet target

### Accuracy Metrics

- **Accuracy**: (TP + TN) / Total - Overall correctness
- **Precision**: TP / (TP + FP) - Positive prediction accuracy
- **Recall**: TP / (TP + FN) - True positive detection rate
- **F1 Score**: Harmonic mean of precision and recall
- **Specificity**: TN / (TN + FP) - True negative rate

**Accuracy Ratings:**
- ✓ EXCELLENT: ≥95% accuracy
- ✓ GOOD: 90-94% accuracy
- ⚠ ACCEPTABLE: 80-89% accuracy
- ✗ NEEDS IMPROVEMENT: <80% accuracy

## Custom Benchmarks

You can create custom benchmarks by extending the benchmark runners:

### Performance Benchmark Example

```typescript
import { BenchmarkRunner } from './ai-benchmarks'

const runner = new BenchmarkRunner()

await runner.runBenchmark(
  'Custom Test',
  async () => {
    // Your test code here
    await myFunction()
  },
  100 // iterations
)
```

### Accuracy Benchmark Example

```typescript
import { AccuracyBenchmarkRunner } from './accuracy-benchmarks'

const runner = new AccuracyBenchmarkRunner()

await runner.runAccuracyTest(
  'Custom Accuracy Test',
  async () => {
    // Your test code that returns confusion matrix
    return {
      truePositives: 45,
      trueNegatives: 50,
      falsePositives: 3,
      falseNegatives: 2
    }
  }
)
```

## Continuous Integration

To run benchmarks in CI/CD:

```yaml
# .github/workflows/benchmarks.yml
name: Benchmarks
on: [push, pull_request]

jobs:
  benchmark:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '20'
      - run: npm install
      - run: npm run benchmark:ai
      - run: npm run benchmark:accuracy
      - uses: actions/upload-artifact@v2
        with:
          name: benchmark-results
          path: |
            benchmark-results.json
            accuracy-results.json
```

## Performance Tuning

If benchmarks don't meet targets:

### Slow Event Analysis
- Reduce number of ML algorithms in ensemble
- Decrease model complexity
- Enable event batching

### High Memory Usage
- Reduce event history retention
- Implement data sampling
- Use streaming processing

### Low Accuracy
- Increase training data
- Retrain models with domain-specific data
- Adjust confidence thresholds

## System Requirements

For optimal benchmark results:

**Minimum:**
- CPU: 4 cores
- RAM: 8GB
- Node.js: v18+

**Recommended:**
- CPU: 8+ cores
- RAM: 16GB+
- Node.js: v20+
- SSD storage

## Troubleshooting

### Out of Memory

```bash
# Increase Node.js memory limit
node --max-old-space-size=4096 benchmarks/ai-benchmarks.ts
```

### Slow Benchmarks

```bash
# Reduce iterations for faster testing
# Edit benchmark files and change iterations parameter
```

### Inaccurate Results

- Ensure no other CPU-intensive processes are running
- Run multiple times and average results
- Use `--expose-gc` flag for accurate memory measurements

## Contributing

When adding new benchmarks:

1. Add tests to appropriate suite
2. Document expected results
3. Update this README
4. Ensure benchmarks are deterministic
5. Include both performance and accuracy tests

## Resources

- [AI Security System Documentation](../docs/AI-SECURITY-SYSTEM.md)
- [Integration Guide](../docs/AI-INTEGRATION-GUIDE.md)
- [Test Suite](../tests/unit/ai/)

---

**Note**: Benchmark results may vary based on hardware, system load, and Node.js version. Always run benchmarks on production-equivalent hardware for accurate results.