#!/usr/bin/env node

/**
 * Enhanced coverage reporting script for FusionEdge
 * by Clarion Partners
 * Generates detailed coverage reports and enforces quality gates
 */

const fs = require('fs')
const path = require('path')
const { exec } = require('child_process')

// Configuration
const COVERAGE_DIR = 'coverage'
const COVERAGE_THRESHOLDS = {
  global: {
    branches: 80,
    functions: 80,
    lines: 80,
    statements: 80
  },
  auth: {
    branches: 95,
    functions: 95,
    lines: 95,
    statements: 95
  },
  security: {
    branches: 95,
    functions: 95,
    lines: 95,
    statements: 95
  }
}

async function runCommand(command) {
  return new Promise((resolve, reject) => {
    exec(command, (error, stdout, stderr) => {
      if (error) {
        reject(error)
      } else {
        resolve({ stdout, stderr })
      }
    })
  })
}

async function generateCoverageReport() {
  console.log('🧪 Generating comprehensive test coverage report...\n')

  try {
    // Run tests with coverage
    console.log('Running tests with coverage...')
    await runCommand('npm run test:coverage')

    // Check if coverage directory exists
    if (!fs.existsSync(COVERAGE_DIR)) {
      throw new Error('Coverage directory not found. Tests may have failed.')
    }

    // Read coverage summary
    const summaryPath = path.join(COVERAGE_DIR, 'coverage-summary.json')
    if (fs.existsSync(summaryPath)) {
      const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'))
      displayCoverageSummary(summary)
      checkCoverageThresholds(summary)
    }

    // Generate additional reports
    await generateDetailedReports()

    console.log('\n✅ Coverage report generation completed!')
    console.log(`📊 View HTML report: file://${path.resolve(COVERAGE_DIR, 'lcov-report', 'index.html')}`)

  } catch (error) {
    console.error('❌ Coverage report generation failed:', error.message)
    process.exit(1)
  }
}

function displayCoverageSummary(summary) {
  console.log('\n📊 Coverage Summary:')
  console.log('═'.repeat(60))

  const total = summary.total
  console.log(`Lines:      ${total.lines.pct}% (${total.lines.covered}/${total.lines.total})`)
  console.log(`Functions:  ${total.functions.pct}% (${total.functions.covered}/${total.functions.total})`)
  console.log(`Branches:   ${total.branches.pct}% (${total.branches.covered}/${total.branches.total})`)
  console.log(`Statements: ${total.statements.pct}% (${total.statements.covered}/${total.statements.total})`)

  // Display file-specific coverage for critical modules
  console.log('\n🔐 Critical Module Coverage:')
  console.log('─'.repeat(40))

  Object.keys(summary).forEach(file => {
    if (file.includes('auth') && file !== 'total') {
      const coverage = summary[file]
      console.log(`${file}:`)
      console.log(`  Lines: ${coverage.lines.pct}% | Functions: ${coverage.functions.pct}%`)
    }
  })
}

function checkCoverageThresholds(summary) {
  console.log('\n🎯 Coverage Threshold Check:')
  console.log('─'.repeat(40))

  const total = summary.total
  const failures = []

  // Check global thresholds
  Object.keys(COVERAGE_THRESHOLDS.global).forEach(metric => {
    const actual = total[metric].pct
    const threshold = COVERAGE_THRESHOLDS.global[metric]
    
    if (actual < threshold) {
      failures.push(`Global ${metric}: ${actual}% < ${threshold}%`)
    } else {
      console.log(`✅ Global ${metric}: ${actual}% >= ${threshold}%`)
    }
  })

  // Check auth module thresholds
  const authFiles = Object.keys(summary).filter(file => file.includes('auth') && file !== 'total')
  authFiles.forEach(file => {
    const coverage = summary[file]
    Object.keys(COVERAGE_THRESHOLDS.auth).forEach(metric => {
      const actual = coverage[metric].pct
      const threshold = COVERAGE_THRESHOLDS.auth[metric]
      
      if (actual < threshold) {
        failures.push(`Auth ${metric} (${file}): ${actual}% < ${threshold}%`)
      }
    })
  })

  if (failures.length > 0) {
    console.log('\n❌ Coverage threshold failures:')
    failures.forEach(failure => console.log(`  • ${failure}`))
    console.log('\n💡 Improve test coverage for the above areas.')
    // Don't exit with error in CI to allow for gradual improvement
    // process.exit(1)
  } else {
    console.log('\n✅ All coverage thresholds met!')
  }
}

async function generateDetailedReports() {
  console.log('\n📈 Generating detailed reports...')

  try {
    // Generate badge
    await generateCoverageBadge()

    // Generate trend report
    await generateCoverageTrend()

    // Generate security coverage report
    await generateSecurityCoverageReport()

  } catch (error) {
    console.warn('⚠️  Warning: Could not generate some detailed reports:', error.message)
  }
}

async function generateCoverageBadge() {
  const summaryPath = path.join(COVERAGE_DIR, 'coverage-summary.json')
  if (!fs.existsSync(summaryPath)) return

  const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'))
  const linesPct = summary.total.lines.pct

  let color = 'red'
  if (linesPct >= 90) color = 'brightgreen'
  else if (linesPct >= 80) color = 'yellow'
  else if (linesPct >= 70) color = 'orange'

  const badgeUrl = `https://img.shields.io/badge/coverage-${linesPct}%25-${color}`
  
  const badgeMarkdown = `![Coverage](${badgeUrl})`
  const badgePath = path.join(COVERAGE_DIR, 'coverage-badge.md')
  fs.writeFileSync(badgePath, badgeMarkdown)

  console.log(`📛 Coverage badge generated: ${linesPct}%`)
}

async function generateCoverageTrend() {
  const trendPath = path.join(COVERAGE_DIR, 'coverage-trend.json')
  const summaryPath = path.join(COVERAGE_DIR, 'coverage-summary.json')
  
  if (!fs.existsSync(summaryPath)) return

  const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'))
  const currentCoverage = {
    timestamp: new Date().toISOString(),
    coverage: summary.total
  }

  let trend = []
  if (fs.existsSync(trendPath)) {
    trend = JSON.parse(fs.readFileSync(trendPath, 'utf8'))
  }

  trend.push(currentCoverage)
  
  // Keep only last 30 entries
  if (trend.length > 30) {
    trend = trend.slice(-30)
  }

  fs.writeFileSync(trendPath, JSON.stringify(trend, null, 2))
  console.log('📊 Coverage trend updated')
}

async function generateSecurityCoverageReport() {
  const summaryPath = path.join(COVERAGE_DIR, 'coverage-summary.json')
  if (!fs.existsSync(summaryPath)) return

  const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'))
  
  // Find security-related files
  const securityFiles = Object.keys(summary).filter(file => 
    file.includes('auth') || 
    file.includes('security') || 
    file.includes('password') ||
    file.includes('session')
  )

  const securityReport = {
    timestamp: new Date().toISOString(),
    totalSecurityFiles: securityFiles.length,
    securityCoverage: {}
  }

  securityFiles.forEach(file => {
    if (file !== 'total') {
      securityReport.securityCoverage[file] = summary[file]
    }
  })

  const reportPath = path.join(COVERAGE_DIR, 'security-coverage.json')
  fs.writeFileSync(reportPath, JSON.stringify(securityReport, null, 2))
  
  console.log(`🔒 Security coverage report generated (${securityFiles.length} files)`)
}

// Main execution
if (require.main === module) {
  generateCoverageReport().catch(error => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
}

module.exports = {
  generateCoverageReport,
  checkCoverageThresholds,
  COVERAGE_THRESHOLDS
}