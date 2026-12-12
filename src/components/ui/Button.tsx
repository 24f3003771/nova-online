import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { forwardRef } from 'react'
import type { ButtonHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'

export function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs))
}

type ButtonVariant = 'primary' | 'accent' | 'outline' | 'ghost' | 'danger' | 'success' | 'warning'
type ButtonSize = 'sm' | 'md' | 'lg' | 'xl'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  icon?: React.ReactNode
  fullWidth?: boolean
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: 'bg-nova-primary text-white hover:bg-nova-primary-light',
  accent: 'bg-festiveGold text-nova-text hover:bg-[#FFD24D]',
  outline: 'bg-white text-nova-primary border-2 border-nova-primary/40 hover:border-nova-primary',
  ghost: 'bg-transparent text-nova-text-dim hover:text-nova-text hover:bg-nova-ink/5',
  danger: 'bg-red-700 text-white hover:bg-red-800',
  success: 'bg-nova-success text-white hover:bg-[#0F5A2E]',
  warning: 'bg-amber-100 text-amber-900 hover:bg-amber-200',
}

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 text-sm rounded-full gap-1.5',
  md: 'px-5 py-2.5 text-sm rounded-full gap-2 min-h-[44px]',
  lg: 'px-6 py-3 text-base rounded-full gap-2',
  xl: 'px-8 py-4 text-lg rounded-full gap-3',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      icon,
      fullWidth = false,
      children,
      className,
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={props.type || 'button'}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center font-bold transition-all duration-200',
          'cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed',
          'active:scale-[0.98]',
          variantStyles[variant],
          sizeStyles[size],
          fullWidth && 'w-full',
          className
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="animate-spin" size={size === 'sm' ? 14 : size === 'xl' ? 20 : 16} />
        ) : (
          icon
        )}
        {children}
      </button>
    )
  }
)

Button.displayName = 'Button'
