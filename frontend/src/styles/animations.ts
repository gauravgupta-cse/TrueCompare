
import type { Variants, Transition } from 'motion/react'

// ==========================================
// CENTRALIZED ANIMATION TIMINGS
// ==========================================

export const duration = {
  fast: 0.15,
  normal: 0.3,
  slow: 0.5,
  entrance: 0.6,
}

export const easing = {
  smooth: [0.22, 1, 0.36, 1] as const,
  standard: [0.4, 0, 0.2, 1] as const,
}

// ==========================================
// REUSABLE TRANSITIONS
// ==========================================

export const smoothTransition: Transition = {
  duration: duration.normal,
  ease: easing.smooth,
}

export const springTransition: Transition = {
  type: 'spring',
  stiffness: 300,
  damping: 26,
  mass: 0.8,
}

// ==========================================
// PAGE ENTRANCE
// ==========================================

export const pageVariants: Variants = {
  hidden: {
    opacity: 0,
  },

  visible: {
    opacity: 1,
    transition: {
      duration: duration.slow,
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
}

// ==========================================
// STAGGERED CONTAINER
// ==========================================

export const staggerVariants: Variants = {
  hidden: {},

  visible: {
    transition: {
      staggerChildren: 0.09,
    },
  },
}

// ==========================================
// FADE UP ANIMATION
// ==========================================

export const fadeUpVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 16,
  },

  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: duration.slow,
      ease: easing.smooth,
    },
  },
}

// ==========================================
// PRODUCT CARD ANIMATION
// ==========================================

export const productCardVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 20,
    scale: 0.98,
  },

  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: springTransition,
  },

  hover: {
    y: -4,
    transition: springTransition,
  },
}

// ==========================================
// TAB CONTENT TRANSITION
// ==========================================

export const tabVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 6,
  },

  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.25,
      ease: easing.smooth,
    },
  },

  exit: {
    opacity: 0,
    y: -4,
    transition: {
      duration: 0.12,
    },
  },
}

// ==========================================
// EXPANDABLE PANELS
// ==========================================

export const expandVariants: Variants = {
  hidden: {
    opacity: 0,
    height: 0,
  },

  visible: {
    opacity: 1,
    height: 'auto',
    transition: {
      duration: 0.35,
      ease: easing.smooth,
    },
  },

  exit: {
    opacity: 0,
    height: 0,
    transition: {
      duration: 0.2,
      ease: easing.standard,
    },
  },
}

// ==========================================
// BUTTON MICRO-INTERACTIONS
// ==========================================

export const buttonVariants: Variants = {
  idle: {
    scale: 1,
  },

  hover: {
    scale: 1.025,
    transition: springTransition,
  },

  tap: {
    scale: 0.97,
    transition: {
      duration: duration.fast,
    },
  },
}

// ==========================================
// PHONE FLOATING EFFECT
// ==========================================

export const phoneFloatVariants: Variants = {
  idle: {
    y: 0,
  },

  floating: {
    y: [0, -5, 0],
    transition: {
      duration: 4.5,
      ease: 'easeInOut',
      repeat: Infinity,
    },
  },
}

// ==========================================
// MESSAGE ENTRANCE
// ==========================================

export const messageVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 8,
    scale: 0.99,
  },

  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: smoothTransition,
  },
}

// ==========================================
// REDUCED MOTION
// ==========================================

export const reducedMotionVariants: Variants = {
  hidden: {
    opacity: 1,
  },

  visible: {
    opacity: 1,
    transition: {
      duration: 0,
    },
  },

  exit: {
    opacity: 1,
    transition: {
      duration: 0,
    },
  },
}
