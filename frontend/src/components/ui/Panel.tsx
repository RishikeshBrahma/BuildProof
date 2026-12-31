import type { ReactNode } from 'react'

type PanelProps = {
  id: string
  title: string
  eyebrow: string
  accessory?: ReactNode
  children: ReactNode
  className?: string
}

export function Panel({ id, title, eyebrow, accessory, children, className = '' }: PanelProps) {
  return (
    <section id={id} className={`panel ${className}`} aria-labelledby={`${id}-title`} tabIndex={-1}>
      <header className="panel__header">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 id={`${id}-title`}>{title}</h2>
        </div>
        {accessory}
      </header>
      {children}
    </section>
  )
}
