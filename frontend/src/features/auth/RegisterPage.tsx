import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ApiError } from '@/api/errors'
import { Button } from '@/components/ui/Button'
import { FormAlert } from '@/components/ui/FormAlert'
import { TextField } from '@/components/ui/TextField'
import { applyApiErrors } from '@/lib/forms'
import { usePageTitle } from '@/lib/usePageTitle'
import { useAuth } from './auth-context'
import { PasswordField } from './PasswordField'
import { registerSchema, type RegisterValues } from './schemas'

export function RegisterPage() {
    usePageTitle('Create account')
    const { register: registerAccount } = useAuth()
    const navigate = useNavigate()
    const location = useLocation()
    const [formError, setFormError] = useState<string | null>(null)

    const {
        register,
        handleSubmit,
        setError,
        watch,
        formState: { errors, isSubmitting },
    } = useForm<RegisterValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
    })

    const onSubmit = handleSubmit(async ({ name, email, password }) => {
        setFormError(null)
        try {
            const signedIn = await registerAccount({ name, email, password })
            if (signedIn) {
                toast.success(`Welcome to Eventide, ${name.split(' ')[0]}`)
            } else {
                toast.info('Your account is ready. Please sign in.')
                navigate('/login', { replace: true, state: location.state })
            }
        } catch (error) {
            if (error instanceof ApiError && error.status === 409) {
                setError('email', { type: 'server', message: error.message })
                return
            }
            setFormError(applyApiErrors(error, setError, ['name', 'email', 'password']))
        }
    })

    return (
        <div>
            <h1 className="text-3xl font-extrabold">Create your account</h1>
            <p className="mt-2 text-sm text-muted">Book tickets in seconds and manage them in one place.</p>

            <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
                <FormAlert message={formError} />
                <TextField
                    label="Full name"
                    autoComplete="name"
                    placeholder="Asha Rao"
                    error={errors.name?.message}
                    {...register('name')}
                />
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
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    error={errors.password?.message}
                    strengthOf={watch('password')}
                    {...register('password')}
                />
                <PasswordField
                    label="Confirm password"
                    autoComplete="new-password"
                    placeholder="Repeat your password"
                    error={errors.confirmPassword?.message}
                    {...register('confirmPassword')}
                />
                <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
                    Create account
                </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
                Already have an account?{' '}
                <Link to="/login" state={location.state} className="font-semibold text-accent-400 hover:underline">
                    Sign in
                </Link>
            </p>
        </div>
    )
}