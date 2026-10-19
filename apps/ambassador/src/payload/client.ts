import configPromise from '@/payload/config'
import type { InitOptions, Payload } from 'payload'
import { getPayload } from 'payload'

type GetPayloadClientOptions = Omit<InitOptions, 'config'>

declare global {
  // eslint-disable-next-line no-var
  var _payloadClient: Promise<Payload> | undefined
}

export async function getPayloadClient(options: GetPayloadClientOptions = {}) {
  if (!global._payloadClient) {
    global._payloadClient = getPayload({ config: configPromise, ...options })
  }
  return global._payloadClient
}
