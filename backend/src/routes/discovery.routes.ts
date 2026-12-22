import { Router } from 'express'

import {
  discoveryRequestSchema,
} from '../schemas/discovery-request.schema.js'

import {
  discoverProductsCached,
} from '../discovery/cached-discovery.js'

import {
  providerRegistry,
} from '../discovery/providers/provider.registry.js'

import {
  discoveryRateLimit,
} from '../middleware/discovery-rate-limit.js'

const router = Router()

// Protected product discovery endpoint.

router.post(
  '/search',
  discoveryRateLimit,
  async (req, res) => {

    const validation =
      discoveryRequestSchema.safeParse(req.body)

    if (!validation.success) {

      return res.status(400).json({

        success: false,

        error: {

          code: 'INVALID_DISCOVERY_REQUEST',

          message: 'Invalid product discovery request.',

          details: validation.error.issues.map(
            issue => ({

              field: issue.path.join('.'),

              message: issue.message,
            })
          ),
        },
      })
    }

    try {

      const result = await discoverProductsCached(
        validation.data
      )

      res.setHeader(
        'X-Discovery-Cache',
        result.cacheStatus
      )

      res.setHeader(
        'Cache-Control',
        'no-store'
      )

      return res.status(200).json({

        success: true,

        data: result.data,

        meta: {

          cacheStatus: result.cacheStatus,

          responseTimeMs: result.responseTimeMs,
        },
      })

    } catch {

      console.error(
        '[Discovery] Product search failed.'
      )

      return res.status(500).json({

        success: false,

        error: {

          code: 'DISCOVERY_INTERNAL_ERROR',

          message: 'Unable to complete product discovery.',
        },
      })
    }
  }
)

// Discovery provider status endpoint.

router.get('/providers', (_req, res) => {

  try {

    const providers =
      providerRegistry.getProviderSummary()

    return res.status(200).json({

      success: true,

      data: {

        totalProviders: providers.length,

        configuredProviders: providers.filter(
          provider => provider.configured
        ).length,

        providers,
      },
    })

  } catch {

    console.error(
      '[Discovery] Provider status request failed.'
    )

    return res.status(500).json({

      success: false,

      error: {

        code: 'PROVIDER_STATUS_ERROR',

        message: 'Unable to retrieve provider status.',
      },
    })
  }
})

export default router