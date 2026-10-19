import { EnrollmentWithQuery } from '@/types/check-status-schema'

export default function Profile({ data }: { data: EnrollmentWithQuery }) {
  return (
    <section>
      <div className="space-y-8">
        <div>
          <div className="text-sm font-medium">Name</div>
          <p>{data.name}</p>
        </div>
        <div>
          <div className="text-sm font-medium">Email</div>
          <p>{data.email}</p>
        </div>
        <div>
          <div className="text-sm font-medium">Mobile Number</div>
          <p>{data.mobileNumber}</p>
        </div>
      </div>
    </section>
  )
}
