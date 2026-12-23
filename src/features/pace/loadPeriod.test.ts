import { describe, expect, it, vi } from 'vitest'
import { loadPeriod } from './loadPeriod'

const week = { scope: 'all', kind: 'week', period_start: '2026-11-02' }
const day = { ...week, kind: 'day', period_start: '2026-11-03' }

describe('loadPeriod', () => {
  it('does not write when the period already exists', async () => {
    const insert = vi.fn()
    const read = vi.fn(async () => [day, week])
    await loadPeriod([day, week], read, insert)
    expect(insert).not.toHaveBeenCalled()
    expect(read).toHaveBeenCalledTimes(1)
  })

  it('fills only missing rows and uses the value saved by a racing tab', async () => {
    const insert = vi.fn()
    const saved = { ...day, allowance_cents: 123 }
    const read = vi.fn(async () => [saved, week])
      .mockResolvedValueOnce([week, { ...day, period_start: week.period_start }])
    expect(await loadPeriod([day, week], read, insert)).toEqual([saved, week])
    expect(insert).toHaveBeenCalledExactlyOnceWith([day])
  })

  it('stops on incomplete results instead of repeatedly writing', async () => {
    const insert = vi.fn()
    await expect(loadPeriod([day], async () => [], insert)).rejects.toThrow('Incomplete')
    expect(insert).toHaveBeenCalledTimes(1)
  })

  it('recovers after a lost write response without writing twice', async () => {
    const insert = vi.fn().mockRejectedValue(new Error('offline'))
    await expect(loadPeriod([day], async () => [], insert)).rejects.toThrow('offline')
    expect(await loadPeriod([day], async () => [day], insert)).toEqual([day])
    expect(insert).toHaveBeenCalledTimes(1)
  })
})
