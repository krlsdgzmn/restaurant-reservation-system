import { useState, type ReactNode } from 'react'
import { ConvexProvider, ConvexReactClient } from 'convex/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AlertTriangle } from 'lucide-react'

let browserConvexClient: ConvexReactClient | null = null

function getConvexClient(url: string): ConvexReactClient {
  if (typeof window === 'undefined') {
    return new ConvexReactClient(url)
  }
  if (!browserConvexClient) {
    browserConvexClient = new ConvexReactClient(url)
  }
  return browserConvexClient
}

export function AppProviders({ children }: { children: ReactNode }) {
  const convexUrl = import.meta.env.VITE_CONVEX_URL as string | undefined

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
          },
        },
      }),
  )

  if (!convexUrl) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0d0c0b] p-6">
        <div className="max-w-lg rounded-2xl border border-[#d4a853]/30 bg-[#161412] p-8 shadow-2xl">
          <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#d4a853]/15 text-[#e7c57c]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[#f5f0e8]">
            Convex Backend Not Configured
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-400">
            Set{' '}
            <code className="rounded bg-white/8 px-1.5 py-0.5 font-mono text-xs text-[#e7c57c]">
              VITE_CONVEX_URL
            </code>{' '}
            in your{' '}
            <code className="rounded bg-white/8 px-1.5 py-0.5 font-mono text-xs text-[#e7c57c]">
              .env.local
            </code>{' '}
            file by running:
          </p>
          <pre className="mt-4 overflow-x-auto rounded-xl border border-white/8 bg-black/50 p-4 font-mono text-xs text-stone-200">
            bun run dev:convex
          </pre>
          <p className="mt-3 text-xs text-stone-500">
            Once Convex initializes your deployment URL, restart{' '}
            <code className="font-mono text-stone-300">bun run dev</code>.
          </p>
        </div>
      </div>
    )
  }

  const client = getConvexClient(convexUrl)

  return (
    <ConvexProvider client={client}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ConvexProvider>
  )
}
