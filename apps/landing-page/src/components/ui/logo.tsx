import { cn } from '@/lib/utils'

type LogoProps = Omit<React.ComponentProps<'img'>, 'src' | 'alt'>

export function Logo({ className, ...props }: LogoProps) {
  return <img src="/pmc-logo.svg" alt="Positive Mind Care" className={cn('object-contain', className)} {...props} />
}
