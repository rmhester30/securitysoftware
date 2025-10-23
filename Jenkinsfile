pipeline {
    agent any
    
    // Environment variables
    environment {
        NODE_VERSION = '18.x'
        ELECTRON_CACHE = "${WORKSPACE}/.cache/electron"
        ELECTRON_BUILDER_CACHE = "${WORKSPACE}/.cache/electron-builder"
        SNYK_TOKEN = credentials('snyk-token')
        CODECOV_TOKEN = credentials('codecov-token')
    }
    
    // Pipeline options
    options {
        buildDiscarder(logRotator(numToKeepStr: '10'))
        timeout(time: 60, unit: 'MINUTES')
        timestamps()
        retry(2)
    }
    
    // Scheduled triggers
    triggers {
        // Poll SCM every 5 minutes during business hours
        pollSCM('H/5 9-17 * * 1-5')
        // Nightly security scan
        cron('H 2 * * *')
    }
    
    // Pipeline stages
    stages {
        stage('Checkout & Setup') {
            steps {
                script {
                    echo "🚀 Starting FusionEdge CI/CD Pipeline"
                    echo "Branch: ${env.BRANCH_NAME}"
                    echo "Build Number: ${env.BUILD_NUMBER}"
                }

                // Clean workspace
                cleanWs()

                // Checkout code
                checkout scm

                // Setup Node.js
                script {
                    def nodeHome = tool name: 'nodejs-18', type: 'jenkins.plugins.nodejs.tools.NodeJSInstallation'
                    env.PATH = "${nodeHome}/bin:${env.PATH}"
                }

                // Display environment info
                sh '''
                    echo "Node.js version:"
                    node --version
                    echo "npm version:"
                    npm --version
                    echo "Workspace: ${WORKSPACE}"
                '''
            }
        }

        stage('Install Dependencies') {
            steps {
                echo "📦 Installing dependencies..."

                // Cache npm dependencies
                script {
                    if (fileExists('package-lock.json')) {
                        sh 'npm ci'
                    } else {
                        sh 'npm install'
                    }
                }
            }
            post {
                always {
                    // Archive package-lock.json for dependency tracking
                    archiveArtifacts artifacts: 'package-lock.json', allowEmptyArchive: true
                }
            }
        }

        stage('Security Scan') {
            parallel {
                stage('NPM Audit') {
                    steps {
                        echo "🔒 Running npm audit..."
                        script {
                            try {
                                sh 'npm audit --audit-level=high --json > npm-audit-results.json'
                            } catch (Exception e) {
                                echo "NPM audit found vulnerabilities: ${e.getMessage()}"
                                currentBuild.result = 'UNSTABLE'
                            }
                        }
                    }
                    post {
                        always {
                            archiveArtifacts artifacts: 'npm-audit-results.json', allowEmptyArchive: true
                        }
                    }
                }

                stage('Snyk Security Scan') {
                    when {
                        expression { env.SNYK_TOKEN != null }
                    }
                    steps {
                        echo "🛡️ Running Snyk security scan..."
                        script {
                            try {
                                sh '''
                                    npx snyk test --severity-threshold=high --json > snyk-results.json
                                '''
                            } catch (Exception e) {
                                echo "Snyk found security issues: ${e.getMessage()}"
                                currentBuild.result = 'UNSTABLE'
                            }
                        }
                    }
                    post {
                        always {
                            archiveArtifacts artifacts: 'snyk-results.json', allowEmptyArchive: true
                        }
                    }
                }
            }
        }

        stage('Code Quality') {
            parallel {
                stage('TypeScript Check') {
                    steps {
                        echo "📝 Running TypeScript compilation check..."
                        sh 'npx tsc --noEmit'
                    }
                }

                stage('Code Formatting') {
                    steps {
                        echo "✨ Checking code formatting..."
                        script {
                            try {
                                sh 'npx prettier --check "src/**/*.{ts,tsx,js,jsx,json,md}"'
                            } catch (Exception e) {
                                echo "Code formatting issues found: ${e.getMessage()}"
                                currentBuild.result = 'UNSTABLE'
                            }
                        }
                    }
                }
            }
        }

        stage('Unit Tests') {
            steps {
                echo "🧪 Running unit tests..."
                sh 'npm run test:unit'
            }
            post {
                always {
                    // Publish test results
                    publishTestResults testResultsPattern: 'coverage/junit.xml'
                    // Archive coverage reports
                    archiveArtifacts artifacts: 'coverage/**/*', allowEmptyArchive: true
                }
            }
        }

        stage('Integration Tests') {
            steps {
                echo "🔗 Running integration tests..."
                sh 'npm run test:integration'
            }
            post {
                always {
                    archiveArtifacts artifacts: 'coverage/**/*', allowEmptyArchive: true
                }
            }
        }

        stage('Security Tests') {
            steps {
                echo "🔐 Running security-specific tests..."
                sh 'npm run test:security'
            }
            post {
                always {
                    archiveArtifacts artifacts: 'coverage/**/*', allowEmptyArchive: true
                }
            }
        }

        stage('Authentication Tests') {
            steps {
                echo "🗝️ Running authentication tests..."
                sh 'npm run test:auth'
            }
            post {
                always {
                    archiveArtifacts artifacts: 'coverage/**/*', allowEmptyArchive: true
                }
            }
        }

        stage('Coverage Report') {
            steps {
                echo "📊 Generating comprehensive coverage report..."
                sh 'npm run test:coverage'

                // Upload to Codecov if token is available
                script {
                    if (env.CODECOV_TOKEN) {
                        sh '''
                            curl -s https://codecov.io/bash | bash -s -- \
                                -t ${CODECOV_TOKEN} \
                                -f coverage/lcov.info \
                                -F unittests
                        '''
                    }
                }
            }
            post {
                always {
                    // Publish coverage reports
                    publishHTML([
                            allowMissing: false,
                            alwaysLinkToLastBuild: true,
                            keepAll: true,
                            reportDir: 'coverage/lcov-report',
                            reportFiles: 'index.html',
                            reportName: 'Coverage Report'
                    ])
                    archiveArtifacts artifacts: 'coverage/**/*', allowEmptyArchive: true
                }
            }
        }

        stage('Build Application') {
            parallel {
                stage('Build Linux') {
                    agent {
                        label 'linux'
                    }
                    steps {
                        echo "🏗️ Building application for Linux..."
                        sh 'npm run build'
                        sh 'npm run dist'
                    }
                    post {
                        success {
                            archiveArtifacts artifacts: 'release/**/*', allowEmptyArchive: true
                        }
                    }
                }

                stage('Build Windows') {
                    agent {
                        label 'windows'
                    }
                    when {
                        anyOf {
                            branch 'main'
                            branch 'develop'
                        }
                    }
                    steps {
                        echo "🏗️ Building application for Windows..."
                        bat 'npm run build'
                        bat 'npm run dist-win'
                    }
                    post {
                        success {
                            archiveArtifacts artifacts: 'release/**/*', allowEmptyArchive: true
                        }
                    }
                }

                stage('Build macOS') {
                    agent {
                        label 'macos'
                    }
                    when {
                        anyOf {
                            branch 'main'
                            branch 'develop'
                        }
                    }
                    steps {
                        echo "🏗️ Building application for macOS..."
                        sh 'npm run build'
                        sh 'npm run dist-mac'
                    }
                    post {
                        success {
                            archiveArtifacts artifacts: 'release/**/*', allowEmptyArchive: true
                        }
                    }
                }
            }
        }

        stage('Performance Tests') {
            when {
                anyOf {
                    branch 'main'
                    branch 'develop'
                }
            }
            steps {
                echo "⚡ Running performance tests..."
                script {
                    def startTime = System.currentTimeMillis()
                    sh 'npm run test:auth'
                    def endTime = System.currentTimeMillis()
                    def duration = endTime - startTime

                    echo "Authentication tests completed in ${duration}ms"

                    // Set performance threshold (example: 30 seconds)
                    if (duration > 30000) {
                        echo "⚠️ Performance test exceeded threshold (30s). Actual: ${duration}ms"
                        currentBuild.result = 'UNSTABLE'
                    }
                }
            }
        }

        stage('Deploy') {
            when {
                branch 'main'
            }
            steps {
                echo "🚀 Deploying application..."
                script {
                    // Add your deployment logic here
                    echo "Configure deployment based on your strategy:"
                    echo "- Release to GitHub"
                    echo "- Publish to app stores"
                    echo "- Deploy to servers"
                    echo "- Update documentation"
                }
            }
        }
        stage('Qodana') {
            environment {
                QODANA_TOKEN = credentials('qodana-token')
            }
            agent {
                docker {
                    args '''
                        -v "${WORKSPACE}":/data/project
                        --entrypoint=""
                        '''
                    image 'jetbrains/qodana-jvm'
                }
            }
            when {
                branch 'main'
            }
            steps {
                sh '''qodana'''
            }
        }
    }
    
    // Post-build actions
    post {
        always {
            echo "📋 Pipeline completed"
            
            // Clean up workspace to save disk space
            cleanWs(cleanWhenNotBuilt: false,
                    deleteDirs: true,
                    disableDeferredWipeout: true,
                    notFailBuild: true,
                    patterns: [[pattern: '.gitignore', type: 'INCLUDE'],
                              [pattern: '.propsfile', type: 'EXCLUDE']])
        }
        
        success {
            echo "✅ Pipeline completed successfully!"
            
            // Send success notifications
            script {
                if (env.BRANCH_NAME == 'main') {
                    // Send notification to team (configure based on your setup)
                    echo "🎉 Main branch build successful - ready for release!"
                }
            }
        }
        
        failure {
            echo "❌ Pipeline failed!"
            
            // Send failure notifications
            script {
                // Configure failure notifications (email, Slack, etc.)
                echo "💥 Build failed on branch ${env.BRANCH_NAME}"
                echo "Check the logs and fix the issues"
            }
        }
        
        unstable {
            echo "⚠️ Pipeline completed with warnings"
            
            // Send unstable notifications
            script {
                echo "🚨 Build unstable - check security scans and performance metrics"
            }
        }
        
        cleanup {
            // Additional cleanup if needed
            echo "🧹 Performing cleanup..."
        }
    }
}