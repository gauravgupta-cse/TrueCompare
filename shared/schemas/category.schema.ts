import { z } from 'zod'

export const productCategorySchema = z.enum([
  'SMARTPHONE',
  'LAPTOP',
  'TABLET',
  'EARBUDS',
  'HEADPHONES',
  'SMARTWATCH',
  'FITNESS_BAND',
  'SMART_TV',
  'MONITOR',
  'CAMERA',
  'SPEAKER',
  'GAMING_CONSOLE',
  'DESKTOP',
  'COMPUTER_ACCESSORY',
  'NETWORKING_DEVICE',
  'STORAGE_DEVICE',
  'HOME_APPLIANCE',
  'OTHER_ELECTRONICS',
])

export type ProductCategory = z.infer<
  typeof productCategorySchema
>

export const categoryLabels: Record<ProductCategory, string> = {
  SMARTPHONE: 'Smartphones',
  LAPTOP: 'Laptops',
  TABLET: 'Tablets',
  EARBUDS: 'Earbuds',
  HEADPHONES: 'Headphones',
  SMARTWATCH: 'Smartwatches',
  FITNESS_BAND: 'Fitness Bands',
  SMART_TV: 'Smart TVs',
  MONITOR: 'Monitors',
  CAMERA: 'Cameras',
  SPEAKER: 'Speakers',
  GAMING_CONSOLE: 'Gaming Consoles',
  DESKTOP: 'Desktop Computers',
  COMPUTER_ACCESSORY: 'Computer Accessories',
  NETWORKING_DEVICE: 'Networking Devices',
  STORAGE_DEVICE: 'Storage Devices',
  HOME_APPLIANCE: 'Home Appliances',
  OTHER_ELECTRONICS: 'Other Electronics',
}