import type { AudiobookData } from '@/data/audiobook'
import { SectionHeading } from './SectionHeading'
import { ThisOrThat } from './ThisOrThat'

export function ThinkSection({ data }: { data: AudiobookData['think'] }) {
  return (
    <section className="ab-sec ab-center" id="think">
      <div className="ab-wrap">
        <SectionHeading
          eyebrow={data.eyebrow}
          before={data.headingBefore}
          highlight={data.headingHighlight}
        />
        <div className="ab-duo ab-solo">
          <ThisOrThat data={data} />
        </div>
      </div>
    </section>
  )
}
