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