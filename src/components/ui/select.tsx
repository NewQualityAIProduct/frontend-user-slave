import type { SelectHTMLAttributes } from 'react'
import { cn } from '../../lib/utils.ts'

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'ui-field h-9 px-2.5 text-sm',
        className,
      )}
      {...props}
    />
  )
}
