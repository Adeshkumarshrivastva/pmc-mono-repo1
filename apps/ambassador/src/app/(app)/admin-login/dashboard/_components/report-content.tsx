import Radar from '@/app/(app)/ambassador/advance-test/_components/radar-chart'
import ResultCard from '@/app/(app)/ambassador/advance-test/_components/result-card'
import { cn } from '@/lib/utils'
import { Score } from '@/payload/types'
import invariant from 'tiny-invariant'

type ReportContentProps = {
  grades: Score[]
  className?: string
  style?: React.CSSProperties
}

export default function ReportContent({
  grades,
  className,
  style,
}: ReportContentProps) {
  if (!grades) {
    return <div>No Data Found</div>
  }

  const chartData = getChartData(grades)
  return (
    <div className={cn('h-full overflow-y-auto px-4', className)} style={style}>
      <div className="my-3 flex min-h-[300px] items-center justify-center py-6">
        <Radar
          data={chartData}
          min={0}
          max={4}
          dataKey="value"
          labelKey="category"
          valueLabel={{
            1: 'Good',
            2: 'Mild',
            3: 'Moderate',
            4: 'Severe',
          }}
        />
      </div>
      <div className="space-y-4 pb-4">
        {grades.map((data) => (
          <ResultCard key={data.id} data={data} />
        ))}
      </div>
    </div>
  )
}

function getChartData(grades: Score[]) {
  return grades.map(({ grade, questionCategory }) => {
    invariant(grade && typeof grade === 'object', 'grade should be present')
    invariant(
      questionCategory && typeof questionCategory === 'object',
      'question category should be present',
    )

    const valueMap = {
      GOOD: 1,
      MILD: 2,
      MODERATE: 3,
      SEVERE: 4,
    }

    return {
      value: valueMap[grade.slug as keyof typeof valueMap] ?? 0,
      category: questionCategory.questionCategory,
      name: grade.slug,
    }
  })
}
