import { cn } from '@/lib/utils'
import { withBasePath } from '@/lib/base-path'

type LogoProps = Omit<React.ComponentProps<'img'>, 'src' | 'alt'>

export function Logo({ className, ...props }: LogoProps) {
  return (
    <img
      src={withBasePath('/pmc-logo.svg')}
      alt="Positive Mind Care"
      className={cn('object-contain', className)}
      {...props}
    />
  )
}
