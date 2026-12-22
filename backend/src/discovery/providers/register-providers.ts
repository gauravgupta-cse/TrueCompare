import {
  providerRegistry,
} from './provider.registry.js'

import {
  serpApiProvider,
} from './serpapi.provider.js'

export function registerDiscoveryProviders(): void {

  const providers = [
    serpApiProvider,
  ]

  for (const provider of providers) {

    const existingProvider =
      providerRegistry.getProvider(provider.id)

    if (existingProvider) {
      continue
    }

    providerRegistry.register(provider)
  }
}