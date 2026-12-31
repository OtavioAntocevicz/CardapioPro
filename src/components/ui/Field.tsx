import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'

type FieldProps = { label: string; hint?: ReactNode; error?: string | null; fieldClassName?: string }

function useField({ label, hint, error, fieldClassName = '' }: FieldProps) {
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return {
    control: { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy },
    wrap: (control: ReactNode) => (
      <div className={`field ${fieldClassName}`}>
        <label className="field-label" htmlFor={id}>
          {label}
        </label>
        {control}
        {error ? (
          <p id={`${id}-error`} className="field-error" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p id={`${id}-hint`} className="field-hint">
            {hint}
          </p>
        ) : null}
      </div>
    ),
  }
}

export function Input({
  label,
  hint,
  error,
  fieldClassName,
  className = '',
  ...rest
}: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const { control, wrap } = useField({ label, hint, error, fieldClassName })
  return wrap(<input type="text" className={`control ${className}`} {...control} {...rest} />)
}

export function Textarea({
  label,
  hint,
  error,
  fieldClassName,
  className = '',
  ...rest
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { control, wrap } = useField({ label, hint, error, fieldClassName })
  return wrap(<textarea className={`control ${className}`} {...control} {...rest} />)
}

export function Select({
  label,
  hint,
  error,
  fieldClassName,
  className = '',
  ...rest
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const { control, wrap } = useField({ label, hint, error, fieldClassName })
  return wrap(<select className={`control ${className}`} {...control} {...rest} />)
}
