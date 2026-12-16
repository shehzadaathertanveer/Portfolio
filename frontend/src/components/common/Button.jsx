const variants = {
  primary:
    'bg-gold text-ink shadow-[0_14px_34px_-16px_rgba(200,169,106,0.75)] hover:bg-gold-light active:translate-y-px',
  outline:
    'border border-gold/35 text-parchment hover:border-gold hover:bg-gold/[0.06] hover:text-gold-light',
  ghost: 'text-mist hover:text-gold-light',
  quiet: 'border border-white/10 text-mist hover:border-gold/40 hover:text-parchment',
}

const Button = ({
  as: Component = 'button',
  variant = 'primary',
  className = '',
  children,
  ...props
}) => (
  <Component
    className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold tracking-wide transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 focus-visible:ring-offset-2 focus-visible:ring-offset-ink disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant] ?? variants.primary} ${className}`}
    {...props}
  >
    {children}
  </Component>
)

export default Button
