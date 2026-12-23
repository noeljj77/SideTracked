import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { rankMeanings } from '@/domain/ranking'
import { fetchLinks, fetchRelated, fetchTopic, searchTitles } from './client'

const HOUR = 60 * 60 * 1000

const topicQuery = (id: string) =>
  queryOptions({
    queryKey: ['topic', id],
    queryFn: async ({ signal, client }) => {
      const topic = await fetchTopic(id, signal)
      // "usa" answers as "United States": file it under that name too, so moving there needs no second request.
      if (topic.id !== id) client.setQueryData(['topic', topic.id], topic)
      return topic
    },
    staleTime: HOUR,
  })

export const useTopic = (id: string) => useQuery({ ...topicQuery(id), enabled: !!id })

export const useRelated = (id: string) =>
  useQuery({
    queryKey: ['related', id],
    queryFn: async ({ signal, client }) => {
      const [related, topic] = await Promise.all([
        fetchRelated(id, signal),
        client.fetchQuery(topicQuery(id)).catch(() => undefined), // shared with the reading panel's request
      ])
      if (!topic?.disambiguation) return related
      // An ambiguous name: what matters is what it can mean, not which other pages read alike.
      const meanings = rankMeanings(await fetchLinks(topic.id, signal), topic.id)
      return meanings.length ? meanings : related
    },
    staleTime: HOUR,
    enabled: !!id,
  })

export const useSearch = (q: string) =>
  useQuery({
    queryKey: ['search', q],
    queryFn: ({ signal }) => searchTitles(q, signal),
    staleTime: HOUR,
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
  })
