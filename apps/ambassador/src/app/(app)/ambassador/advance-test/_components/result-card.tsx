import { Card, CardContent } from '@/components/ui/card'
import { Score } from '@/payload/types'
import { cn, getURLFromMedia } from '@/lib/utils'
import Image from 'next/image'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'

type ResultCardProps = {
  data: Score
  className?: string
  style?: React.CSSProperties
}

export default function ResultCard({
  data,
  className,
  style,
}: ResultCardProps) {
  return (
    <Card className={cn('mb-4', className)} style={style}>
      <CardContent className="pt-4">
        <div className="grid gap-1">
          <div className="flex flex-col items-start justify-between">
            <div className="font-semibold">
              {typeof data.questionCategory === 'object' &&
              data.questionCategory ? (
                <div>
                  <div>
                    <Image
                      src={getURLFromMedia(data.questionCategory.image)}
                      alt={data.questionCategory.questionCategory}
                      width={50}
                      height={50}
                      className="pb-2"
                    />
                  </div>
                  {data.questionCategory.questionCategory}
                </div>
              ) : (
                data.questionCategory || 'N/A'
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 py-3">
            {data.grade && typeof data.grade === 'object' && (
              <Badge
                style={{ backgroundColor: data.grade.colorCode }}
                className="text-sm font-semibold"
              >
                {data.grade.obtainedGrade}
              </Badge>
            )}
            <Separator orientation="vertical" />
            <div className="flex items-center justify-center gap-2">
              <div className="text-sm text-muted-foreground">Score Range:</div>
              <p>
                {data.min} - {data.max}
              </p>
            </div>
          </div>
          <div>
            <div className="text-muted-foreground">Message</div>
            <div className="font-medium">{data.message}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
