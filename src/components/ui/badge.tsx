import { cva, type VariantProps } from 'class-variance-authority'
import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/utils.ts'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
  {
    variants: {
      variant: {
        default: 'bg-ink-100 text-ink-700',
        pine: 'bg-pine-50 text-pine-800',
        amber: 'bg-amber-50 text-amber-800',
        rose: 'bg-rose-50 text-rose-800',
        vermilion: 'bg-vermilion-50 text-vermilion-700',
        outline: 'border border-ink-200 text-ink-600',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

type BadgeProps = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
