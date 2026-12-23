import { ArrowRight, CircleAlert, CircleHelp, LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'

const stateIcons = {
  loading: LoaderCircle,
  empty: CircleHelp,
  error: CircleAlert,
}

export function CatalogueState({ state = 'empty', title, message, actionLabel, actionHref, onAction }) {
  const Icon = stateIcons[state] ?? CircleHelp
  const role = state === 'error' ? 'alert' : 'status'

  return (
    <div className={`catalogue-state catalogue-state-${state}`} role={role} aria-live={state === 'error' ? 'assertive' : 'polite'}>
      <span className="catalogue-state-icon" aria-hidden="true">
        <Icon size={22} className={state === 'loading' ? 'auth-spinner' : undefined} />
      </span>
      <div>
        <h3>{title}</h3>
        <p>{message}</p>
      </div>
      {actionLabel && onAction && (
        <button type="button" className="button button-outline" onClick={onAction}>
          {actionLabel}
        </button>
      )}
      {actionLabel && !onAction && actionHref && (
        <Link className="button button-outline" to={actionHref}>
          <span>{actionLabel}</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}
