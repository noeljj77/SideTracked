import '@testing-library/jest-dom/vitest'
import { configure } from '@testing-library/react'

// The first test in a file also pays for loading the lazy pages, which can pass the default 1 s on a busy machine.
configure({ asyncUtilTimeout: 5000 })

if (typeof window !== 'undefined') {
  // jsdom has no matchMedia; tests run at "wide" size.
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia

  // jsdom has no pointer capture, which dragging a graph node uses.
  Element.prototype.setPointerCapture ??= () => {}
  Element.prototype.releasePointerCapture ??= () => {}
}
