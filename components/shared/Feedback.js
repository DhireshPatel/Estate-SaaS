import Icon from './Icon';

export function Alert({ type = 'error', children }) {
  if (!children) return null;
  return <div className={`alert alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>{children}</div>;
}

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="loading" role="status">
      <span className="spinner" /> {label}
    </div>
  );
}

export function EmptyState({ icon = 'home', title, children }) {
  return (
    <div className="empty">
      <Icon name={icon} size={36} />
      <h3>{title}</h3>
      {children}
    </div>
  );
}

export function SetupNotice() {
  return (
    <div className="container section">
      <EmptyState icon="settings" title="Supabase is not configured yet">
        <p>Copy <code>.env.example</code> to <code>.env.local</code>, add your Supabase URL and anon key, then restart the app. See README.md.</p>
      </EmptyState>
    </div>
  );
}
