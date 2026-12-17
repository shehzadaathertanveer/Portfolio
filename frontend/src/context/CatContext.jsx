import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { settingService } from '../services/settingService'
import { DEFAULT_CAT_NAME } from '../utils/constants'

const CatContext = createContext({
  catName: DEFAULT_CAT_NAME,
  setCatName: () => {},
  refresh: () => Promise.resolve(),
})

/**
 * The cat's name is a site setting the studio can edit. The public site reads
 * it once on load and every component shares the same value through context.
 */
export const CatProvider = ({ children }) => {
  const [catName, setCatName] = useState(DEFAULT_CAT_NAME)

  const refresh = useCallback(async () => {
    try {
      const response = await settingService.get()
      const name = response.data?.catName
      if (name) setCatName(name)
    } catch {
      // Keep the default name if the API is asleep.
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    settingService
      .get()
      .then((response) => {
        if (cancelled) return
        const name = response.data?.catName
        if (name) setCatName(name)
      })
      .catch(() => {
        // Keep the default name if the API is asleep.
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <CatContext.Provider value={{ catName, setCatName, refresh }}>
      {children}
    </CatContext.Provider>
  )
}

export const useCat = () => useContext(CatContext)
