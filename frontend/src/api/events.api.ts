import { request } from './http'
import type { EventInput, EventItem, EventSearchParams, EventUpdateInput } from './types'

export const eventsApi = {
    list: () => request<EventItem[]>('/api/events'),

    search: (params: EventSearchParams) =>
        request<EventItem[]>('/api/events/search', { query: { ...params } }),

    create: (input: EventInput) => request<EventItem>('/api/events', { method: 'POST', body: input }),

    update: (id: number, input: EventUpdateInput) =>
        request<EventItem>(`/api/events/${id}`, { method: 'PUT', body: input }),

    remove: (id: number) => request<void>(`/api/events/${id}`, { method: 'DELETE' }),

    addSeats: (id: number, seats: number) =>
        request<EventItem>(`/api/events/${id}/add-seats`, { method: 'POST', body: { seats } }),
}