import { forwardRef } from 'react'
import { cn } from '../../lib/utils'

export const Input = forwardRef(function Input({ className, type = 'text', ...props }, ref) {
  return <input ref={ref} type={type} className={cn('input-base', className)} {...props} />
})

export const Textarea = forwardRef(function Textarea({ className, rows = 4, ...props }, ref) {
  return <textarea ref={ref} rows={rows} className={cn('textarea-base', className)} {...props} />
})

export const Label = forwardRef(function Label({ className, children, required, ...props }, ref) {
  return (
    <label
      ref={ref}
      className={cn('mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted', className)}
      {...props}
    >
      {children}
      {required ? <span className="ml-1 text-primary">*</span> : null}
    </label>
  )
})

export const Select = forwardRef(function Select({ className, children, ...props }, ref) {
  return (
    <select ref={ref} className={cn('input-base appearance-none pr-9', className)} {...props}>
      {children}
    </select>
  )
})

export function Field({ label, error, hint, required, className, children, htmlFor }) {
  return (
    <div className={cn('w-full', className)}>
      {label ? (
        <Label htmlFor={htmlFor} required={required}>
          {label}
        </Label>
      ) : null}
      {children}
      {error ? <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{error}</p> : null}
      {!error && hint ? <p className="mt-1.5 text-xs text-muted">{hint}</p> : null}
    </div>
  )
}
