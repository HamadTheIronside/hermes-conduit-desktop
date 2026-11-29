import { useContext, useEffect, useState } from 'react'
import { t } from '@shared/i18n'
import { list, text } from '../state/boards'
import { readReviewPictures, reviewPicture, reviewRound } from '../state/reviewPictures'
import { PictureProfile } from './Picture'

export function ReviewPictures({ review }: { review: unknown }) {
  const profile = useContext(PictureProfile)
  const round = reviewRound(review)
  return round ? <ReviewRound key={`${profile ?? ''}:${round.id}:${round.round}`} {...round} profile={profile} /> : null
}

function ReviewRound({ id, round, decisions, profile }: NonNullable<ReturnType<typeof reviewRound>> & { profile?: string }) {
  const [pages, setPages] = useState<Record<string, unknown>>()
  const hasPages = decisions.some(decision => list(decision.options).some(option => option.kind === 'page'))
  useEffect(() => {
    if (!hasPages) return
    let current = true
    void readReviewPictures(id, round, profile).then(answer => { if (current) setPages(answer) }, () => undefined)
    return () => { current = false }
  }, [id, round, profile, hasPages])
  return <>
    {decisions.map((decision, index) => (
      <div key={index}>
        <strong>{text(decision.title)}</strong>
        {text(decision.text) && <div>{text(decision.text)}</div>}
        <div className="shown-review-options">
          {list(decision.options).map((option, optionIndex) => {
            const label = text(option.label)
            const optionId = text(option.id)
            const src = option.kind === 'page' ? reviewPicture(pages?.[`${text(decision.id)}/${optionId}`]) : undefined
            return (
              <figure key={optionIndex}>
                <figcaption>{optionId} · {label}{text(option.text) && <div>{text(option.text)}</div>}</figcaption>
                {src && <img src={src} alt={`${text(decision.title)} — ${label}`} onError={event => { event.currentTarget.hidden = true }} />}
              </figure>
            )
          })}
        </div>
      </div>
    ))}
    <em>{t('Open this review in Conduit on iPhone or iPad to mark the options.')}</em>
  </>
}
