type SectionHeadingProps = {
  eyebrow: string
  before: string
  highlight: string
}

export function SectionHeading({ eyebrow, before, highlight }: SectionHeadingProps) {
  return (
    <>
      <span className="ab-eyebrow">{eyebrow}</span>
      <h2 className="display ab-h2" style={{ marginTop: 14 }}>
        {before}
        {highlight ? <span className="hand-highlight">{highlight}</span> : null}
      </h2>
    </>
  )
}
