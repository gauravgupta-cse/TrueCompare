import type {
  ProductCategory,
} from '../schemas/category.schema.js'

export interface CategoryConfig {
  groups: string[]
  identityFields: string[]
  keySpecifications: string[]
}

export const categoryRegistry: Record<
  ProductCategory,
  CategoryConfig
> = {
  SMARTPHONE: {
    groups: [
      'Display', 'Performance', 'Camera',
      'Battery', 'Software', 'Connectivity',
    ],
    identityFields: ['ram', 'storage', 'color'],
    keySpecifications: [
      'processor', 'ram', 'storage',
      'batteryCapacity', 'refreshRate',
    ],
  },

  LAPTOP: {
    groups: [
      'Processor', 'Graphics', 'Memory',
      'Storage', 'Display', 'Battery', 'Build',
    ],
    identityFields: [
      'processor', 'gpu', 'ram', 'storage',
    ],
    keySpecifications: [
      'processor', 'gpu', 'ram',
      'storage', 'displaySize',
    ],
  },

  TABLET: {
    groups: [
      'Display', 'Performance', 'Battery',
      'Camera', 'Connectivity', 'Accessories',
    ],
    identityFields: [
      'ram', 'storage', 'connectivity', 'color',
    ],
    keySpecifications: [
      'processor', 'displaySize',
      'ram', 'storage', 'batteryCapacity',
    ],
  },

  EARBUDS: {
    groups: [
      'Audio', 'Noise Cancellation',
      'Battery', 'Connectivity', 'Build',
    ],
    identityFields: ['color'],
    keySpecifications: [
      'driverSize', 'anc', 'playbackTime',
      'bluetoothVersion', 'ipRating',
    ],
  },

  HEADPHONES: {
    groups: [
      'Audio', 'Noise Cancellation',
      'Battery', 'Connectivity', 'Comfort',
    ],
    identityFields: ['color', 'connectionType'],
    keySpecifications: [
      'driverSize', 'anc',
      'playbackTime', 'weight',
    ],
  },

  SMARTWATCH: {
    groups: [
      'Display', 'Health', 'Fitness',
      'Battery', 'Connectivity', 'Build',
    ],
    identityFields: [
      'caseSize', 'connectivity', 'color',
    ],
    keySpecifications: [
      'displaySize', 'batteryLife',
      'gps', 'waterResistance',
    ],
  },

  FITNESS_BAND: {
    groups: [
      'Display', 'Health', 'Fitness',
      'Battery', 'Connectivity',
    ],
    identityFields: ['color'],
    keySpecifications: [
      'displaySize', 'batteryLife',
      'heartRateMonitoring', 'waterResistance',
    ],
  },

  SMART_TV: {
    groups: [
      'Display', 'Audio', 'Software',
      'Connectivity', 'Gaming',
    ],
    identityFields: ['screenSize', 'modelYear'],
    keySpecifications: [
      'screenSize', 'resolution',
      'panelType', 'refreshRate', 'hdr',
    ],
  },

  MONITOR: {
    groups: [
      'Display', 'Performance',
      'Connectivity', 'Ergonomics',
    ],
    identityFields: ['screenSize', 'resolution'],
    keySpecifications: [
      'screenSize', 'resolution',
      'refreshRate', 'responseTime', 'panelType',
    ],
  },

  CAMERA: {
    groups: [
      'Sensor', 'Photography', 'Video',
      'Lens', 'Battery', 'Connectivity',
    ],
    identityFields: ['lensKit', 'bundle'],
    keySpecifications: [
      'sensorSize', 'megapixels',
      'videoResolution', 'stabilization',
    ],
  },

  SPEAKER: {
    groups: [
      'Audio', 'Battery',
      'Connectivity', 'Build',
    ],
    identityFields: ['color', 'configuration'],
    keySpecifications: [
      'outputPower', 'batteryLife',
      'bluetoothVersion', 'ipRating',
    ],
  },

  GAMING_CONSOLE: {
    groups: [
      'Performance', 'Graphics',
      'Storage', 'Gaming', 'Connectivity',
    ],
    identityFields: ['edition', 'storage', 'bundle'],
    keySpecifications: [
      'processor', 'gpu', 'storage',
      'maximumResolution', 'discDrive',
    ],
  },

  DESKTOP: {
    groups: [
      'Processor', 'Graphics', 'Memory',
      'Storage', 'Cooling', 'Connectivity',
    ],
    identityFields: [
      'processor', 'gpu', 'ram', 'storage',
    ],
    keySpecifications: [
      'processor', 'gpu', 'ram', 'storage',
    ],
  },

  COMPUTER_ACCESSORY: {
    groups: [
      'Features', 'Compatibility',
      'Connectivity', 'Build',
    ],
    identityFields: ['accessoryType', 'variant'],
    keySpecifications: [
      'compatibility', 'connectionType',
    ],
  },

  NETWORKING_DEVICE: {
    groups: [
      'Network', 'Performance',
      'Connectivity', 'Security',
    ],
    identityFields: ['hardwareVersion', 'packSize'],
    keySpecifications: [
      'wifiStandard', 'maximumSpeed',
      'frequencyBands', 'ethernetPorts',
    ],
  },

  STORAGE_DEVICE: {
    groups: [
      'Storage', 'Performance',
      'Connectivity', 'Reliability',
    ],
    identityFields: ['capacity', 'interface'],
    keySpecifications: [
      'capacity', 'readSpeed',
      'writeSpeed', 'interface',
    ],
  },

  HOME_APPLIANCE: {
    groups: [
      'Performance', 'Capacity',
      'Energy', 'Features', 'Build',
    ],
    identityFields: [
      'applianceType', 'capacity', 'variant',
    ],
    keySpecifications: [
      'capacity', 'powerConsumption',
      'energyRating', 'warranty',
    ],
  },

  OTHER_ELECTRONICS: {
    groups: [
      'General', 'Performance',
      'Features', 'Connectivity',
    ],
    identityFields: ['variant'],
    keySpecifications: [],
  },
}

export function getCategoryConfig(
  category: ProductCategory
): CategoryConfig {
  return categoryRegistry[category]
}