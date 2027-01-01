import { forwardRef } from 'react'
import { cva } from 'class-variance-authority'
import { cn } from '../../lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-ring disabled:pointer-events-none disabled:opacity-50 no-tap-highlight active:translate-y-px',
  {
    variants: {
      variant: {
        default: 'bg-primary text-white shadow-sm hover:bg-primary-hover',
        secondary: 'border border-border-strong/60 bg-surface text-foreground hover:border-primary/40 hover:bg-primary-soft',
        outline: 'border border-border-strong/60 bg-transparent text-foreground hover:border-primary/50 hover:bg-primary-soft',
        ghost: 'bg-transparent text-foreground hover:bg-surface',
        destructive: 'bg-red-600 text-white hover:bg-red-700',
        'destructive-outline':
          'border border-red-300 bg-transparent text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/30',
        link: 'min-h-[44px] bg-transparent px-1 text-primary underline-offset-4 hover:underline',
        dark: 'bg-[#171313] text-white hover:bg-primary',
      },
      size: {
        sm: 'h-10 px-3.5 text-[13px]',
        default: 'h-11 px-5',
        lg: 'h-12 px-7 text-[15px]',
        icon: 'h-11 w-11',
        'icon-sm': 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export const Button = forwardRef(function Button(
  { className, variant, size, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
})

export { buttonVariants }
