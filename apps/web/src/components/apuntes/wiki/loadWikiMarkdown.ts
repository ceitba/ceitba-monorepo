let started: Promise<typeof import('./WikiMarkdown')> | undefined

// Shared by the lazy body and the preload. A failed import is forgotten, so
// the render after it tries again.
export function loadWikiMarkdown() {
  return (started ??= import('./WikiMarkdown').catch((e) => {
    started = undefined
    throw e
  }))
}

// Starts the download next to a page's data request. Skipped offline, where a
// failed chunk would make main.tsx reload into the browser's error page. Other
// failures are left to the render.
export function preloadWikiMarkdown() {
  if (navigator.onLine) loadWikiMarkdown().catch(() => {})
}
