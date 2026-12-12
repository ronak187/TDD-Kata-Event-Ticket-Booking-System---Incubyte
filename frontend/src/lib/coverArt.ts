import { Drama, Music, Presentation, Ticket, Trophy, type LucideIcon } from 'lucide-react'

const CATEGORY_STYLES: Record<string, { hue: number; icon: LucideIcon }> = {
    concert: { hue: 255, icon: Music },
    conference: { hue: 212, icon: Presentation },
    sports: { hue: 160, icon: Trophy },
    theatre: { hue: 345, icon: Drama },
}
const FALLBACK = { hue: 38, icon: Ticket }

function hash(text: string): number {
    let value = 0
    for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0
    return value
}

export interface Cover {
    background: string
    icon: LucideIcon
    accent: string
}

/** The API has no images, so every event gets a cover derived from its category and code. */
export function getCover(event: { code: string; category: string }): Cover {
    const { hue, icon } = CATEGORY_STYLES[event.category.toLowerCase()] ?? FALLBACK
    const h = (hue + (hash(event.code) % 40) - 20 + 360) % 360
    return {
        icon,
        accent: `hsl(${h} 90% 76%)`,
        background: [
            `radial-gradient(120% 90% at 85% 0%, hsl(${h} 85% 62% / 0.38), transparent 60%)`,
            `radial-gradient(90% 80% at 0% 100%, hsl(${(h + 35) % 360} 70% 45% / 0.30), transparent 65%)`,
            `linear-gradient(135deg, hsl(${h} 45% 17%), hsl(${(h + 25) % 360} 50% 8%))`,
        ].join(', '),
    }
}