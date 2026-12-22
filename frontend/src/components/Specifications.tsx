
import { useState } from 'react'
import type { Phone } from '../schemas/phone.schema'

type SpecificationsProps = {
  firstPhone: Phone
  secondPhone: Phone
}

type SpecRow = {
  label: string
  description: string
  getValue: (phone: Phone) => string | number | boolean
  unit?: string
}

type SpecCategory = {
  id: string
  title: string
  description: string
  rows: SpecRow[]
}

const categories: SpecCategory[] = [
  {
    id: 'display',
    title: 'Display',
    description: 'Screen quality and viewing experience',
    rows: [
      {
        label: 'Display type',
        description: 'The screen panel technology.',
        getValue: (phone) => phone.display.type,
      },
      {
        label: 'Screen size',
        description: 'Diagonal measurement of the display.',
        getValue: (phone) => phone.display.sizeInches,
        unit: 'inches',
      },
      {
        label: 'Resolution',
        description: 'Number of pixels on the screen.',
        getValue: (phone) => phone.display.resolution,
      },
      {
        label: 'Refresh rate',
        description: 'How frequently the screen refreshes. Higher rates can make scrolling smoother.',
        getValue: (phone) => phone.display.refreshRateHz,
        unit: 'Hz',
      },
      {
        label: 'Peak brightness',
        description: 'Maximum stated brightness. Actual outdoor visibility may differ.',
        getValue: (phone) => phone.display.peakBrightnessNits,
        unit: 'nits',
      },
    ],
  },

  {
    id: 'performance',
    title: 'Performance',
    description: 'Processing power, memory and storage',
    rows: [
      {
        label: 'Processor',
        description: 'The chipset responsible for processing tasks.',
        getValue: (phone) => phone.performance.processor,
      },
      {
        label: 'RAM',
        description: 'Memory available for running applications.',
        getValue: (phone) => phone.performance.ramGB,
        unit: 'GB',
      },
      {
        label: 'Storage',
        description: 'Internal capacity for applications and files.',
        getValue: (phone) => phone.performance.storageGB,
        unit: 'GB',
      },
      {
        label: 'Storage type',
        description: 'Storage technology that influences data transfer speed.',
        getValue: (phone) => phone.performance.storageType,
      },
    ],
  },

  {
    id: 'camera',
    title: 'Camera',
    description: 'Photography and video capabilities',
    rows: [
      {
        label: 'Main camera',
        description: 'Main camera resolution. More megapixels do not guarantee better photographs.',
        getValue: (phone) => phone.camera.mainMP,
        unit: 'MP',
      },
      {
        label: 'Ultrawide camera',
        description: 'Camera designed to capture a wider field of view.',
        getValue: (phone) => phone.camera.ultrawideMP,
        unit: 'MP',
      },
      {
        label: 'Front camera',
        description: 'Camera used for selfies and video calls.',
        getValue: (phone) => phone.camera.frontMP,
        unit: 'MP',
      },
      {
        label: 'Optical stabilization',
        description: 'OIS helps compensate for physical camera movement.',
        getValue: (phone) => phone.camera.ois,
      },
      {
        label: 'Video recording',
        description: 'Listed video resolution and frame rate.',
        getValue: (phone) => phone.camera.videoRecording,
      },
    ],
  },

  {
    id: 'battery',
    title: 'Battery',
    description: 'Battery capacity and charging features',
    rows: [
      {
        label: 'Battery capacity',
        description: 'Stored electrical charge. Real battery life also depends on efficiency and usage.',
        getValue: (phone) => phone.battery.capacityMah,
        unit: 'mAh',
      },
      {
        label: 'Charging power',
        description: 'Maximum stated charging power. Actual charging time may differ.',
        getValue: (phone) => phone.battery.chargingWatts,
        unit: 'W',
      },
      {
        label: 'Wireless charging',
        description: 'Support for charging without a wired connection.',
        getValue: (phone) => phone.battery.wirelessCharging,
      },
    ],
  },

  {
    id: 'build',
    title: 'Build & Software',
    description: 'Physical design, durability and software support',
    rows: [
      {
        label: 'Weight',
        description: 'Physical weight of the device.',
        getValue: (phone) => phone.buildAndSoftware.weightGrams,
        unit: 'g',
      },
      {
        label: 'IP rating',
        description: 'Rated protection against dust and water under specified test conditions.',
        getValue: (phone) => phone.buildAndSoftware.ipRating,
      },
      {
        label: 'Operating system',
        description: 'The software platform running on the device.',
        getValue: (phone) => phone.buildAndSoftware.operatingSystem,
      },
      {
        label: 'OS updates',
        description: 'Listed duration of operating system update support.',
        getValue: (phone) => phone.buildAndSoftware.osUpdateYears,
        unit: 'years',
      },
      {
        label: 'Security updates',
        description: 'Listed duration of security patch support.',
        getValue: (phone) => phone.buildAndSoftware.securityUpdateYears,
        unit: 'years',
      },
    ],
  },

  {
    id: 'connectivity',
    title: 'Connectivity',
    description: 'Network and device connection features',
    rows: [
      {
        label: '5G support',
        description: 'Support for fifth-generation mobile networks.',
        getValue: (phone) => phone.connectivity.fiveG,
      },
      {
        label: 'Wi-Fi',
        description: 'Supported wireless networking standard.',
        getValue: (phone) => phone.connectivity.wifi,
      },
      {
        label: 'Bluetooth',
        description: 'Supported Bluetooth version.',
        getValue: (phone) => phone.connectivity.bluetooth,
      },
      {
        label: 'NFC',
        description: 'Short-range wireless communication used for compatible payments and other features.',
        getValue: (phone) => phone.connectivity.nfc,
      },
      {
        label: 'USB',
        description: 'Physical USB connection type.',
        getValue: (phone) => phone.connectivity.usb,
      },
    ],
  },
]

