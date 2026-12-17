const variants = {
  primary:
    'border border-gold-light/40 bg-gradient-to-b from-gold-light via-gold to-[#a8864a] text-ink shadow-[inset_0_1px_0_rgba(255,250,235,0.6),0_14px_34px_-16px_rgba(200,169,106,0.8)] hover:brightness-110 active:translate-y-px',
  outline:
    'border border-gold/35 bg-ink-card/60 text-parchment shadow-[inset_0_1px_0_rgba(255,240,205,0.08)] hover:border-gold hover:bg-gold/[0.08] hover:text-gold-light',
  ghost: 'text-mist hover:text-gold-light',
  quiet: 'border border-gold/20 text-mist hover:border-gold/45 hover:text-parchment',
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
