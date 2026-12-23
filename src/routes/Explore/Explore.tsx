import { useCallback, useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useKinds } from '@/api/wikidata/queries'
import { useRelated, useTopic } from '@/api/wikipedia/queries'
import { AccountPill } from '@/features/account/AccountPill'
import { GraphCanvas } from '@/features/graph/GraphCanvas'
import { ReadingPanel } from '@/features/reader/ReadingPanel'
import { TrailThread } from '@/features/trail/TrailThread'
import { Pill } from '@/components/Pill'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useIdle } from '@/hooks/useIdle'
import { useTitle } from '@/hooks/useTitle'
import { useTrail } from '@/stores/trailStore'
import { useUi } from '@/stores/uiStore'
import styles from './Explore.module.css'

const EMPTY: never[] = []
const NO_KINDS: Record<string, never> = {}

export function Explore() {
  const { topic: id = '' } = useParams()
  const navigate = useNavigate()
  const steps = useTrail((s) => s.steps)
  const visit = useTrail((s) => s.visit)
  const rewind = useTrail((s) => s.rewind)
  const open = useUi((s) => s.open)
  const idle = useIdle(4000)
  const topic = useTopic(id)
  const related = useRelated(id)
  // Look up kinds once the neighbours are known, in one batch: this topic, the recent trail, and the neighbours.
  const kinds =
    useKinds(related.data ? [id, ...steps.slice(-5), ...related.data.map((n) => n.id)] : []).data ??
    NO_KINDS

  // The trail records real articles under their proper titles: "usa" becomes "United States", and a name
  // Wikipedia does not know is never recorded.
  const title = topic.data?.id
  useTitle(title ?? id)
  useEffect(() => {
    if (!title) return
    if (title === id) visit(id)
    else navigate(`/explore/${encodeURIComponent(title)}`, { replace: true })
  }, [title, id, visit, navigate])

  const go = useCallback((to: string) => navigate(`/explore/${encodeURIComponent(to)}`), [navigate])

  return (
    <main className={styles.page} data-idle={idle}>
      {/* The graph is a long run of tab stops; this jumps to the same topics as a plain list. */}
      <button
        type="button"
        className={styles.skip}
        onClick={() => document.getElementById('next-topics')?.focus()}
      >
        Skip to the list of topics
      </button>
      <GraphCanvas
        current={id}
        trail={steps}
        neighbors={related.data ?? EMPTY}
        kinds={kinds}
        onSelect={go}
      />
      <div className={styles.bar}>
        <Link to="/" className={styles.brand}>
          SideTracked
        </Link>
        <Pill onClick={() => open('command')}>
          Search <kbd>Ctrl K</kbd>
        </Pill>
        <Pill onClick={() => open('trails')}>Trails</Pill>
        <Pill onClick={() => open('map')}>Map</Pill>
        <Pill onClick={() => navigate(`/collide?from=${encodeURIComponent(id)}`)}>Collide</Pill>
        <ThemeToggle />
        <AccountPill />
      </div>
      <ReadingPanel id={id} topic={topic} related={related} kinds={kinds} onSelect={go} />
      <TrailThread
        steps={steps}
        onRewind={(i) => {
          const target = steps[i]
          rewind(i)
          if (target) go(target)
        }}
      />
    </main>
  )
}
