import { Button } from "@/components/ui/button"
import type { HistoryItem, Notify } from "@/hooks/useScreenshotLogic"
import { downloadImage, imageToPng, originalImageName } from "@/lib/image"
import Link from "next/link"
import { Copy, Download, Trash2, Maximize2, History, Pipette, Wand2 } from "lucide-react"

interface ToolbarProps {
  image: HistoryItem
  historyCount: number
  onToggleHistory: () => void
  onToggleFullscreen: () => void
  onClear: () => void
  onNotify: Notify
}

export const Toolbar = ({ image, historyCount, onToggleHistory, onToggleFullscreen, onClear, onNotify }: ToolbarProps) => {

  const copyToClipboard = async () => {
    const clipboard = navigator.clipboard
    if (!clipboard?.write || typeof ClipboardItem === "undefined") {
      onNotify("error", "Image copying is unavailable here. Use Download instead.")
      return
    }

    try {
      const png = imageToPng(image.dataUrl)
      // Start the clipboard write during the click, while the PNG is being prepared.
      const write = async () => clipboard.write([new ClipboardItem({ "image/png": png })])
      await Promise.all([png, write()])
      onNotify("success", "Image copied to clipboard.")
    } catch {
      onNotify("error", "Couldn’t copy the image to the clipboard. Use Download instead.")
    }
  }

  const handleColorPick = async () => {
    // @ts-ignore - EyeDropper API ist experimentell
    if (!window.EyeDropper) {
      alert("Your browser does not support the EyeDropper API"); return;
    }
    try {
      // @ts-ignore
      const eyeDropper = new window.EyeDropper()
      const result = await eyeDropper.open()
      try {
        await navigator.clipboard.writeText(result.sRGBHex)
        onNotify("success", `Copied ${result.sRGBHex}.`)
      } catch {
        onNotify("error", "Couldn’t copy the color to the clipboard.")
      }
    } catch { /* Cancelled */ }
  }

  const downloadOriginal = () => {
    const filename = originalImageName(image.name, image.dataUrl, `screenshot-${image.id}`)
    downloadImage(image.dataUrl, filename)
    onNotify("success", "Download started.")
  }

  return (
    <div className="flex flex-wrap items-center justify-between p-3 gap-2 border-b border-slate-200 bg-slate-50">
      <div className="flex items-center gap-4 text-xs text-slate-500 font-mono hidden sm:flex">
        <span title="Dimensions">{image.width} x {image.height}px</span>
        <span title="File Size">{image.size}</span>
      </div>

      <div className="flex items-center gap-1 ml-auto">
        <Button onClick={handleColorPick} variant="ghost" size="sm" className="h-8 gap-2" title="Pick Color">
          <Pipette className="w-4 h-4" /> <span className="hidden sm:inline">Color</span>
        </Button>
        <div className="w-px h-4 bg-slate-300 mx-1" />
        <Button variant="ghost" size="sm" asChild className="h-8 gap-2 bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 transition-colors">
          <Link href={`/beautify?id=${image.id}`}>
            <Wand2 className="w-4 h-4 text-purple-500" />
            <span className="hidden sm:inline bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600 font-medium">Beautify</span>
          </Link>
        </Button>
        <div className="w-px h-4 bg-slate-300 mx-1" />
        <Button onClick={onToggleHistory} variant="ghost" size="sm" className="h-8 gap-2">
          <History className="w-4 h-4" />
          <span className="hidden sm:inline">History {historyCount > 0 && `(${historyCount})`}</span>
        </Button>
        <Button onClick={onToggleFullscreen} aria-label="Open fullscreen" title="Open fullscreen" variant="ghost" size="sm" className="h-8">
          <Maximize2 className="w-4 h-4" />
        </Button>
        <Button onClick={copyToClipboard} aria-label="Copy image" title="Copy image" variant="ghost" size="sm" className="h-8">
          <Copy className="w-4 h-4" />
        </Button>
        <Button onClick={downloadOriginal} aria-label="Download image" title="Download image" variant="ghost" size="sm" className="h-8">
          <Download className="w-4 h-4" />
        </Button>
        <Button onClick={onClear} variant="ghost" size="sm" className="h-8 text-red-600 hover:text-red-700">
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}
