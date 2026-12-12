import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
    it('renders an enabled button and handles clicks', async () => {
        const onClick = vi.fn()
        render(<Button onClick={onClick}>Book now</Button>)
        const button = screen.getByRole('button', { name: /book now/i })
        expect(button).toBeEnabled()
        await userEvent.click(button)
        expect(onClick).toHaveBeenCalledOnce()
    })

    it('does not fire clicks when disabled', async () => {
        const onClick = vi.fn()
        render(<Button disabled onClick={onClick}>Sold out</Button>)
        await userEvent.click(screen.getByRole('button', { name: /sold out/i }))
        expect(onClick).not.toHaveBeenCalled()
    })

    it('is disabled and marked busy while loading', async () => {
        const onClick = vi.fn()
        render(<Button loading onClick={onClick}>Confirm</Button>)
        const button = screen.getByRole('button', { name: /confirm/i })
        expect(button).toBeDisabled()
        expect(button).toHaveAttribute('aria-busy', 'true')
        await userEvent.click(button)
        expect(onClick).not.toHaveBeenCalled()
    })

    it('defaults to type="button" so it never submits a form by accident', () => {
        render(<Button>Cancel</Button>)
        expect(screen.getByRole('button')).toHaveAttribute('type', 'button')
    })
})