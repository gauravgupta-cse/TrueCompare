import type {
  SerpApiShoppingItem,
} from '../schemas/serpapi-response.schema.js'

export type ProductCondition =
  | 'NEW'
  | 'REFURBISHED'
  | 'USED'
  | 'UNKNOWN'

export interface NormalizedCondition {
  condition: ProductCondition
  evidence: string[]
  warnings: string[]
}

export function normalizeCondition(
  item: SerpApiShoppingItem
): NormalizedCondition {
  // Only title and the explicit provider condition field are
  // considered reliable enough to classify product condition.
  // Descriptions and extensions can contain unrelated text.
  const fields = [
    item.title,
    item.second_hand_condition,
  ].filter(
    (value): value is string =>
      typeof value === 'string' && value.trim().length > 0
  )

  const evidence: string[] = []
  const warnings: string[] = []

  const patterns = {
    refurbished:
      /\b(refurbished|renewed|reconditioned|remanufactured)\b/i,

    used:
      /\b(used|pre[- ]?owned|second[- ]?hand)\b/i,

    new:
      /\b(brand[- ]new|factory[- ]sealed|unused)\b/i,

    openBox:
      /\b(open[- ]box|unboxed|demo unit)\b/i,
  }

  const refurbished = fields.filter(
    value => patterns.refurbished.test(value)
  )

  const used = fields.filter(
    value => patterns.used.test(value)
  )

  const newProduct = fields.filter(
    value => patterns.new.test(value)
  )

  const openBox = fields.filter(
    value => patterns.openBox.test(value)
  )

  if (
    item.second_hand_condition?.trim().toLowerCase() === 'new'
  ) {
    newProduct.push(item.second_hand_condition)
  }

  evidence.push(
    ...refurbished,
    ...used,
    ...newProduct,
    ...openBox
  )

  const createResult = (
    condition: ProductCondition
  ): NormalizedCondition => ({
    condition,
    evidence: [...new Set(evidence)],
    warnings: [...new Set(warnings)],
  })

  const conditionSignalCount = [
    refurbished,
    used,
    newProduct,
    openBox,
  ].filter(signals => signals.length > 0).length

  if (conditionSignalCount > 1) {
    warnings.push(
      'Conflicting product condition signals.'
    )

    return createResult('UNKNOWN')
  }

  if (refurbished.length > 0) {
    return createResult('REFURBISHED')
  }

  if (used.length > 0) {
    return createResult('USED')
  }

  if (openBox.length > 0) {
    warnings.push(
      'Open-box product requires condition verification.'
    )

    return createResult('UNKNOWN')
  }

  if (newProduct.length > 0) {
    return createResult('NEW')
  }

  warnings.push(
    'Product condition could not be established.'
  )

  return createResult('UNKNOWN')
}