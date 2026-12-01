"use client"

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { loadImage } from "@/lib/image"

export interface Notification {
  type: "success" | "error"
  message: string
}

export type Notify = (type: Notification["type"], message: string) => void

export interface HistoryItem {
  id: string
  dataUrl: string
  timestamp: string
  name: string
  width: number
  height: number
  size: string
}

const STORAGE_KEY = "screenshot-history"
const MAX_HISTORY = 5

function isHistoryItem(value: unknown): value is HistoryItem {
  if (!value || typeof value !== "object") return false
  const item = value as Partial<HistoryItem>
  return typeof item.id === "string" &&
    typeof item.dataUrl === "string" && item.dataUrl.startsWith("data:image/") &&
    typeof item.timestamp === "string" && typeof item.name === "string" &&
    typeof item.size === "string" &&
    typeof item.width === "number" && Number.isInteger(item.width) && item.width > 0 &&
    typeof item.height === "number" && Number.isInteger(item.height) && item.height > 0
}

function readHistory(): HistoryItem[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    const items: unknown = saved ? JSON.parse(saved) : []
    return Array.isArray(items) ? items.filter(isHistoryItem).slice(0, MAX_HISTORY) : []
  } catch (error) {
    console.error("Failed to load history", error)
    return []
  }
}

function saveHistoryItem(item: HistoryItem) {
  const previous = readHistory()
  const next = [item, ...previous.filter((entry) => entry.dataUrl !== item.dataUrl)].slice(0, MAX_HISTORY)

  while (next.length > 0) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    } catch (error) {
      if (!(error instanceof DOMException) ||
        !["QuotaExceededError", "NS_ERROR_DOM_QUOTA_REACHED"].includes(error.name)) {
        console.error("Failed to save history", error)
        break
      }
      next.pop()
    }
  }

  // A failed write leaves the previous history intact, even if the new image alone is too large.
  return previous
}

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 Bytes"
  const units = ["Bytes", "KB", "MB", "GB", "TB"]
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${Number((bytes / 1024 ** index).toFixed(2))} ${units[index]}`
}

function readImageFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result)
      else reject(new Error("Could not read image"))
    }
    reader.onerror = () => reject(reader.error)
    reader.onabort = () => reject(new Error("Image read was cancelled"))
    reader.readAsDataURL(file)
  })
}

function useScreenshotState() {
  const [image, setImage] = useState<HistoryItem | null>(null)
  const [savedHistory, setSavedHistory] = useState<HistoryItem[] | null>(null)
  const [notification, setNotification] = useState<Notification | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const notificationTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestImport = useRef(0)

  const [isFullscreen, setIsFullscreen] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [showHistory, setShowHistory] = useState(false)

  useEffect(() => {
    setSavedHistory(readHistory())

    const syncHistory = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setSavedHistory(readHistory())
    }
    window.addEventListener("storage", syncHistory)
    return () => window.removeEventListener("storage", syncHistory)
  }, [])

  useEffect(() => () => {
    if (notificationTimer.current !== null) clearTimeout(notificationTimer.current)
  }, [])

  const notify = useCallback<Notify>((type, message) => {
    if (notificationTimer.current !== null) clearTimeout(notificationTimer.current)
    setNotification({ type, message })
    notificationTimer.current = setTimeout(() => {
      setNotification(null)
      notificationTimer.current = null
    }, 3000)
  }, [])

  const processImageFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) {
      notify("error", "Choose an image file.")
      return
    }

    const request = ++latestImport.current
    setIsLoading(true)
    try {
      const dataUrl = await readImageFile(file)
      if (request !== latestImport.current) return
      const decoded = await loadImage(dataUrl)
      if (request !== latestImport.current) return

      const item: HistoryItem = {
        id: `${Date.now()}-${crypto.getRandomValues(new Uint32Array(1))[0]}`,
        dataUrl,
        timestamp: new Date().toISOString(),
        name: file.name,
        width: decoded.naturalWidth,
        height: decoded.naturalHeight,
        size: formatBytes(file.size),
      }
      setImage(item)
      setZoom(1)
      setRotation(0)

      const history = saveHistoryItem(item)
      setSavedHistory(history)
      notify("success", history[0]?.id === item.id
        ? "Image opened."
        : "Image opened. It couldn’t be saved to history.")
    } catch {
      if (request === latestImport.current) notify("error", "Couldn’t open this image.")
    } finally {
      if (request === latestImport.current) setIsLoading(false)
    }
  }, [notify])

  const clearImage = useCallback(() => {
    latestImport.current++
    setIsLoading(false)
    setImage(null)
    setZoom(1)
    setRotation(0)
    setIsFullscreen(false)
  }, [])

  const loadFromHistory = useCallback((item: HistoryItem) => {
    latestImport.current++
    setIsLoading(false)
    setImage(item)
    setShowHistory(false)
    setZoom(1)
    setRotation(0)
  }, [])

  const clearHistory = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY)
      setSavedHistory([])
    } catch {
      notify("error", "Couldn’t clear screenshot history.")
    }
  }, [notify])

  return {
    image,
    history: savedHistory ?? [],
    isHistoryLoading: savedHistory === null,
    notification,
    notify,
    isLoading,
    isFullscreen,
    setIsFullscreen,
    zoom,
    setZoom,
    rotation,
    setRotation,
    showHistory,
    setShowHistory,
    processImageFile,
    clearImage,
    loadFromHistory,
    clearHistory,
  }
}

const ScreenshotContext = createContext<ReturnType<typeof useScreenshotState> | null>(null)

export function ScreenshotProvider({ children }: { children: ReactNode }) {
  const state = useScreenshotState()
  return <ScreenshotContext.Provider value={state}>{children}</ScreenshotContext.Provider>
}

export function useScreenshotLogic() {
  const context = useContext(ScreenshotContext)
  if (!context) throw new Error("ScreenshotProvider is required")
  return context
}
