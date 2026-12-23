const KEY = 'sidetracked-reloaded'

/**
 * Each release renames the code files, so a page left open since the last one asks for a file that is gone the
 * first time it opens the map or another page. Reload once to pick up the new release. Offline a reload would
 * lose the page, and a second failure means reloading does not help: then the error message shows instead.
 */
export function reloadOnNewRelease() {
  window.addEventListener('vite:preloadError', (e) => {
    try {
      if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem(KEY)) < 60_000) return
      sessionStorage.setItem(KEY, String(Date.now()))
    } catch {
      return // no storage, so no way to be sure this would not reload forever
    }
    e.preventDefault()
    window.location.reload()
  })
}
