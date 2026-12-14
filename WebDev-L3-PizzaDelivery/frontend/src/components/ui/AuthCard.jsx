/** Centered card used by every auth page. variant="admin" for the admin console. */
export default function AuthCard({ icon: Icon, title, subtitle, variant = "customer", children, footer }) {
  return (
    <main className={`auth-page auth-${variant}`}>
      <section className="auth-card" aria-labelledby="auth-title">
        <header className="auth-header">
          {Icon && (
            <div className="auth-icon" aria-hidden="true">
              <Icon size={28} />
            </div>
          )}
          <h1 id="auth-title">{title}</h1>
          {subtitle && <p className="auth-subtitle">{subtitle}</p>}
        </header>
        {children}
        {footer && <footer className="auth-footer">{footer}</footer>}
      </section>
    </main>
  );
}
