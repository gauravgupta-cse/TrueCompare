export interface ExtractedIdentity {
  originalTitle: string
  normalizedTitle: string
  brand: string | null
  model: string | null
  edition: string | null
  ram: string | null
  storage: string | null
  connectivity: string | null
  warnings: string[]
}

const knownBrands = [
  'Samsung',
  'Apple',
  'OnePlus',
  'Xiaomi',
  'Redmi',
  'POCO',
  'Realme',
  'Vivo',
  'iQOO',
  'OPPO',
  'Motorola',
  'Nothing',
  'Google',
  'Sony',
  'Lenovo',
  'ASUS',
  'Acer',
  'Dell',
  'HP',
  'LG',
  'boAt',
  'JBL',
]

function normalizeTitle(title: string): string {
  return title
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim()
}

function normalizeCapacity(
  value: string
): string {
  return value
    .replace(/\s+/g, '')
    .toUpperCase()
}

export function extractProductIdentity(
  title: string
): ExtractedIdentity {

  const normalizedTitle = normalizeTitle(title)
  const warnings: string[] = []

  const brand = knownBrands.find(
    value => new RegExp(
      `\\b${value}\\b`,
      'i'
    ).test(normalizedTitle)
  ) ?? null

  let model: string | null = null
  let edition: string | null = null

  const galaxyMatch = normalizedTitle.match(
    /\bGalaxy\s+([SAMFZ])\s*(\d{1,3})(?:\s*(Ultra|Plus|FE|Edge|\+))?(?![a-z0-9])/i
  )

  const iphoneMatch = normalizedTitle.match(
    /\biPhone\s+(\d{1,2})(?:\s*(Pro\s+Max|Pro|Plus|Mini|e))?\b/i
  )

  const pixelMatch = normalizedTitle.match(
    /\bPixel\s+(\d{1,2})(?:\s*(Pro\s+XL|Pro|XL|a))?\b/i
  )

  if (galaxyMatch) {
    model = `Galaxy ${galaxyMatch[1].toUpperCase()}${galaxyMatch[2]}`

    edition = galaxyMatch[3]
      ?.toUpperCase() ?? null

  } else if (iphoneMatch) {
    model = `iPhone ${iphoneMatch[1]}`

    edition = iphoneMatch[2]
      ?.toUpperCase() ?? null

  } else if (pixelMatch) {
    model = `Pixel ${pixelMatch[1]}`

    edition = pixelMatch[2]
      ?.toUpperCase() ?? null
  }

  if (edition === '+') {
    edition = 'PLUS'
  }

  const ramMatch = normalizedTitle.match(
    /\b(\d+\s*GB)\s*(?:of\s+)?RAM\b|\bRAM\s*[:\-]?\s*(\d+\s*GB)\b/i
  )

  let ram = ramMatch
    ? normalizeCapacity(
        ramMatch[1] ?? ramMatch[2]
      )
    : null

  const storageMatch = normalizedTitle.match(
    /\b(\d+(?:\.\d+)?\s*(?:GB|TB))\s*(?:ROM|Storage|SSD)\b|\b(?:ROM|Storage|SSD)\s*[:\-]?\s*(\d+(?:\.\d+)?\s*(?:GB|TB))\b/i
  )

  let storage = storageMatch
    ? normalizeCapacity(
        storageMatch[1] ?? storageMatch[2]
      )
    : null

  const pairMatch = normalizedTitle.match(
    /\b(\d+\s*GB)\s*(?:RAM\s*)?(?:\+|\/)\s*(\d+(?:\.\d+)?\s*(?:GB|TB))\b/i
  )

  if (pairMatch) {
    const first = normalizeCapacity(pairMatch[1])
    const second = normalizeCapacity(pairMatch[2])

    const firstLooksLikeRam =
      first.endsWith('GB') &&
      Number.parseInt(first) <= 32

    const secondLooksLikeStorage =
      second.endsWith('TB') ||
      (
        second.endsWith('GB') &&
        Number.parseInt(second) >= 64
      )

    if (firstLooksLikeRam && secondLooksLikeStorage) {
      const ramMatchesPair =
        ram !== null &&
        normalizeCapacity(ram) === first

      const storageMatchesPair =
        storage !== null &&
        normalizeCapacity(storage) === second

      if (ramMatchesPair && !storage) {
        storage = second
      } else if (storageMatchesPair && !ram) {
        ram = first
      } else if (!ramMatchesPair || !storageMatchesPair) {
        if (ram !== null && !ramMatchesPair) {
          ram = null
        }

        if (storage !== null && !storageMatchesPair) {
          storage = null
        }

        warnings.push(
          'Conflicting capacity signals detected; RAM and storage require confirmation.'
        )
      }
    }
  }
  // Infer storage when a phone model has exactly one
  // unambiguous, storage-sized capacity in its title.
  if (!storage && model && !pairMatch) {
    const capacityMatches = [
      ...normalizedTitle.matchAll(
        /\b(\d+(?:\.\d+)?\s*(?:GB|TB))\b/gi
      ),
    ]

    if (capacityMatches.length === 1) {
      const capacity = normalizeCapacity(capacityMatches[0][1])
      const numericCapacity = Number.parseFloat(capacity)

      if (
        capacity.endsWith('TB') ||
        (capacity.endsWith('GB') && numericCapacity >= 64)
      ) {
        storage = capacity
      }
    }
  }
  const connectivityMatch =
    normalizedTitle.match(/\b(5G|4G|LTE)\b/gi)

  const connectivityValues = [
    ...new Set(
      (connectivityMatch ?? []).map(
        value => value.toUpperCase()
      )
    ),
  ]

  const connectivity =
    connectivityValues.length === 1
      ? connectivityValues[0]
      : null

  if (!brand) {
    warnings.push('Brand could not be identified.')
  }

  if (!model) {
    warnings.push('Model could not be identified.')
  }

  if (!storage) {
    warnings.push('Storage capacity not confirmed.')
  }

  if (connectivityValues.length > 1) {
    warnings.push('Multiple connectivity signals.')
  }

  return {
    originalTitle: title,
    normalizedTitle,
    brand,
    model,
    edition,
    ram,
    storage,
    connectivity,
    warnings,
  }
}
