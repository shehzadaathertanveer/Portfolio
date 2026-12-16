const Loader = ({ label = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center gap-3 py-12" role="status">
    <span className="h-8 w-8 animate-spin rounded-full border-2 border-gold/20 border-t-gold" aria-hidden="true" />
    <span className="text-sm text-mist">{label}</span>
  </div>
)

export default Loader
