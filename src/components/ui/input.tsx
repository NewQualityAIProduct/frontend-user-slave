import type { InputHTMLAttributes } from 'react'
import { cn } from '../../lib/utils.ts'

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'ui-field flex h-9 px-3 text-sm',
        className,
      )}
      {...props}
    />
  )
}
