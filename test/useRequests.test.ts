// @vitest-environment happy-dom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PendingRequest } from '../src/shared/ipc'
import { useRequests } from '../src/renderer/src/state/useNeedsYou'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const approval: PendingRequest = {
  id: 'approval-fixture',
  sessionId: 'live-greenhouse',
  method: 'approval',
  params: { command: '[FICTIONAL DISPLAY ONLY]' },
  receivedAt: 1
}

function pendingList() {
  let reply!: (list: PendingRequest[]) => void
  const promise = new Promise<PendingRequest[]>(resolve => { reply = resolve })
  return { promise, reply }
}

let host: HTMLDivElement
let root: ReturnType<typeof createRoot>
let readInitial: ReturnType<typeof pendingList>
let publish: (list: PendingRequest[]) => void
let requests: ReturnType<typeof vi.fn>

function Probe({ all }: { all: boolean }) {
  const pending = useRequests(all)
  return createElement('output', null, pending.map(request => request.params.command).join(' '))
}

beforeEach(() => {
  readInitial = pendingList()
  requests = vi.fn(() => readInitial.promise)
  vi.stubGlobal('conduit', {
    requests,
    onRequests: (listener: typeof publish) => { publish = listener; return () => {} },
    onEvent: () => () => {}
  })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root.render(createElement(Probe, { all: false })))
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.unstubAllGlobals()
})

describe('pending requests shown by the renderer', () => {
  it('keeps a newly delivered full request when the older empty initial read completes', async () => {
    act(() => publish([approval]))
    expect(host.textContent).toBe(approval.params.command)
    await act(async () => readInitial.reply([]))
    expect(host.textContent).toBe(approval.params.command)
  })

  it('does not redisplay a withdrawn request when an older initial read completes', async () => {
    act(() => publish([]))
    await act(async () => readInitial.reply([approval]))
    expect(host.textContent).toBe('')
  })

  it('restores a waiting request from the initial read when no update has arrived', async () => {
    await act(async () => readInitial.reply([approval]))
    expect(host.textContent).toBe(approval.params.command)
    act(() => publish([]))
    expect(host.textContent).toBe('')
  })

  it('ignores a delayed initial read after the subscription is replaced', async () => {
    const first = readInitial
    readInitial = pendingList()
    act(() => root.render(createElement(Probe, { all: true })))
    await act(async () => readInitial.reply([]))
    await act(async () => first.reply([approval]))
    expect(host.textContent).toBe('')
  })
})
