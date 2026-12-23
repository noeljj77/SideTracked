import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { MAX_SAVED, stepsKey, type SavedTrail } from '@/domain/trails'

export type { SavedTrail }

type SavedState = {
  trails: SavedTrail[]
  /** Uid of the account these trails were synced with, or null while they belong to this device alone. */
  owner: string | null
  /** Ids that account is known to hold. One missing from its next answer was deleted on another device. */
  synced: string[]
  /** Ignores one-topic trails and exact duplicates. Newest first. */
  save: (steps: string[]) => void
  remove: (id: string) => void
}

const KEY = 'sidetracked-saved-trails'

export const useSavedTrails = create<SavedState>()(
  persist(
    (set) => ({
      trails: [],
      owner: null,
      synced: [],
      save: (steps) =>
        set((s) => {
          const dup = s.trails.some((t) => stepsKey(t.steps) === stepsKey(steps))
          if (steps.length < 2 || dup) return s
          const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
          return {
            trails: [{ id, steps: [...steps], savedAt: Date.now() }, ...s.trails].slice(
              0,
              MAX_SAVED,
            ),
          }
        }),
      remove: (id) => set((s) => ({ trails: s.trails.filter((t) => t.id !== id) })),
    }),
    {
      name: KEY,
      version: 2,
      // v1 had no owner: its trails count as the device's own and merge into the first account that signs in.
      migrate: (old) => ({ ...(old as object), owner: null }) as SavedState,
    },
  ),
)

// Each tab holds its own copy of the list. Pick up what another tab saved, or the next save here would erase it.
window.addEventListener('storage', (e) => {
  if (e.key === KEY) void useSavedTrails.persist.rehydrate()
})
