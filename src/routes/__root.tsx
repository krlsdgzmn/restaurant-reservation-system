import type { ReactNode } from 'react'
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
} from '@tanstack/react-router'
import appCss from '../styles.css?url'
import { AppProviders } from '../lib/convex'
import { AdminSessionProvider } from '../lib/adminSession'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Table Reservations — Interactive 3D Floor Plan' },
      {
        name: 'description',
        content:
          'Reserve your table visually with our interactive 3D restaurant floor plan and instant real-time availability.',
      },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap',
      },
    ],
  }),
  component: RootComponent,
})

function RootComponent() {
  return (
    <RootDocument>
      <div className="app-root">
        <AppProviders>
          <AdminSessionProvider>
            <Outlet />
          </AdminSessionProvider>
        </AppProviders>
      </div>
    </RootDocument>
  )
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body className="min-h-screen bg-[#0d0c0b] text-[#f5f0e8] antialiased selection:bg-[#d4a853]/30 selection:text-[#f5f0e8]">
        {children}
        <Scripts />
      </body>
    </html>
  )
}
