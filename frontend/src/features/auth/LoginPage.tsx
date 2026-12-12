import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useLocation } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { FormAlert } from '@/components/ui/FormAlert'
import { TextField } from '@/components/ui/TextField'
import { applyApiErrors } from '@/lib/forms'
import { usePageTitle } from '@/lib/usePageTitle'
import { useAuth } from './auth-context'
import { PasswordField } from './PasswordField'
import { loginSchema, type LoginValues } from './schemas'

export function LoginPage() {
    usePageTitle('Sign in')
    const { login } = useAuth()
    const location = useLocation()
    const [formError, setFormError] = useState<string | null>(null)

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<LoginValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: { email: '', password: '' },
    })

    const onSubmit = handleSubmit(async (values) => {
        setFormError(null)
        try {
            const user = await login(values)
            toast.success(`Welcome back, ${user.name.split(' ')[0]}`)
            // GuestOnly redirects to the page the visitor wanted as soon as the session exists.
        } catch (error) {
            setFormError(applyApiErrors(error, setError, ['email', 'password']))
        }
    })

    return (
        <div>
            <h1 className="text-3xl font-extrabold">Welcome back</h1>
            <p className="mt-2 text-sm text-muted">Sign in to discover and book your next event.</p>

            <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
                <FormAlert message={formError} />
                <TextField
                    label="Email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    error={errors.email?.message}
                    {...register('email')}
                />
                <PasswordField
                    label="Password"
                    autoComplete="current-password"
                    placeholder="Your password"
                    error={errors.password?.message}
                    {...register('password')}
                />
                <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
                    Sign in
                </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
                New to Eventide?{' '}
                <Link to="/register" state={location.state} className="font-semibold text-accent-400 hover:underline">
                    Create an account
                </Link>
            </p>
        </div>
    )
}