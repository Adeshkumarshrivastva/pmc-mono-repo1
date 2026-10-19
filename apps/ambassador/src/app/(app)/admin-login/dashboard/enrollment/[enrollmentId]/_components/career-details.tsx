import { EnrollmentWithQuery } from '@/types/check-status-schema'

export default function CareerDetails({ data }: { data: EnrollmentWithQuery }) {
  return (
    <section>
      <div className="space-y-8">
        <div>
          <div className="text-sm font-medium">Educational Qualification</div>
          <p>{data.educationalQualification}</p>
        </div>
        <div>
          <div className="text-sm font-medium">Current Profession</div>
          <p>{data.currentProfession}</p>
        </div>
      </div>
    </section>
  )
}
