import { forwardRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { TextField, type TextFieldProps } from '@/components/ui/TextField'
import { PasswordStrength } from './PasswordStrength'

interface PasswordFieldProps extends Omit<TextFieldProps, 'type' | 'trailing'> {
    /** Pass the current value to show the strength meter. */
    strengthOf?: string
}

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(function PasswordField(
    { strengthOf, ...props },
    ref,
) {
    const [visible, setVisible] = useState(false)
    return (
        <div>
            <TextField
                ref={ref}
                type={visible ? 'text' : 'password'}
                trailing={
                    <button
                        type="button"
                        onClick={() => setVisible((current) => !current)}
                        aria-label={visible ? 'Hide password' : 'Show password'}
                        aria-pressed={visible}
                        className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-white/10 hover:text-foreground"
                    >
                        {visible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                    </button>
                }
                {...props}
            />
            {strengthOf !== undefined && <PasswordStrength value={strengthOf} />}
        </div>
    )
})