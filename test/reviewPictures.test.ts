import { afterEach, describe, expect, it, vi } from 'vitest'
import { boardFrom } from '../src/renderer/src/state/boards'
import { readReviewPictures, reviewPicture, reviewRound } from '../src/renderer/src/state/reviewPictures'

const id = 'rv-1234567890abcdef'
const page = (src: string) => `<!doctype html><html><head></head><body><img alt="" src="${src}"></body></html>`
const png = 'data:image/png;base64,iVBORw0KGgo='

afterEach(() => vi.unstubAllGlobals())

describe('read-only review previews', () => {
  it('keeps review metadata for placed boards and other unknown cards on Markdown', () => {
    const card = { type: 'review', review: { id, round: 2, decisions: [] } }
    const directive = '::conduit-board{id="cb-0123456789ab"}'
    const answer = { ok: true, cards: [card], markdown: 'Review options', directive }
    expect(boardFrom('conduit_show', answer, null)).toMatchObject({ cards: [card], line: 'cb-0123456789ab' })
    expect(boardFrom('conduit_show', { ...answer, cards: [card, { type: 'unknown' }] }, null)).toMatchObject({ cards: [], markdown: 'Review options' })
    expect(reviewRound({ id: `${id}/x`, round: 2 })).toBeNull()
    expect(reviewRound({ id, round: '2' })).toBeNull()
  })

  it('only extracts inert raster data, not author HTML, SVG, paths or remote sources', () => {
    expect(reviewPicture(page(png))).toBe(png)
    for (const value of [page('data:image/svg+xml;base64,AAAA'), page('https://test.invalid/a.png'), page('file:///tmp/a.png'), `<iframe srcdoc="page"></iframe>`, page(`${png}" onload="anything`), page(png) + '<p>Extra content</p>']) {
      expect(reviewPicture(value)).toBeUndefined()
    }
  })

  it('reads the exact round on the current profile and discards a mismatched response', async () => {
    const pages = { 'd1/A': page(png) }
    const httpOutcome = vi.fn().mockResolvedValueOnce({ ok: true, result: { review: { id, round: 1, pages } } })
      .mockResolvedValueOnce({ ok: true, result: { review: { id, round: 2, pages } } })
    vi.stubGlobal('window', { conduit: { httpOutcome } })
    expect(await readReviewPictures(id, 2, 'garden')).toBeUndefined()
    expect(await readReviewPictures(id, 2, 'garden')).toEqual(pages)
    expect(httpOutcome).toHaveBeenCalledWith('GET', `/api/plugins/conduit_push/boards/reviews?id=${id}&round=2&profile=garden`, undefined, undefined)
  })
})
