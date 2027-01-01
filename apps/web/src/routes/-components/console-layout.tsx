import type { ReactNode } from "react"

type Heading = { title?: ReactNode; description?: ReactNode; actions?: ReactNode }
export function HeadingBar({ title, description, actions, count }: Heading & { count?: string }) {
  return (
    <div className="pageHeading opHeading">
      <div>
        <div className="opRow">
          <h1>{title}</h1>
          {count != null && (
            <span className="opMuted" role="status">
              {count}
            </span>
          )}
        </div>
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
export function Toolbar({ children }: { children: ReactNode }) {
  return (
    <div className="opToolbar">
      <div className="opTools">{children}</div>
    </div>
  )
}
