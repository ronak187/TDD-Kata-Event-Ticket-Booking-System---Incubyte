export const CHART = {
    gold: '#d9ae5c',
    goldLight: '#f3dca4',
    blue: '#5a74ee',
    grid: 'rgba(255, 255, 255, 0.06)',
    tick: '#8e94a9',
    label: '#eceef5',
}

const CATEGORY_COLORS: Record<string, string> = {
    concert: '#8c7bff',
    conference: '#5aa8f0',
    sports: '#34d399',
    theatre: '#f472b6',
}
const FALLBACK_COLORS = ['#d9ae5c', '#fb923c', '#2dd4bf', '#a3e635', '#e879f9']

/** Same category -> same colour in every chart. Unknown categories get a stable fallback. */
export function categoryColor(category: string): string {
    const known = CATEGORY_COLORS[category.toLowerCase()]
    if (known) return known
    let hash = 0
    for (const char of category) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
    return FALLBACK_COLORS[hash % FALLBACK_COLORS.length]
}

export const axisTick = { fill: CHART.tick, fontSize: 12 }