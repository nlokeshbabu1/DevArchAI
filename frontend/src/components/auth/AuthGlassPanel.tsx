import { type ReactNode } from 'react'

import { cn } from '../../lib/utils'

type AuthGlassPanelProps = {
  variant: 'login' | 'register'
  children: ReactNode
  className?: string
}

export function AuthGlassPanel({ variant, children, className }: AuthGlassPanelProps) {
  const isLogin = variant === 'login'

  return (
    <div
      className={cn(
        'auth-glass-frame relative w-full rounded-[18px] p-px',
        isLogin ? 'auth-glass-frame--login' : 'auth-glass-frame--register',
        variant === 'register' ? 'max-w-[540px]' : 'max-w-[440px]',
        className,
      )}
    >
      <div
        className={cn(
          'auth-form-card auth-form-card-compact rounded-[17px] border-0',
          isLogin ? 'auth-form-card--login' : 'auth-form-card--register',
        )}
      >
        {children}
      </div>
    </div>
  )
}