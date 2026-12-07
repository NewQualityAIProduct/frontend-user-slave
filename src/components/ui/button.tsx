import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/utils.ts'

const buttonVariants = cva(
  'ui-button inline-flex items-center justify-center gap-1.5 text-sm font-medium transition-all duration-150 ease-out disabled:pointer-events-none disabled:opacity-50 active:translate-y-px',
  {
    variants: {
      variant: {
        default: 'bg-vermilion-600 text-paper-white shadow-sm hover:bg-vermilion-700',
        secondary: 'bg-ink-800 text-paper hover:bg-ink-700',
        outline: 'border border-ink-200 bg-paper-white text-ink-800 hover:border-ink-300 hover:bg-paper-50',
        ghost: 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
        danger: 'border border-rose-300 bg-paper-white text-rose-700 hover:bg-rose-50',
      },
      size: {
        default: 'h-9 px-3.5',
        sm: 'h-8 px-2.5 text-xs',
        lg: 'h-10 px-4',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>

export function Button({ className, variant, size, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
}