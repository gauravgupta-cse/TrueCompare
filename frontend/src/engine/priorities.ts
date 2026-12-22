
export type Priority =
  | 'Everyday'
  | 'Gaming'
  | 'Camera'
  | 'Battery'
  | 'Value'

export type ScoringCategory =
  | 'display'
  | 'performance'
  | 'camera'
  | 'battery'
  | 'buildAndSoftware'
  | 'connectivity'
  | 'price'

export type PriorityWeights = Readonly<
  Record<ScoringCategory, number>
>

export const PRIORITY_WEIGHTS: Readonly<
  Record<Priority, PriorityWeights>
> = {
  Everyday: {
    display: 20,
    performance: 20,
    camera: 15,
    battery: 20,
    buildAndSoftware: 15,
    connectivity: 5,
    price: 5,
  },

  Gaming: {
    display: 25,
    performance: 45,
    camera: 5,
    battery: 15,
    buildAndSoftware: 5,
    connectivity: 5,
    price: 0,
  },

  Camera: {
    display: 10,
    performance: 10,
    camera: 50,
    battery: 15,
    buildAndSoftware: 10,
    connectivity: 5,
    price: 0,
  },

  Battery: {
    display: 10,
    performance: 10,
    camera: 5,
    battery: 55,
    buildAndSoftware: 10,
    connectivity: 5,
    price: 5,
  },

  Value: {
    display: 15,
    performance: 20,
    camera: 15,
    battery: 20,
    buildAndSoftware: 10,
    connectivity: 5,
    price: 15,
  },
}

export function getPriorityWeights(
  priority: Priority,
): PriorityWeights {
  return PRIORITY_WEIGHTS[priority]
}

export function validateWeights(
  weights: PriorityWeights,
): boolean {
  const values = Object.values(weights)

  const validValues = values.every(
    (value) =>
      Number.isFinite(value) &&
      value >= 0 &&
      value <= 100,
  )

  const total = values.reduce(
    (sum, value) => sum + value,
    0,
  )

  return validValues && total === 100
}

for (const priority of Object.keys(
  PRIORITY_WEIGHTS,
) as Priority[]) {
  if (!validateWeights(PRIORITY_WEIGHTS[priority])) {
    throw new Error(
      `Invalid scoring weights for ${priority}`,
    )
  }
}
