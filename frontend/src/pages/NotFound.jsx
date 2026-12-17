import { Link } from 'react-router-dom'
import Button from '../components/common/Button'
import { useCat } from '../context/CatContext'

const NotFound = () => {
  const { catName } = useCat()

  return (
    <section className="room-ambient relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-5 py-24 text-center text-parchment">
      <div className="relative z-10 flex flex-col items-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.34em] text-gold">Lost the path</p>
        <p className="mt-3 font-serif text-8xl leading-none text-gold-light sm:text-9xl">404</p>
        <h1 className="mt-5 font-serif text-3xl text-parchment sm:text-4xl">This page has wandered off.</h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-mist sm:text-base">
          Looks like {catName} slipped away from the path. The page you are looking for does not exist.
        </p>
        <Button as={Link} to="/" className="mt-8">
          Back to Home
        </Button>
      </div>
    </section>
  )
}

export default NotFound
