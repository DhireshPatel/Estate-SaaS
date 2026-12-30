import Icon from '@/components/shared/Icon';

export default function AuthCard({ title, subtitle, children }) {
  return (
    <main className="auth">
      <div className="auth-card">
        <span className="brand-mark"><Icon name="home" size={22} /></span>
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
        {children}
      </div>
    </main>
  );
}
