import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { RansomwareProtectionService } = require('../../../security-main.cjs')

describe('RansomShield desktop monitor', () => {
  let root: string
  let service: InstanceType<typeof RansomwareProtectionService>
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'ransomshield-'))
    service = new RansomwareProtectionService(join(root, 'quarantine'))
  })
  afterEach(() => { service.destroy(); rmSync(root, { recursive: true, force: true }) })
  it('preserves a file flagged by filename heuristics', async () => {
    const file = join(root, 'HOW_TO_DECRYPT.txt')
    writeFileSync(file, 'Benign regression fixture')
    await service.handleFileEvent(file, 'add')
    expect(existsSync(file)).toBe(true)
    expect(service.getThreatLog()).toEqual(expect.arrayContaining([expect.objectContaining({ status: 'detected' })]))
  })
  it('reports deletion of a registered canary', async () => {
    const file = join(root, 'decoy.txt')
    service.registerCanary(file)
    await service.handleFileEvent(file, 'unlink')
    expect(service.getThreatLog()).toEqual(expect.arrayContaining([expect.objectContaining({ detection: 'Behavioral Canary', status: 'detected' })]))
  })
  it('does not count repeated writes to one file as distinct files', () => {
    for (let i = 0; i < 60; i++) service.trackFileModification(join(root, 'one.txt'), new Date())
    expect(service.getThreatLog()).toHaveLength(0)
  })
  it('reports a distinct-file burst once per window', () => {
    const time = new Date()
    for (let i = 0; i < 60; i++) service.trackFileModification(join(root, i + '.txt'), time)
    expect(service.getThreatLog()).toHaveLength(1)
    expect(service.getThreatLog()[0].status).toBe('detected')
  })
  it('does not advertise unimplemented blocking or benchmark accuracy', () => {
    expect(service.getProtectionStatus().cryptolockerPrevention).toBe(false)
    expect(service.getProtectionStatus().realTimeScanning).toBe(false)
    expect(service.getRealtimeStats().engines.aiMl.accuracy).toBeNull()
  })
})
