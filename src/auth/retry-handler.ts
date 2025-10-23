import { EventEmitter } from 'events'

export interface RetryConfig {
  maxAttempts: number
  initialDelay: number
  maxDelay: number
  backoffMultiplier: number
  retryableErrors: string[]
}

export interface RetryResult<T> {
  success: boolean
  data?: T
  error?: Error
  attempts: number
}

export class RetryHandler extends EventEmitter {
  private defaultConfig: RetryConfig = {
    maxAttempts: 3,
    initialDelay: 1000, // 1 second
    maxDelay: 10000, // 10 seconds
    backoffMultiplier: 2,
    retryableErrors: [
      'ECONNREFUSED',
      'ETIMEDOUT',
      'ENOTFOUND',
      'ENETUNREACH',
      'ECONNRESET',
      'EPIPE',
      'Network error',
      'Connection timeout',
      'Service unavailable'
    ]
  }

  constructor(private config: Partial<RetryConfig> = {}) {
    super()
    this.config = { ...this.defaultConfig, ...config }
  }

  /**
   * Execute an async operation with automatic retry on failure
   */
  public async execute<T>(
    operation: () => Promise<T>,
    context: string = 'operation'
  ): Promise<RetryResult<T>> {
    let lastError: Error | undefined
    let attempt = 0

    while (attempt < (this.config.maxAttempts || this.defaultConfig.maxAttempts)) {
      attempt++

      try {
        this.emit('attempt', { context, attempt })
        const result = await operation()

        if (attempt > 1) {
          this.emit('retry-success', { context, attempt })
        }

        return {
          success: true,
          data: result,
          attempts: attempt
        }

      } catch (error: any) {
        lastError = error
        this.emit('attempt-failed', { context, attempt, error: error.message })

        // Check if error is retryable
        if (!this.isRetryable(error)) {
          this.emit('non-retryable-error', { context, error: error.message })
          return {
            success: false,
            error: error,
            attempts: attempt
          }
        }

        // Check if we should retry
        if (attempt < (this.config.maxAttempts || this.defaultConfig.maxAttempts)) {
          const delay = this.calculateDelay(attempt)
          this.emit('retry-scheduled', { context, attempt, delay })
          await this.sleep(delay)
        }
      }
    }

    this.emit('max-attempts-reached', { context, attempts: attempt })

    return {
      success: false,
      error: lastError,
      attempts: attempt
    }
  }

  /**
   * Execute with circuit breaker pattern
   */
  public async executeWithCircuitBreaker<T>(
    operation: () => Promise<T>,
    context: string = 'operation',
    circuitThreshold: number = 5
  ): Promise<RetryResult<T>> {
    // Simple circuit breaker implementation
    const circuitState = this.getCircuitState(context)

    if (circuitState.isOpen && Date.now() < circuitState.openUntil) {
      this.emit('circuit-breaker-open', { context })
      return {
        success: false,
        error: new Error('Circuit breaker is open'),
        attempts: 0
      }
    }

    const result = await this.execute(operation, context)

    if (!result.success) {
      this.incrementFailureCount(context)

      if (this.getFailureCount(context) >= circuitThreshold) {
        this.openCircuit(context)
      }
    } else {
      this.resetFailureCount(context)
    }

    return result
  }

  /**
   * Check if an error should be retried
   */
  private isRetryable(error: Error): boolean {
    const errorMessage = error.message
    const errorCode = (error as any).code

    const retryableErrors = this.config.retryableErrors || this.defaultConfig.retryableErrors

    // Check error code
    if (errorCode && retryableErrors.includes(errorCode)) {
      return true
    }

    // Check error message
    return retryableErrors.some(retryableError =>
      errorMessage.toLowerCase().includes(retryableError.toLowerCase())
    )
  }

  /**
   * Calculate delay for next retry using exponential backoff
   */
  private calculateDelay(attempt: number): number {
    const initialDelay = this.config.initialDelay || this.defaultConfig.initialDelay
    const maxDelay = this.config.maxDelay || this.defaultConfig.maxDelay
    const multiplier = this.config.backoffMultiplier || this.defaultConfig.backoffMultiplier

    const delay = initialDelay * Math.pow(multiplier, attempt - 1)

    // Add jitter to prevent thundering herd
    const jitter = Math.random() * 0.3 * delay

    return Math.min(delay + jitter, maxDelay)
  }

  /**
   * Sleep for specified milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  // Circuit breaker state management
  private circuitStates = new Map<string, {
    isOpen: boolean
    openUntil: number
    failures: number
  }>()

  private getCircuitState(context: string) {
    return this.circuitStates.get(context) || {
      isOpen: false,
      openUntil: 0,
      failures: 0
    }
  }

  private incrementFailureCount(context: string) {
    const state = this.getCircuitState(context)
    state.failures++
    this.circuitStates.set(context, state)
  }

  private getFailureCount(context: string): number {
    return this.getCircuitState(context).failures
  }

  private resetFailureCount(context: string) {
    const state = this.getCircuitState(context)
    state.failures = 0
    state.isOpen = false
    this.circuitStates.set(context, state)
  }

  private openCircuit(context: string, durationMs: number = 60000) {
    const state = this.getCircuitState(context)
    state.isOpen = true
    state.openUntil = Date.now() + durationMs
    this.circuitStates.set(context, state)
    this.emit('circuit-opened', { context, openUntil: state.openUntil })
  }
}

/**
 * Decorator for automatic retry
 */
export function Retry(config?: Partial<RetryConfig>) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value
    const retryHandler = new RetryHandler(config)

    descriptor.value = async function (...args: any[]) {
      const result = await retryHandler.execute(
        () => originalMethod.apply(this, args),
        `${target.constructor.name}.${propertyKey}`
      )

      if (!result.success) {
        throw result.error
      }

      return result.data
    }

    return descriptor
  }
}

/**
 * Helper function for wrapping operations with retry logic
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  config?: Partial<RetryConfig>
): Promise<T> {
  const handler = new RetryHandler(config)
  const result = await handler.execute(operation)

  if (!result.success) {
    throw result.error
  }

  return result.data!
}