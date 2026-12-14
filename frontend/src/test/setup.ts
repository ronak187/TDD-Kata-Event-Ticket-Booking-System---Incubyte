import '@testing-library/jest-dom/vitest'

Element.prototype.hasPointerCapture ??= () => false
Element.prototype.setPointerCapture ??= () => { }
Element.prototype.releasePointerCapture ??= () => { }
Element.prototype.scrollIntoView ??= () => { }

class ResizeObserverStub {
    observe() { }
    unobserve() { }
    disconnect() { }
}
globalThis.ResizeObserver ??= ResizeObserverStub

import { beforeEach, vi } from 'vitest'

// Tests must never reach a real server. Files that need responses stub their own fetch or API module.
beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Network is disabled in tests'))))
})