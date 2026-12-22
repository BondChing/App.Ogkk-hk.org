import type { InputHTMLAttributes } from 'react'

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string
}

export function Input({ label, id, className = '', ...rest }: Props) {
  const inputId = id ?? rest.name ?? 'field'
  return (
    <label className="block text-left" htmlFor={inputId}>
      <span className="mb-2 block text-sm font-medium text-ink/70">{label}</span>
      <input
        id={inputId}
        className={`min-h-14 w-full rounded-2xl border border-ink/10 bg-white px-4 text-lg outline-none ring-gold/0 transition focus:border-gold focus:ring-4 focus:ring-gold/20 ${className}`}
        {...rest}
      />
    </label>
  )
}
