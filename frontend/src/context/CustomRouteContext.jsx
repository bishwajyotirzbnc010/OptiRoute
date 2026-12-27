import { createContext, useContext, useEffect, useState } from 'react'

const CustomRouteContext = createContext(null)
const STORAGE_KEY = 'optiroute_custom_route_pois'

export function CustomRouteProvider({ children }) {
  const [selectedSpots, setSelectedSpots] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedSpots))
    } catch {
      // Ignore storage quota errors
    }
  }, [selectedSpots])

  const addSpot = (poi) => {
    setSelectedSpots((prev) => {
      if (prev.some((p) => p.id === poi.id)) return prev
      return [...prev, poi]
    })
  }

  const removeSpot = (poiId) => {
    setSelectedSpots((prev) => prev.filter((p) => p.id !== poiId))
  }

  const toggleSpot = (poi) => {
    setSelectedSpots((prev) =>
      prev.some((p) => p.id === poi.id)
        ? prev.filter((p) => p.id !== poi.id)
        : [...prev, poi]
    )
  }

  const clearSpots = () => setSelectedSpots([])
  const hasSpot = (poiId) => selectedSpots.some((p) => p.id === poiId)

  return (
    <CustomRouteContext.Provider
      value={{ selectedSpots, addSpot, removeSpot, toggleSpot, clearSpots, hasSpot }}
    >
      {children}
    </CustomRouteContext.Provider>
  )
}

export function useCustomRoute() {
  const ctx = useContext(CustomRouteContext)
  if (!ctx) {
    throw new Error('useCustomRoute must be used inside CustomRouteProvider')
  }
  return ctx
}
