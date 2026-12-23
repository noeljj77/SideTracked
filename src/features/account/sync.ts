import { mergeTrails, type TrailsRepo } from '@/domain/trails'
import { useSavedTrails } from '@/stores/savedTrailsStore'

type Store = Pick<typeof useSavedTrails, 'getState' | 'setState' | 'subscribe'>

/**
 * Keep the saved-trails store and the signed-in user's remote copy equal.
 * - First remote answer: merge this device's trails into the account, so nothing is lost on sign-in.
 *   Unless they were last synced with another account: then they are replaced, so accounts never see each other's trails.
 *   A trail the account once had (`synced`) but no longer does was deleted on another device, so it goes here too.
 * - After that the remote list is the truth: other devices' changes appear here.
 * - Local saves and deletes are pushed; `known` is what the remote already has, which stops echo writes.
 * - A save the account has not accepted (`unconfirmed`) always stays on this device, even if it is refused.
 * Returns a function that stops syncing.
 */
export function startSync(
  uid: string,
  repo: TrailsRepo,
  onError: (err: unknown) => void,
  store: Store = useSavedTrails,
): () => void {
  let known = new Set<string>()
  const unconfirmed = new Set<string>()
  let ready = false
  let stopped = false

  // Listen to local changes first: the remote may answer immediately, and the merge it triggers must be pushed.
  const stopStore = store.subscribe((state) => {
    if (!ready) return
    const next = new Map(state.trails.map((t) => [t.id, t]))
    for (const [id, trail] of next) {
      if (known.has(id)) continue
      known.add(id)
      unconfirmed.add(id)
      repo.upsert(uid, trail).then(() => {
        if (!unconfirmed.delete(id) || stopped) return
        store.setState((s) => ({ synced: [...new Set([...s.synced, id])] }))
      }, onError)
    }
    for (const id of [...known]) {
      if (next.has(id)) continue
      known.delete(id)
      unconfirmed.delete(id)
      repo.remove(uid, id).catch(onError)
    }
  })

  const stopRepo = repo.subscribe(
    uid,
    (remote) => {
      const has = new Set(remote.map((t) => t.id))
      const { owner, trails: local, synced } = store.getState()
      // Trails left behind by a different account are not ours to upload: the new account starts from its own copy.
      const foreign = owner !== null && owner !== uid
      const byDate = [...remote].sort((a, b) => b.savedAt - a.savedAt)
      let trails = byDate
      if (ready) {
        // Firestore reports a refused save as gone again. Keep it here, and do not send it a second time.
        const kept = local.filter((t) => unconfirmed.has(t.id) && !has.has(t.id))
        trails = [...byDate, ...kept].sort((a, b) => b.savedAt - a.savedAt)
        known = new Set([...has, ...kept.map((t) => t.id)])
      } else {
        const deletedElsewhere = new Set(synced.filter((id) => !has.has(id)))
        if (!foreign)
          trails = mergeTrails(
            local.filter((t) => !deletedElsewhere.has(t.id)),
            remote,
          )
        known = has
      }
      ready = true
      store.setState({
        trails,
        owner: uid,
        synced: [...has].filter((id) => !unconfirmed.has(id)),
      })
    },
    onError,
  )

  return () => {
    stopped = true
    stopRepo()
    stopStore()
  }
}
