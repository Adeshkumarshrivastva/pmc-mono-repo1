'use client'

import type { QueryClient } from '@tanstack/react-query'
import { ReactNode, useState } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { httpBatchLink } from '@trpc/client'
import superjson from 'superjson'
import { trpc } from './client'
import { makeQueryClient } from './query-client'
import { BASE_PATH } from '@/lib/base-path'

let clientQueryClientSingleton: QueryClient
function getQueryClient() {
  if (typeof window === 'undefined') {
    // Server: always make a new query client
    return makeQueryClient()
  }
  // Browser: use singleton pattern to keep the same query client
  if (!clientQueryClientSingleton) {
    clientQueryClientSingleton = makeQueryClient()
  }
  return clientQueryClientSingleton
}

function getUrl() {
  const base = (() => {
    if (typeof window !== 'undefined') {
      return ''
    }
    return `http://localhost:${process.env.PORT ?? 3000}`
  })()
  return `${base}${BASE_PATH}/api/trpc`
}

export function TRPCProvider(
  props: Readonly<{
    children: ReactNode
  }>,
) {
  const queryClient = getQueryClient()
  const [trpcClient] = useState(() =>
    trpc.createClient({
      links: [
        httpBatchLink({
          url: getUrl(),
          transformer: superjson,
        }),
      ],
    }),
  )

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        {props.children}
      </QueryClientProvider>
    </trpc.Provider>
  )
}
