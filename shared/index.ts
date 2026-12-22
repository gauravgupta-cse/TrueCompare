// Existing smartphone schemas
export * from './schemas/phone.schema.js'
export * from './schemas/evidence.schema.js'

// Universal product schemas
export * from './schemas/category.schema.js'
export * from './schemas/product.schema.js'
export * from './schemas/offer.schema.js'
export * from './schemas/product-evidence.schema.js'
export * from './schemas/product-match.schema.js'

// Existing data loaders
export * from './data/phoneLoader.js'
export * from './data/evidenceLoader.js'

// Universal product data loader
export * from './data/productLoader.js'

// Category configuration
export * from './data/categoryRegistry.js'

// Existing intelligence engine
export * from './engine/evidence.js'
export * from './engine/priorities.js'
export * from './engine/scoring.js'
export * from './engine/bias.js'
export * from './engine/verdict.js'
