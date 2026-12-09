import type { AudiobookCtaData } from '@/data/audiobook'
import { PlatformLinks } from './PlatformLinks'

export function AudiobookCta({ data }: { data: AudiobookCtaData }) {
  return (
    <section className="ab-cta ab-dark">
      <div className="ab-wrap">
        {/* Same heading style as the home page: bold lead line, handwritten text on the yellow brush */}
        <h2 className="display">
          {data.headingMain}
          <span className="hand-highlight">{data.headingAccent}</span>
        </h2>
        <PlatformLinks platforms={data.platforms} />
      </div>
    </section>
  )
}
