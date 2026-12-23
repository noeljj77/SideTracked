export type Strength = 'strong' | 'related' | 'surprising'

/** id is the canonical Wikipedia page title (spaces, not underscores). */
export type Topic = {
  id: string
  title: string
  summary: string
  thumbnail?: string
  url: string
  disambiguation: boolean
}

/**
 * Why a topic is offered: similar text, linked both ways, or both (the best sign). A tangent is only linked.
 * A meaning is one of the articles an ambiguous name can stand for.
 */
export type Why = 'both' | 'similar' | 'tangent' | 'meaning'

export type Neighbor = { id: string; strength: Strength; why: Why }

/** A point on the graph canvas. */
export type Pt = { x: number; y: number }
