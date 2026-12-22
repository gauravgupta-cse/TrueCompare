
import type {
  ComponentPropsWithoutRef,
  ReactNode,
} from 'react'

import {
  motion,
  useReducedMotion,
} from 'motion/react'

import { buttonVariants } from '../styles/animations'

// ==========================================
// BUTTON TYPES
// ==========================================

type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'

type ButtonSize =
  | 'sm'
  | 'md'
  | 'lg'
  | 'icon'

type AnimatedButtonProps = Omit<
  ComponentPropsWithoutRef<typeof motion.button>,
  | 'children'
  | 'className'
  | 'variants'
  | 'initial'
  | 'animate'
  | 'whileHover'
  | 'whileTap'
> & {
  children: ReactNode
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  fullWidth?: boolean
  loading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

// ==========================================
// BUTTON DESIGN VARIANTS
// ==========================================

const variantStyles: Record<ButtonVariant, string> = {
  primary: `
    border border-transparent
    bg-petrol
    text-white
    hover:bg-[#24494B]
  `,

  secondary: `
    border border-[#B8C7BE]
    bg-jade
    text-petrol
    hover:bg-[#B6D9C7]
  `,

  outline: `
    border border-mineral
    bg-white
    text-petrol
    hover:bg-porcelain
    hover:border-petrol/30
  `,

  ghost: `
    border border-transparent
    bg-transparent
    text-slate-muted
    hover:bg-sage
    hover:text-petrol
  `,

  danger: `
    border border-[#E7C4C4]
    bg-[#FFF1F1]
    text-[#A63D3D]
    hover:bg-[#FCE1E1]
  `,
}

// ==========================================
// BUTTON SIZE CONFIGURATION
// ==========================================

const sizeStyles: Record<ButtonSize, string> = {
  sm: `
    min-h-10
    rounded-lg
    px-3
    py-2
    text-xs
  `,

  md: `
    min-h-11
    rounded-xl
    px-4
    py-2.5
    text-sm
  `,

  lg: `
    min-h-12
    rounded-xl
    px-6
    py-3
    text-base
  `,

  icon: `
    h-11
    w-11
    shrink-0
    rounded-xl
    p-0
  `,
}

// ==========================================
// LOADING SPINNER
// ==========================================

function LoadingSpinner() {
  return (
    <svg
      className="h-4 w-4 animate-spin motion-reduce:animate-none"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="3"
        opacity="0.25"
      />

      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  )
}

// ==========================================
// ANIMATED BUTTON COMPONENT
// ==========================================

function AnimatedButton({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  fullWidth = false,
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  type = 'button',
  ...props
}: AnimatedButtonProps) {
  const shouldReduceMotion = useReducedMotion()

  const isDisabled = disabled || loading

  const allowAnimation =
    !shouldReduceMotion && !isDisabled

  return (
    <motion.button
      {...props}
      type={type}
      disabled={isDisabled}
      aria-busy={loading}
      variants={buttonVariants}
      initial={false}
      animate="idle"
      whileHover={
        allowAnimation ? 'hover' : undefined
      }
      whileTap={
        allowAnimation ? 'tap' : undefined
      }
      className={`
        inline-flex
        items-center
        justify-center
        gap-2
        font-semibold
        leading-none
        select-none
        transition-colors
        duration-200
        focus-visible:outline-2
        focus-visible:outline-offset-2
        focus-visible:outline-[#356B60]
        disabled:cursor-not-allowed
        disabled:opacity-50

        ${variantStyles[variant]}
        ${sizeStyles[size]}

        ${fullWidth ? 'w-full' : ''}

        ${className}
      `}
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        leftIcon && (
          <span
            className="flex shrink-0 items-center"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )
      )}

      <span className="min-w-0">
        {children}
      </span>

      {!loading && rightIcon && (
        <span
          className="flex shrink-0 items-center"
          aria-hidden="true"
        >
          {rightIcon}
        </span>
      )}
    </motion.button>
  )
}

export default AnimatedButton
