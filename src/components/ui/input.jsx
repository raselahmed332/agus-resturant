import { Children, cloneElement, forwardRef, isValidElement, useId } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '../../lib/utils'

export const Input = forwardRef(function Input({ className, type = 'text', invalid, ...props }, ref) {
  return (
    <input
      ref={ref}
      type={type}
      aria-invalid={invalid || undefined}
      className={cn('input-base', className)}
      {...props}
    />
  )
})

export const Textarea = forwardRef(function Textarea(
  { className, rows = 4, invalid, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cn('textarea-base', className)}
      {...props}
    />
  )
})

export const Label = forwardRef(function Label({ className, children, required, ...props }, ref) {
  return (
    <label
      ref={ref}
      className={cn('mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted', className)}
      {...props}
    >
      {children}
      {required ? (
        <span className="ml-1 text-primary" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  )
})

export const Select = forwardRef(function Select(
  { className, children, invalid, wrapperClassName, ...props },
  ref,
) {
  return (
    <span className={cn('relative block w-full', wrapperClassName)}>
      <select
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn('input-base appearance-none pr-11', className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
      />
    </span>
  )
})

const FORM_CONTROL_TYPES = new Set([Input, Textarea, Select])

function isFormControl(child) {
  if (!isValidElement(child)) return false
  if (FORM_CONTROL_TYPES.has(child.type)) return true
  return typeof child.type === 'string' && ['input', 'textarea', 'select'].includes(child.type)
}

/**
 * Label + control + hint/error with real associations: the label gets an
 * htmlFor pointing at the control (auto-generated id when the control has
 * none), and hint/error are wired via aria-describedby with aria-invalid
 * on error. Only a single form-control child is cloned; composite children
 * render untouched (pass htmlFor explicitly for those).
 */
export function Field({ label, error, hint, required, className, children, htmlFor }) {
  const autoId = useId()
  const controlId = htmlFor || autoId
  const errorId = `${controlId}-error`
  const hintId = `${controlId}-hint`

  let control = children
  let labelTarget = htmlFor
  const onlyChild = Children.count(children) === 1 ? Children.only(children) : null
  if (onlyChild && isFormControl(onlyChild)) {
    const describedBy = [
      onlyChild.props['aria-describedby'],
      error ? errorId : null,
      !error && hint ? hintId : null,
    ]
      .filter(Boolean)
      .join(' ')
    labelTarget = onlyChild.props.id || controlId
    control = cloneElement(onlyChild, {
      id: labelTarget,
      // aria-required only: native `required` would newly block submits
      // in forms that do their own validation.
      'aria-required': onlyChild.props['aria-required'] ?? (required || undefined),
      'aria-invalid': onlyChild.props['aria-invalid'] ?? (error ? true : undefined),
      'aria-describedby': describedBy || undefined,
    })
  }

  return (
    <div className={cn('w-full', className)}>
      {label ? (
        <Label htmlFor={labelTarget} required={required}>
          {label}
        </Label>
      ) : null}
      {control}
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
      {!error && hint ? (
        <p id={hintId} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
