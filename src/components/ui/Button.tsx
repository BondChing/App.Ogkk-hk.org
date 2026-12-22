import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'gold' | 'navy' | 'ghost' | 'cream' | 'danger'
type Size = 'md' | 'lg' | 'xl'

const variants: Record<Variant, string> = {
  gold: 'bg-gold text-ink hover:bg-gold-bright active:scale-[0.98]',
  navy: 'bg-navy text-cream hover:brightness-110 active:scale-[0.98]',
  ghost: 'bg-transparent text-ink border border-ink/15 hover:bg-ink/5',
  cream: 'bg-cream-deep text-ink hover:bg-cream active:scale-[0.98]',
  danger: 'bg-red-700 text-white hover:bg-red-600',
}

const sizes: Record<Size, string> = {
  md: 'min-h-12 px-4 text-base',
  lg: 'min-h-14 px-5 text-lg',
  xl: 'min-h-16 px-6 text-xl',
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
  children: ReactNode
}

export function Button({
  variant = 'gold',
  size = 'lg',
  className = '',
  type = 'button',
  children,
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={`inline-flex w-full items-center justify-center rounded-2xl font-semibold tracking-wide transition disabled:opacity-40 disabled:pointer-events-none ${variants[variant]} ${sizes[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}
