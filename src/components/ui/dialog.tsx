import { useEffect, type ReactNode } from 'react'
import { cn } from '../../lib/utils.ts'

interface DialogProps {
  open: boolean
  onClose: () => void
  title?: string
  description?: string
  children: ReactNode
  className?: string
}

export function Dialog({ open, onClose, title, description, children, className }: DialogProps) {
  useEffect(() => {
    if (!open) {
      return
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) {
    return null
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="close overlay"
        className="absolute inset-0 bg-ink-950/50"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'relative z-10 max-h-full w-full max-w-lg overflow-auto rounded-[var(--panel-radius)] border border-ink-200 border-t-2 border-t-vermilion-600 bg-paper-white p-5 shadow-xl',
          className,
        )}
      >
        {title ? <h2 className="font-display text-lg font-semibold text-ink-900">{title}</h2> : null}
        {description ? <p className="mt-1 text-sm text-ink-500">{description}</p> : null}
        <div className={title || description ? 'mt-4' : undefined}>{children}</div>
      </div>
    </div>
  )
}
