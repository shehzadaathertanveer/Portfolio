import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { settingService } from '../services/settingService'
import { DEFAULT_CAT_NAME, DEFAULT_SOCIALS } from '../utils/constants'

const CatContext = createContext({
  catName: DEFAULT_CAT_NAME,
  setCatName: () => {},
  socials: DEFAULT_SOCIALS,
  refresh: () => Promise.resolve(),
})

/**
 * The cat's name and the public contact/social links are site settings the
 * studio can edit. The public site reads them once on load and every component
 * shares the same values through context.
 */
export const CatProvider = ({ children }) => {
  const [catName, setCatName] = useState(DEFAULT_CAT_NAME)
  const [socials, setSocials] = useState(DEFAULT_SOCIALS)

  const applySettings = useCallback((data) => {
    const name = data?.catName
    if (name) setCatName(name)
    if (data?.socials) {
      setSocials({ ...DEFAULT_SOCIALS, ...data.socials })
    }
  }, [])

  const refresh = useCallback(async () => {
    try {
      const response = await settingService.get()
      applySettings(response.data)
    } catch {
      // Keep the defaults if the API is asleep.
    }
  }, [applySettings])

  useEffect(() => {
    let cancelled = false
    settingService
      .get()
      .then((response) => {
        if (cancelled) return
        applySettings(response.data)
      })
      .catch(() => {
        // Keep the defaults if the API is asleep.
      })
    return () => {
      cancelled = true
    }
  }, [applySettings])

  return (
    <CatContext.Provider value={{ catName, setCatName, socials, refresh }}>
      {children}
    </CatContext.Provider>
  )
}

export const useCat = () => useContext(CatContext)
