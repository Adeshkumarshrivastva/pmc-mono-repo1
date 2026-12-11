import { cn } from '@/lib/utils'
import pmcLogo from '@/assets/pmc-logo.svg'

type LogoProps = Omit<React.ComponentProps<'img'>, 'src' | 'alt'>

export function Logo({ className, ...props }: LogoProps) {
  return <img src={pmcLogo} alt="Positive Mind Care" className={cn('rounded-full object-cover', className)} {...props} />
}
