
import type { ReactNode } from 'react'

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from 'motion/react'

import {
  tabVariants,
  expandVariants,
  reducedMotionVariants,
} from '../styles/animations'

// ==========================================
// COMPONENT TYPES
// ==========================================

type AnimatedPanelProps = {
  children: ReactNode
  panelKey?: string
  isOpen?: boolean
  variant?: 'fade' | 'expand'
  className?: string
  preserveState?: boolean
}

// ==========================================
// ANIMATED PANEL COMPONENT
// ==========================================

function AnimatedPanel({
  children,
  panelKey = 'panel',
  isOpen = true,
  variant = 'fade',
  className = '',
  preserveState = false,
}: AnimatedPanelProps) {
  const shouldReduceMotion = useReducedMotion()

  const selectedVariants = shouldReduceMotion
    ? reducedMotionVariants
    : variant === 'expand'
      ? expandVariants
      : tabVariants

  // Preserve internal component state when closed.
  // Useful for the AI Assistant conversation.

  if (preserveState) {
    return (
      <motion.div
        key={panelKey}
        initial={false}
        animate={
          isOpen
            ? {
                height: 'auto',
                opacity: 1,
              }
            : {
                height: 0,
                opacity: 0,
              }
        }
        transition={{
          duration: shouldReduceMotion ? 0 : 0.3,
          ease: 'easeInOut',
        }}
        inert={!isOpen}
        aria-hidden={!isOpen}
        className={`min-w-0 overflow-hidden ${className}`}
      >
        {children}
      </motion.div>
    )
  }

  // Animate content when switching between tabs.

  return (
    <AnimatePresence
      mode="wait"
      initial={false}
    >
      {isOpen && (
        <motion.div
          key={panelKey}
          variants={selectedVariants}
          initial={
            shouldReduceMotion ? false : 'hidden'
          }
          animate="visible"
          exit="exit"
          className={`
            min-w-0
            ${variant === 'expand' ? 'overflow-hidden' : ''}
            ${className}
          `}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default AnimatedPanel
