import * as React from "react"

/**
 * A display title whose sentences stay whole (Joey, 2026-12-25). Each sentence, or each clause of a one-sentence title,
 * is a block of its own, so a title that does not fit on one line breaks between them first. The heading's
 * `text-balance` splits only a part that is still too long, into lines of about the same length.
 */
export function TitleText({ children }: { children: string }) {
  const sentences = children.split(/(?<=\.) /)
  const parts = sentences.length > 1 ? sentences : children.split(/(?<=,) /)
  if (parts.length === 1) return children
  return parts.map((part, index) => (
    <React.Fragment key={index}>
      {index > 0 ? " " : null}
      <span className="inline-block">{part}</span>
    </React.Fragment>
  ))
}
