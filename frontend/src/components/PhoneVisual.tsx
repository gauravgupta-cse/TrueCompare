
import type { CSSProperties, PointerEvent } from 'react'

import {
  motion,
  useMotionValue,
  useSpring,
  useReducedMotion,
} from 'motion/react'

type PhoneVisualProps = {
  variant?: 'sage' | 'glacier'
}

const palettes = {
  sage: {
    body: '#839E96',
    edge: '#435E56',
    light: '#D4E8DB',
    dark: '#284D43',
    glow: '#C8E5D5',
  },

  glacier: {
    body: '#8299AD',
    edge: '#465C70',
    light: '#DCE9F5',
    dark: '#263D56',
    glow: '#DCE5EA',
  },
}

function PhoneVisual({
  variant = 'sage',
}: PhoneVisualProps) {
  const palette = palettes[variant]

  const shouldReduceMotion = useReducedMotion()

  const rotateX = useMotionValue(0)
  const rotateY = useMotionValue(0)

  const springConfig = {
    stiffness: 180,
    damping: 22,
    mass: 0.7,
  }

  const smoothRotateX = useSpring(
    rotateX,
    springConfig,
  )

  const smoothRotateY = useSpring(
    rotateY,
    springConfig,
  )

  const themeStyles = {
    '--phone-body': palette.body,
    '--phone-edge': palette.edge,
    '--phone-light': palette.light,
    '--phone-dark': palette.dark,
    '--phone-glow': palette.glow,
  } as CSSProperties

  function handlePointerMove(
    event: PointerEvent<HTMLDivElement>,
  ) {
    if (
      shouldReduceMotion ||
      event.pointerType !== 'mouse'
    ) {
      return
    }

    const rect =
      event.currentTarget.getBoundingClientRect()

    const x =
      (event.clientX - rect.left) / rect.width

    const y =
      (event.clientY - rect.top) / rect.height

    rotateX.set((0.5 - y) * 16)
    rotateY.set((x - 0.5) * 20)
  }

  function resetRotation() {
    rotateX.set(0)
    rotateY.set(0)
  }

  return (
    <div
      className="phone-visual"
      style={themeStyles}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetRotation}
      onPointerCancel={resetRotation}
      aria-hidden="true"
    >

      {/* AMBIENT LIGHT */}

      <div className="phone-ambient-glow" />

      {/* DYNAMIC GROUND SHADOW */}

      <motion.div
        className="phone-ground-shadow"
        animate={
          shouldReduceMotion
            ? undefined
            : {
                scaleX: [1, 0.9, 1],
                opacity: [0.8, 0.55, 0.8],
              }
        }
        transition={{
          duration: 4.5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* FLOATING ANIMATION LAYER */}

      <motion.div
        className="phone-float-layer"
        style={{
          transformStyle: 'preserve-3d',
        }}
        animate={
          shouldReduceMotion
            ? undefined
            : {
                y: [0, -5, 0],
              }
        }
        transition={{
          duration: 4.5,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: variant === 'glacier' ? 0.4 : 0,
        }}
      >

        {/* INTERACTIVE 3D TILT LAYER */}

        <motion.div
          className="phone-tilt-layer"
          style={{
            rotateX: shouldReduceMotion
              ? 0
              : smoothRotateX,

            rotateY: shouldReduceMotion
              ? 0
              : smoothRotateY,

            transformStyle: 'preserve-3d',
          }}
        >

          <div className="phone-device-group">

            {/* BACK VIEW */}

            <div className="phone-back">

              <div className="phone-back-surface" />

              <div className="phone-camera-module">

                <div className="phone-camera-lens" />

                <div className="phone-camera-lens" />

                <div className="phone-camera-lens" />

                <div className="phone-camera-flash" />

              </div>

              <div className="phone-brand-mark">
                T
              </div>

              <div className="phone-volume-button" />

              <div className="phone-power-button" />

              <div className="phone-back-reflection" />

            </div>

            {/* FRONT VIEW */}

            <div className="phone-front">

              <div className="phone-screen">

                <div className="phone-wallpaper">

                  <div className="phone-wallpaper-orb orb-one" />

                  <div className="phone-wallpaper-orb orb-two" />

                  <div className="phone-wallpaper-orb orb-three" />

                </div>

                <div className="phone-punch-hole" />

                <div className="phone-screen-reflection" />

                <div className="phone-home-indicator" />

              </div>

              <div className="phone-front-edge" />

            </div>

          </div>

        </motion.div>

      </motion.div>

    </div>
  )
}

export default PhoneVisual
