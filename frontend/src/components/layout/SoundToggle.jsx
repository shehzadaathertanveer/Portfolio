import { useEffect, useSyncExternalStore } from 'react'
import {
  getSoundEnabled,
  installSoundUnlock,
  subscribeSound,
  toggleSound,
} from '../../utils/sound'

const SpeakerIcon = ({ muted }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
    {muted ? (
      <path d="M15.5 9.5l5 5M20.5 9.5l-5 5" />
    ) : (
      <>
        <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
        <path d="M18.2 6.6a7.8 7.8 0 0 1 0 10.8" />
      </>
    )}
  </svg>
)

/**
 * Sound + music switch for the castle experience. Also arms the one-time
 * gesture listeners that let the browser start audio after the first click,
 * tap or key press.
 */
const SoundToggle = () => {
  const enabled = useSyncExternalStore(subscribeSound, getSoundEnabled, () => true)

  useEffect(() => installSoundUnlock(), [])

  return (
    <button
      type="button"
      className={`sound-toggle ${enabled ? '' : 'is-muted'}`}
      onClick={toggleSound}
      aria-pressed={enabled}
      aria-label={enabled ? 'Mute sound and music' : 'Turn sound and music on'}
      title={enabled ? 'Mute sound and music' : 'Turn sound and music on'}
      data-sound={enabled ? 'on' : 'off'}
    >
      <SpeakerIcon muted={!enabled} />
      <span className="sound-toggle-label">{enabled ? 'Sound on' : 'Muted'}</span>
    </button>
  )
}

export default SoundToggle
