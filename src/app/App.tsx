import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ApiError } from '@/api/wikipedia/errors'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { Overlay } from '@/components/Overlay'
import { AccountOverlay } from '@/features/account/AccountOverlay'
import { initAccount } from '@/features/account/account'
import { CommandBar } from '@/features/search/CommandBar'
import { TrailsOverlay } from '@/features/trail/TrailsOverlay'
import { useShortcuts } from '@/hooks/useShortcuts'
import { Landing } from '@/routes/Landing/Landing'
import { NotFound } from '@/routes/NotFound/NotFound'
import { useUi } from '@/stores/uiStore'

// The two big pages load when first visited, so the landing page ships without the graph code.
const Explore = lazy(() => import('@/routes/Explore/Explore').then((m) => ({ default: m.Explore })))
const Collide = lazy(() => import('@/routes/Collide/Collide').then((m) => ({ default: m.Collide })))
// The map pulls in the layout engine, so it loads only when opened.
const TrailMap = lazy(() =>
  import('@/features/graph/TrailMap').then((m) => ({ default: m.TrailMap })),
)

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Only a failed connection is worth another try; a missing page or a busy server will answer the same.
        retry: (count, err) => !(err instanceof ApiError && err.kind !== 'Network') && count < 2,
        refetchOnWindowFocus: false,
        // Topics you have opened stay readable without a connection for as long as they count as fresh.
        gcTime: 60 * 60 * 1000,
        // Offline, ask anyway: the request fails and says so, instead of showing "Loading" until you reconnect.
        networkMode: 'always',
        refetchOnReconnect: true,
      },
    },
  })
}

function Shell() {
  const overlay = useUi((s) => s.overlay)
  useShortcuts()
  useEffect(initAccount, [])
  return (
    <>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/explore/:topic" element={<Explore />} />
          <Route path="/collide" element={<Collide />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      {overlay === 'command' && <CommandBar />}
      {overlay === 'trails' && <TrailsOverlay />}
      {overlay === 'account' && <AccountOverlay />}
      {overlay === 'map' && (
        <ErrorBoundary
          fallback={
            <Overlay label="Trail map">
              <p style={{ padding: 24, margin: 0 }}>
                Couldn&rsquo;t open the map. Check your connection, then reload the page.
              </p>
            </Overlay>
          }
        >
          <Suspense fallback={null}>
            <TrailMap />
          </Suspense>
        </ErrorBoundary>
      )}
    </>
  )
}

export function App() {
  const [client] = useState(makeClient)
  return (
    <ErrorBoundary>
      <QueryClientProvider client={client}>
        <BrowserRouter>
          <Shell />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
