import rawPhones from './phones.json' with { type: "json" }
import { phonesSchema } from '../schemas/phone.schema.js'

const result = phonesSchema.safeParse(rawPhones)

if (!result.success) {
  console.error(
    'Phone data validation failed:',
    result.error.issues
  )

  throw new Error('Invalid phone data')
}

export const phones = result.data
