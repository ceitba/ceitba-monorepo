import { apiGet, apiSend } from '@/api/client'
import type { Attendee, IsoDate, IsoTime, NewsEvent, NewsEventInput, NewsEventResponse, Page, RsvpResult } from '../types'
import { addDaysISO, toISODate } from '../utils/dates'

export interface EventFilters {
  category?: string
  organization?: string
  // "YYYY-MM-DD" bounds on eventDate.
  from?: IsoDate
  to?: IsoDate
  page?: number
  limit?: number
}

// Tolerates an already-normalized event (`date`/`time` set).
type EventLike = NewsEventResponse & { date?: IsoDate; time?: IsoTime | null }

// The API uses eventDate/startTime; internally we use date/time
function normalize(e: EventLike): NewsEvent {
  if (!e) return e
  return {
    ...e,
    date: e.eventDate ?? e.date,
    time: e.startTime ?? e.time,
  }
}

export async function fetchEvents(
  { category, organization, from, to, page = 1, limit = 50 }: EventFilters = {},
): Promise<Page<NewsEvent>> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) })
  if (category) params.set('category', category)
  if (organization) params.set('organization', organization)
  if (from) params.set('from', from)
  if (to) params.set('to', to)

  const json = await apiGet<Page<NewsEventResponse>>(`/news/events?${params}`)
  return { ...json, data: json.data.map(normalize) }
}

export async function fetchEventById(id: string): Promise<NewsEvent> {
  return normalize(await apiGet<NewsEventResponse>(`/news/events/${encodeURIComponent(id)}`))
}

export async function createEvent(data: NewsEventInput): Promise<NewsEvent> {
  const { date, time, ...rest } = data
  return normalize(await apiSend<NewsEventResponse>('POST', '/news/events', { ...rest, eventDate: date, startTime: time }))
}

export async function updateEvent(id: string, data: NewsEventInput): Promise<NewsEvent> {
  const payload: NewsEventInput & { eventDate?: IsoDate; startTime?: IsoTime | null } = { ...data }
  if (payload.date) { payload.eventDate = payload.date; delete payload.date }
  if (payload.time) { payload.startTime = payload.time; delete payload.time }
  return normalize(await apiSend<NewsEventResponse>('PATCH', `/news/events/${encodeURIComponent(id)}`, payload))
}

export async function deleteEvent(id: string): Promise<void> {
  await apiSend<void>('DELETE', `/news/events/${encodeURIComponent(id)}`)
}

// Walks every page of a filtered list (the API caps each page at `limit`
// and sorts by eventDate ascending), so callers never silently drop the
// later events.
export async function fetchAllEvents(
  filters: Omit<EventFilters, 'page' | 'limit'> = {},
  { pageSize = 100, maxPages = 50 }: { pageSize?: number; maxPages?: number } = {},
): Promise<NewsEvent[]> {
  const all: NewsEvent[] = []
  for (let page = 1; page <= maxPages; page++) {
    const { data, meta } = await fetchEvents({ ...filters, page, limit: pageSize })
    all.push(...data)
    if (data.length < pageSize || all.length >= (meta?.total ?? 0)) break
  }
  return all
}

// Built-in sign-up. 409 EventFull / EventEnded / EventNotRsvp (ApiError.code).
export async function rsvpEvent(id: string): Promise<RsvpResult> {
  return apiSend<RsvpResult>('POST', `/news/events/${encodeURIComponent(id)}/rsvp`)
}

export async function cancelRsvp(id: string): Promise<RsvpResult> {
  return apiSend<RsvpResult>('DELETE', `/news/events/${encodeURIComponent(id)}/rsvp`)
}

// Ids of the events the signed-in user is going to.
export async function fetchMyRsvps(): Promise<string[]> {
  return (await apiGet<{ eventIds: string[] }>('/me/rsvps')).eventIds
}

// Members of the event's organization and staff.
export async function fetchAttendees(id: string): Promise<Attendee[]> {
  return (await apiGet<{ data: Attendee[] }>(`/news/events/${encodeURIComponent(id)}/attendees`)).data
}

// Whether an event is over at `now` (local time): a past date, or today with
// an end time that has passed. An event with no end time counts as running
// until its day ends.
export function isEventOver(event: NewsEvent, now: Date = new Date()): boolean {
  const today = toISODate(now)
  if (event.date !== today) return event.date < today
  if (!event.endTime) return false
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  return event.endTime.slice(0, 5) <= hhmm
}

// The next `count` events that are not over, looking `days` ahead. The API
// filters by date only (today's events that already ended come first, as it
// sorts by eventDate ascending), so pages are walked and over events dropped
// before taking `count`: three events that ended this morning never push
// out the next one.
export async function fetchNextEvents(
  count: number,
  { days, now = new Date(), pageSize = 20, maxPages = 5 }: { days: number; now?: Date; pageSize?: number; maxPages?: number },
): Promise<NewsEvent[]> {
  const from = toISODate(now)
  const to = addDaysISO(from, days)
  const next: NewsEvent[] = []
  for (let page = 1; page <= maxPages && next.length < count; page++) {
    const { data } = await fetchEvents({ from, to, page, limit: pageSize })
    next.push(...data.filter((e) => !isEventOver(e, now)))
    if (data.length < pageSize) break
  }
  return next.slice(0, count)
}
