import { z } from 'zod'

export const phoneSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  brand: z.string().min(1),
  isSample: z.boolean(),
  price: z.number().positive(),

  display: z.object({
    type: z.string(),
    sizeInches: z.number().positive(),
    resolution: z.string(),
    refreshRateHz: z.number().positive(),
    peakBrightnessNits: z.number().positive(),
  }),

  performance: z.object({
    processor: z.string(),
    ramGB: z.number().positive(),
    storageGB: z.number().positive(),
    storageType: z.string(),
  }),

  camera: z.object({
    mainMP: z.number().positive(),
    ultrawideMP: z.number().nonnegative(),
    frontMP: z.number().positive(),
    ois: z.boolean(),
    videoRecording: z.string(),
  }),

  battery: z.object({
    capacityMah: z.number().positive(),
    chargingWatts: z.number().positive(),
    wirelessCharging: z.boolean(),
  }),

  buildAndSoftware: z.object({
    weightGrams: z.number().positive(),
    ipRating: z.string(),
    operatingSystem: z.string(),
    osUpdateYears: z.number().int().nonnegative(),
    securityUpdateYears: z.number().int().nonnegative(),
  }),

  connectivity: z.object({
    fiveG: z.boolean(),
    wifi: z.string(),
    bluetooth: z.string(),
    nfc: z.boolean(),
    usb: z.string(),
  }),
})

export const phonesSchema = z.array(phoneSchema)

export type Phone = z.infer<typeof phoneSchema>