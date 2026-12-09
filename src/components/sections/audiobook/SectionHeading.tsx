type SectionHeadingProps = {
  eyebrow: string
  before: string
  highlight: string
}

export function SectionHeading({ eyebrow, before, highlight }: SectionHeadingProps) {
  const hasEyebrow = Boolean(eyebrow?.trim())
  const hasHeading = Boolean(before?.trim() || highlight?.trim())
  // Empty fields in the CMS take no space, so the section doesn't open with a blank gap.
  if (!hasEyebrow && !hasHeading) return null
  return (
    <>
      {hasEyebrow ? <span className="ab-eyebrow">{eyebrow}</span> : null}
      {hasHeading ? (
        <h2 className="display ab-h2" style={{ marginTop: hasEyebrow ? 14 : 0 }}>
          {before}
          {highlight ? <span className="hand-highlight">{highlight}</span> : null}
        </h2>
      ) : null}
    </>
  )
}
