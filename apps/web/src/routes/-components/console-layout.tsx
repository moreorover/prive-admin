import type { ReactNode } from "react"

type Heading = { title?: ReactNode; description?: ReactNode; actions?: ReactNode }
export function HeadingBar({ title, description, actions }: Heading) {
  return (
    <div className="title">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions}
    </div>
  )
}
export function Panel({ title, description, actions, children }: Heading & { children: ReactNode }) {
  return (
    <div className="opPanel">
      {(title || actions || description) && (
        <div className="opBetween">
          <div>
            <h2>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </div>
  )
}
export function Toolbar({ count, countLabel, children }: { count: number; countLabel: string; children: ReactNode }) {
  return (
    <div className="opToolbar">
      <div className="opTools">{children}</div>
      <span role="status">
        {count} {countLabel}
      </span>
    </div>
  )
}
