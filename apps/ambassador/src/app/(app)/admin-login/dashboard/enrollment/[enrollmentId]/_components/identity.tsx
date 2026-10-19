import { EnrollmentWithQuery } from '@/types/check-status-schema'
import DisplayMedia from '../../../../../../../components/ui/display-media'

export default function Identity({ data }: { data: EnrollmentWithQuery }) {
  return (
    <section>
      <div className="space-y-8">
        <div>
          <div className="text-md py-4 font-medium">Government Id</div>
          <DisplayMedia
            media={data.governmentDocument.url}
            mimeType={data.governmentDocument.mimeType}
            alt="Educational Document"
            width={500}
            height={500}
          />
        </div>

        <div>
          <div className="text-md py-4 font-medium">Educational Document</div>
          <DisplayMedia
            media={data.educationalDocument.url}
            mimeType={data.educationalDocument.mimeType}
            alt="Government ID"
            width={500}
            height={500}
          />
        </div>
      </div>
    </section>
  )
}
