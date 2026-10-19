type RadarProps<T> = {
  data: T[]
  min: number
  max: number
  dataKey: keyof T
  labelKey: keyof T
  valueLabel: Record<number, string>
  size?: number
  className?: string
}

export default function Radar<T>({
  data,
  min,
  max,
  dataKey,
  labelKey,
  valueLabel,
  size = 400,
  className,
}: RadarProps<T>) {
  const numPoints = data.length
  const maxRadius = size / 2
  const minRadius = 0
  const theta = (2 * Math.PI) / numPoints
  const cx = size / 2
  const cy = size / 2

  const dataPoints = data.map((item, i) => {
    const value = item[dataKey] as number
    const radius = getSlotRadius({ maxRadius, minRadius, max, min, value })
    const point = getPoint({ radius, theta, i, cx, cy })
    return point
  })
  const path = getPath(dataPoints)

  return (
    <div className={`relative w-2/5 ${className}`}>
      <div className="aspect-square w-full max-w-full">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="h-full w-full"
          style={{ maxWidth: '100%', height: 'auto' }}
        >
          <RadarGrid
            numPoints={numPoints}
            size={size}
            min={min}
            max={max}
            valueLabel={valueLabel}
            className="text-muted-foreground"
          />
          <path
            d={path}
            fill="currentColor"
            fillOpacity={0.5}
            className="text-primary"
            stroke="currentColor"
          />
        </svg>
        {data.map((item, i) => {
          const label = item[labelKey] as string
          const point = getPoint({
            radius: maxRadius,
            cx,
            cy,
            theta,
            i,
          })

          // Calculate percentage positions for responsive positioning
          const xPercent = (point.x / size) * 100
          const yPercent = (point.y / size) * 100

          return (
            <div
              key={label}
              className={[
                'absolute text-nowrap text-xs font-medium text-primary sm:text-sm',
                `${point.x < cx ? '-translate-x-full' : ''}`,
                `${point.y < 10 ? '-translate-y-full' : ''}`,
                `${point.y > size - 10 ? 'translate-y-full' : ''}`,
              ].join(' ')}
              style={{
                top: `${yPercent}%`,
                left: `${xPercent}%`,
              }}
            >
              <div>{label}</div>
              <div className="text-xs text-muted-foreground sm:text-xs">
                {valueLabel[item[dataKey] as number]}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

type RadarGridProps = {
  numPoints: number
  size: number
  max: number
  min: number
  valueLabel: Record<number, string>
  className?: string
}

function RadarGrid({
  numPoints,
  max,
  min,
  size,
  valueLabel,
  className,
}: RadarGridProps) {
  const maxRadius = size / 2
  const minRadius = 0
  const numSlots = max - min + 1
  return (
    <g className={className}>
      {Array.from({ length: numSlots }).map((_, i) => {
        const slotRadius = getSlotRadius({
          maxRadius,
          minRadius,
          max,
          min,
          value: i,
        })
        return (
          <GridContour
            key={i}
            label={i !== min ? valueLabel[i] : undefined}
            cx={size / 2}
            cy={size / 2}
            radius={slotRadius}
            numPoints={numPoints}
          />
        )
      })}
      {/* lines connecting the points to the center */}
      <g>
        {Array.from({ length: numPoints }).map((_, i) => {
          const point = getPoint({
            radius: size / 2,
            theta: (2 * Math.PI) / numPoints,
            i,
            cx: size / 2,
            cy: size / 2,
          })
          return (
            <line
              key={i}
              stroke="currentColor"
              fill="none"
              x1={size / 2}
              y1={size / 2}
              x2={point.x}
              y2={point.y}
              strokeOpacity={0.5}
            />
          )
        })}
      </g>
    </g>
  )
}

type GridContourProps = {
  numPoints: number
  radius: number
  cx: number
  cy: number
  label?: string
}

function GridContour({ numPoints, radius, cx, cy, label }: GridContourProps) {
  const points = getPoints({
    numPoints,
    radius,
    cx,
    cy,
  })
  const path = getPath(points)
  return (
    <g>
      <path d={path} stroke="currentColor" fill="none" strokeOpacity={0.5} />
      {label ? (
        <g transform={`translate(${cx}, ${cy - radius + 15})`}>
          <text
            transform={`rotate(${360 / (numPoints * 2)})`}
            textAnchor="start"
            className="font-medium"
            fill="currentColor"
            fontSize={12}
            fillOpacity={0.5}
          >
            {label}
          </text>
        </g>
      ) : null}
    </g>
  )
}

function getPath(points: { x: number; y: number }[]): string {
  // start from the first point
  let path = `M ${points[0].x} ${points[0].y}`
  for (let i = 1; i < points.length; i++) {
    // draw a line to the next point
    path += ` L ${points[i].x} ${points[i].y}`
  }
  // close the path
  path = `${path} Z`
  return path
}

function getPoints({
  numPoints,
  radius,
  cx,
  cy,
}: {
  numPoints: number
  radius: number
  cx: number
  cy: number
}) {
  const theta = (2 * Math.PI) / numPoints
  return Array.from({ length: numPoints }).map((_, i) => {
    return getPoint({ radius, theta, i, cx, cy })
  })
}

function getPoint({
  radius,
  theta,
  i,
  cx,
  cy,
}: {
  radius: number
  theta: number
  i: number
  cx: number
  cy: number
}) {
  const angle = i * theta - Math.PI / 2 // subtract Math.PI / 2 to start from the top
  const x = radius * Math.cos(angle) + cx
  const y = radius * Math.sin(angle) + cy
  return { x, y }
}

function getSlotRadius({
  maxRadius,
  minRadius,
  max,
  min,
  value,
}: {
  maxRadius: number
  minRadius: number
  max: number
  min: number
  value: number
}) {
  const delta = (maxRadius - minRadius) / (max - min)
  return minRadius + value * delta
}
