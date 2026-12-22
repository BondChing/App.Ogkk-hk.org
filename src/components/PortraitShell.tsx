import type { ReactNode } from 'react'

export function PortraitShell({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-black">
      <div className={`stage relative overflow-hidden bg-cream ${className}`}>{children}</div>
    </div>
  )
}