function formatValue(
  value: string | number | boolean,
  unit?: string,
) {
  if (typeof value === 'boolean') {
    return value ? 'Supported' : 'Not supported'
  }

  return unit ? `${value} ${unit}` : String(value)
}

function Specifications({
  firstPhone,
  secondPhone,
}: SpecificationsProps) {
  const [activeCategory, setActiveCategory] =
    useState('all')

  const [differencesOnly, setDifferencesOnly] =
    useState(false)

  const [showExplanations, setShowExplanations] =
    useState(false)

  const totalSpecifications = categories.reduce(
    (total, category) => total + category.rows.length,
    0,
  )

  const totalDifferences = categories.reduce(
    (total, category) =>
      total +
      category.rows.filter(
        (row) =>
          row.getValue(firstPhone) !==
          row.getValue(secondPhone),
      ).length,
    0,
  )

  const visibleCategories = categories
    .filter(
      (category) =>
        activeCategory === 'all' ||
        category.id === activeCategory,
    )
    .map((category) => ({
      ...category,
      rows: category.rows.filter(
        (row) =>
          !differencesOnly ||
          row.getValue(firstPhone) !==
            row.getValue(secondPhone),
      ),
    }))
    .filter((category) => category.rows.length > 0)

  return (
    <section className="space-y-4">

      {/* WORKSPACE HEADER */}

      <div className="premium-card p-5">

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">

          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-verified">
              COMPARISON MATRIX
            </p>

            <h2 className="mt-1 text-2xl font-bold text-petrol">
              Specifications
            </h2>

            <p className="mt-1 text-sm text-slate-muted">
              Understand what is different and why it matters.
            </p>
          </div>

          <div className="flex gap-3">

            <div className="rounded-xl bg-porcelain px-4 py-3">
              <p className="numeric-text text-xl font-bold text-petrol">
                {totalSpecifications}
              </p>
              <p className="text-xs text-slate-muted">
                Specifications
              </p>
            </div>

            <div className="rounded-xl bg-jade px-4 py-3">
              <p className="numeric-text text-xl font-bold text-petrol">
                {totalDifferences}
              </p>
              <p className="text-xs text-petrol">
                Differences
              </p>
            </div>

          </div>

        </div>

        {/* FILTER CONTROLS */}

        <div className="mt-5 flex flex-wrap gap-3 border-t border-mineral pt-4">

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-mineral px-3 py-2 text-sm">

            <input
              type="checkbox"
              checked={differencesOnly}
              onChange={(event) =>
                setDifferencesOnly(event.target.checked)
              }
              className="h-4 w-4 accent-petrol"
            />

            Differences only

          </label>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-mineral px-3 py-2 text-sm">

            <input
              type="checkbox"
              checked={showExplanations}
              onChange={(event) =>
                setShowExplanations(event.target.checked)
              }
              className="h-4 w-4 accent-petrol"
            />

            Explain specifications

          </label>

        </div>

      </div>

      {/* CATEGORY NAVIGATION */}

      <div className="overflow-x-auto rounded-panel border border-mineral bg-white p-2">

        <div
          role="group"
          aria-label="Specification categories"
          className="flex min-w-max gap-2"
        >

          <button
            onClick={() => setActiveCategory('all')}
            aria-pressed={activeCategory === 'all'}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
              activeCategory === 'all'
                ? 'bg-petrol text-white'
                : 'text-slate-muted hover:bg-porcelain'
            }`}
          >
            All specifications
          </button>

          {categories.map((category) => (

            <button
              key={category.id}
              onClick={() =>
                setActiveCategory(category.id)
              }
              aria-pressed={
                activeCategory === category.id
              }
              className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                activeCategory === category.id
                  ? 'bg-petrol text-white'
                  : 'text-slate-muted hover:bg-porcelain'
              }`}
            >
              {category.title}
            </button>

          ))}

        </div>

      </div>

      {/* SAMPLE DATA NOTICE */}

      {(firstPhone.isSample || secondPhone.isSample) && (
        <div className="rounded-xl border border-mineral bg-porcelain p-3 text-xs text-slate-muted">
          Sample specifications for demonstration only.
          These values are not verified real-world product facts.
        </div>
      )}

      {/* COMPARISON TABLES */}

      {visibleCategories.map((category) => (

        <article
          key={category.id}
          className="premium-card overflow-hidden"
        >

          {/* CATEGORY HEADER */}

          <div className="border-b border-mineral bg-white p-4">

            <h3 className="text-lg font-bold text-petrol">
              {category.title}
            </h3>

            <p className="mt-1 text-xs text-slate-muted">
              {category.description}
            </p>

          </div>

          <div className="overflow-x-auto">

            <table className="w-full min-w-[480px] table-fixed border-collapse text-left">

              <thead>

                <tr className="bg-porcelain text-xs">

                  <th
                    scope="col"
                    className="w-[34%] p-4 font-medium text-slate-muted"
                  >
                    Specification
                  </th>

                  <th
                    scope="col"
                    className="w-[33%] break-words bg-sage/60 p-4 font-semibold text-petrol"
                  >
                    {firstPhone.name}
                  </th>

                  <th
                    scope="col"
                    className="w-[33%] break-words bg-glacier/60 p-4 font-semibold text-petrol"
                  >
                    {secondPhone.name}
                  </th>

                </tr>

              </thead>

              <tbody>

                {category.rows.map((row) => {
                  const firstValue =
                    row.getValue(firstPhone)

                  const secondValue =
                    row.getValue(secondPhone)

                  const isDifferent =
                    firstValue !== secondValue

                  return (

                    <tr
                      key={row.label}
                      className="border-t border-mineral transition-colors hover:bg-porcelain/60"
                    >

                      <th
                        scope="row"
                        className="p-4 align-top text-sm font-medium"
                      >

                        <div className="flex flex-wrap items-center gap-2">

                          <span>{row.label}</span>

                          {isDifferent && (
                            <span className="rounded-full bg-jade px-2 py-0.5 text-[10px] font-medium text-petrol">
                              Different
                            </span>
                          )}

                        </div>

                        {showExplanations && (
                          <p className="mt-2 text-xs font-normal leading-relaxed text-slate-muted">
                            {row.description}
                          </p>
                        )}

                      </th>

                      <td className="numeric-text break-words p-4 align-top text-sm font-medium text-petrol">

                        {formatValue(
                          firstValue,
                          row.unit,
                        )}

                      </td>

                      <td className="numeric-text break-words p-4 align-top text-sm font-medium text-petrol">

                        {formatValue(
                          secondValue,
                          row.unit,
                        )}

                      </td>

                    </tr>

                  )
                })}

              </tbody>

            </table>

          </div>

        </article>

      ))}

      {/* EMPTY STATE */}

      {visibleCategories.length === 0 && (

        <div className="premium-card p-10 text-center">

          <h3 className="text-lg font-bold text-petrol">
            No differences found
          </h3>

          <p className="mt-2 text-sm text-slate-muted">
            The listed specifications in this category are identical.
          </p>

          <button
            onClick={() => setDifferencesOnly(false)}
            className="mt-4 rounded-xl bg-petrol px-5 py-2.5 text-sm text-white"
          >
            Show all specifications
          </button>

        </div>

      )}

      {/* TRANSPARENCY NOTICE */}

      <div className="rounded-panel border border-mineral bg-white p-4">

        <h3 className="text-sm font-bold text-petrol">
          Specifications are not the whole story.
        </h3>

        <p className="mt-1 text-xs leading-relaxed text-slate-muted">
          Higher numbers do not always mean a better product.
          Real-world performance, independent testing,
          source reliability and your personal priorities
          should also be considered.
        </p>

      </div>

    </section>
  )
}

export default Specifications
