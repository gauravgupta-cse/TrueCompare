import type {
  DiscoveryProvider,
} from './provider.interface.js'

import type {
  DiscoveryRequest,
} from '../../schemas/discovery-request.schema.js'

export class ProviderRegistry {
  private readonly providers = new Map<
    string,
    DiscoveryProvider
  >()

  register(provider: DiscoveryProvider): void {
    if (!provider.id.trim()) {
      throw new Error('Provider ID cannot be empty')
    }

    if (this.providers.has(provider.id)) {
      throw new Error(
        `Provider already registered: ${provider.id}`
      )
    }

    this.providers.set(provider.id, provider)
  }

  unregister(providerId: string): boolean {
    return this.providers.delete(providerId)
  }

  getProvider(
    providerId: string
  ): DiscoveryProvider | undefined {
    return this.providers.get(providerId)
  }

  getAllProviders(): DiscoveryProvider[] {
    return [...this.providers.values()]
  }

  getConfiguredProviders(): DiscoveryProvider[] {
    return this.getAllProviders().filter(
      (provider) => provider.isConfigured()
    )
  }

  getEligibleProviders(
    request: DiscoveryRequest
  ): DiscoveryProvider[] {
    return this.getAllProviders().filter((provider) => {
      const supportsMode =
        provider.capabilities.supportedModes.includes(
          request.searchMode
        )

      const supportsRetailer =
        provider.capabilities.supportedRetailers.some(
          (retailer) => request.retailers.includes(retailer)
        )

      return supportsMode && supportsRetailer
    })
  }

  getProviderCount(): number {
    return this.providers.size
  }

  getProviderSummary() {
    return this.getAllProviders().map((provider) => ({
      id: provider.id,
      name: provider.name,
      retailer: provider.retailer,
      configured: provider.isConfigured(),
      capabilities: provider.capabilities,
    }))
  }
}

export const providerRegistry = new ProviderRegistry()