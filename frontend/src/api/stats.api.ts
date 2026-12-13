import { request } from './http'
import type { AdminStats } from './types'

export const statsApi = {
    get: (days: number) => request<AdminStats>('/api/admin/stats', { query: { days } }),
}