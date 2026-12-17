const SPARKS = Array.from({ length: 18 }, (_, id) => ({
  id,
  angle: (id / 18) * 360,
  length: 26 + (id % 5) * 9,
  delay: (id % 6) * 0.035,
  color: ['#fff8ec', '#c8a96a', '#ff2d55', '#39ff88', '#b45cff'][id % 5],
}))

/**
 * The final detonation: a white flash everywhere, expanding shockwave rings,
 * hot rays and sparks. It fades out to hand the screen back to the intro page.
 */
const BoomFlash = () => (
  <div className="boom-root fixed inset-0 z-[80] overflow-hidden" aria-hidden="true">
    <div className="boom-white" />
    <div className="boom-rays" />
    <div className="boom-ring boom-ring--a" />
    <div className="boom-ring boom-ring--b" />
    <div className="boom-ring boom-ring--c" />
    <div className="boom-word">BOOM</div>
    <div className="boom-sparks">
      {SPARKS.map((spark) => (
        <span
          key={spark.id}
          className="boom-spark"
          style={{
            '--spark-angle': `${spark.angle}deg`,
            '--spark-length': `${spark.length}vh`,
            '--spark-delay': `${spark.delay}s`,
            '--spark-color': spark.color,
          }}
        />
      ))}
    </div>
    <div className="boom-grain" />
  </div>
)

export default BoomFlash
