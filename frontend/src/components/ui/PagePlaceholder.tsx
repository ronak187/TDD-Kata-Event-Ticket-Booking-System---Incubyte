import { Button } from './Button'

interface Props {
    title: string
    description: string
}

export function PagePlaceholder({ title, description }: Props) {
    return (
        <section className="animate-fade-up rounded-card border border-dashed border-border bg-surface p-10 text-center shadow-card">
            <h1 className="text-3xl font-extrabold">{title}</h1>
            <p className="mx-auto mt-2 max-w-md text-muted">{description}</p>
            {/* Design-token check: delete once real pages exist. */}
            <div className="glass animate-fade-up rounded-card p-10 text-center">
                <Button>Primary</Button>
                <Button variant="brand">Accent</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Danger</Button>
                <Button loading>Loading</Button>
            </div>
        </section>
    )
}