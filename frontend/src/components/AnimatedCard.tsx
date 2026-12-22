
import type { ReactNode } from 'react'

import {
  motion,
  useReducedMotion,
} from 'motion/react'

import {
  productCardVariants,
  fadeUpVariants,
  reducedMotionVariants,
} from '../styles/animations'

type AnimatedCardProps = {
  children: ReactNode
  className?: string
  variant?: 'product' | 'panel'
  hoverEffect?: boolean
  delay?: number
}

function AnimatedCard({
  children,
  className = '',
  variant = 'panel',
  hoverEffect = false,
  delay = 0,
}: AnimatedCardProps) {
  const shouldReduceMotion = useReducedMotion()

  const selectedVariants = shouldReduceMotion
    ? reducedMotionVariants
    : variant === 'product'
      ? productCardVariants
      : fadeUpVariants

  return (
    <motion.article
      className={`min-w-0 ${className}`}
      variants={selectedVariants}
      initial={
        shouldReduceMotion ? false : 'hidden'
      }
      animate="visible"
      whileHover={
        hoverEffect && !shouldReduceMotion
          ? {
              y: -4,
              transition: {
                type: 'spring',
                stiffness: 300,
                damping: 26,
              },
            }
          : undefined
      }
      transition={{
        delay: shouldReduceMotion ? 0 : delay,
      }}
    >
      {children}
    </motion.article>
  )
}

export default AnimatedCard
