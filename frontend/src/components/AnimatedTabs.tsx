
import { useId, useRef } from 'react'
import type { KeyboardEvent } from 'react'

import {
  motion,
  useReducedMotion,
} from 'motion/react'

import { springTransition } from '../styles/animations'

type AnimatedTabsProps<T extends string> = {
  tabs: readonly T[]
  activeTab: T
  onChange: (tab: T) => void
  className?: string
}

function AnimatedTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  className = '',
}: AnimatedTabsProps<T>) {
  const shouldReduceMotion = useReducedMotion()

  const indicatorId = useId()

  const buttonRefs = useRef<
    (HTMLButtonElement | null)[]
  >([])

  function selectTab(tab: T, index: number) {
    onChange(tab)

    buttonRefs.current[index]?.scrollIntoView({
      behavior: shouldReduceMotion
        ? 'instant'
        : 'smooth',

      block: 'nearest',
      inline: 'nearest',
    })
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex = index

    switch (event.key) {
      case 'ArrowRight':
        nextIndex = (index + 1) % tabs.length
        break

      case 'ArrowLeft':
        nextIndex =
          (index - 1 + tabs.length) % tabs.length
        break

      case 'Home':
        nextIndex = 0
        break

      case 'End':
        nextIndex = tabs.length - 1
        break

      default:
        return
    }

    event.preventDefault()

    buttonRefs.current[nextIndex]?.focus({
      preventScroll: true,
    })

    selectTab(tabs[nextIndex], nextIndex)
  }

  return (
    <div
      className={`
        min-w-0
        overflow-x-auto
        rounded-panel
        border
        border-mineral
        bg-white
        p-1.5
        ${className}
      `}
    >
      <div
        role="group"
        aria-label="Comparison sections"
        className="
          flex
          min-w-max
          items-center
          gap-1
        "
      >
        {tabs.map((tab, index) => {
          const isActive = activeTab === tab

          return (
            <button
              key={tab}
              ref={(element) => {
                buttonRefs.current[index] = element
              }}
              type="button"
              aria-pressed={isActive}
              onClick={() =>
                selectTab(tab, index)
              }
              onKeyDown={(event) =>
                handleKeyDown(event, index)
              }
              className={`
                relative
                isolate
                min-h-11
                shrink-0
                whitespace-nowrap
                rounded-xl
                px-4
                py-2.5
                text-sm
                font-medium
                transition-colors
                sm:px-5
                ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-muted hover:bg-porcelain hover:text-petrol'
                }
              `}
            >

              {/* ACTIVE TAB BACKGROUND */}

              {isActive && (
                <motion.span
                  layoutId={
                    shouldReduceMotion
                      ? undefined
                      : indicatorId
                  }
                  initial={false}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : springTransition
                  }
                  className="
                    pointer-events-none
                    absolute
                    inset-0
                    -z-10
                    rounded-xl
                    bg-petrol
                  "
                />
              )}

              {/* TAB LABEL */}

              <span className="relative z-10">
                {tab}
              </span>

            </button>
          )
        })}
      </div>
    </div>
  )
}

export default AnimatedTabs
