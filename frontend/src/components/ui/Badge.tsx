import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

type BadgeProps = {
  children: ReactNode
  tone?: 'neutral' | 'cyan' | 'lime' | 'amber' | 'coral'
  icon?: IconName
}

export function Badge({ children, tone = 'neutral', icon }: BadgeProps) {
  return (
    <span className={`badge badge--${tone}`}>
      {icon && <Icon name={icon} />}
      {children}
    </span>
  )
}
