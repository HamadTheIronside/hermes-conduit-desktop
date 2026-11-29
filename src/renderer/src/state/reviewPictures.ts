import { gateway } from '../gateway'
import { list } from './boards'

const PICTURE_START = '<body><img alt="" src="'
const PICTURE_END = '"></body></html>'
// review_store.picture_page wraps local images in HTML for the native review.
// Extract inert raster data only: do not load the HTML, SVG, paths or remote URLs.
export function reviewPicture(page: unknown): string | undefined {
  if (typeof page !== 'string' || !page.endsWith(PICTURE_END)) return
  const start = page.indexOf(PICTURE_START)
  if (start < 0) return
  const src = page.slice(start + PICTURE_START.length, -PICTURE_END.length)
  if (src.length <= 2_666_696 && /^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(src)) return src
}

export function reviewRound(value: unknown) {
  if (!value || typeof value !== 'object') return null
  const { id, round, decisions } = value as Record<string, unknown>
  if (typeof id !== 'string' || !/^rv-[0-9a-f]{16}$/.test(id) || typeof round !== 'number' || !Number.isInteger(round) || round < 1 || round > 99) return null
  return { id, round, decisions: list(decisions) }
}

export async function readReviewPictures(id: string, round: number, profile?: string) {
  const query = new URLSearchParams({ id, round: String(round) })
  if (profile) query.set('profile', profile)
  const { review } = await gateway.http<{ review?: { id?: unknown; round?: unknown; pages?: Record<string, unknown> } }>('GET', `/api/plugins/conduit_push/boards/reviews?${query}`)
  if (review?.id !== id || review.round !== round) return undefined
  return review.pages
}
