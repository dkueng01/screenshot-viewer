"use client"

import { Suspense, useId, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import { ArrowLeft, Copy, Download, Image as ImageIcon, LoaderCircle, Wand2 } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { useScreenshotLogic, type HistoryItem, type Notification } from "@/hooks/useScreenshotLogic"
import { beautifiedSize, gradientCss, GRADIENTS, PADDING_OPTIONS, RADIUS_OPTIONS, renderBeautifiedPng, SHADOW_OPTIONS } from "@/lib/beautify"
import { copyPng, downloadImage } from "@/lib/image"

function LoadingImage() {
  return (
    <div role="status" className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
      <p className="text-slate-500">Loading image…</p>
    </div>
  )
}

function BeautifierContent() {
  const id = useSearchParams().get("id")
  const { image, history, isHistoryLoading } = useScreenshotLogic()
  const imageItem = image?.id === id ? image : history.find((item) => item.id === id)

  if (imageItem) return <BeautifyEditor key={imageItem.id} imageItem={imageItem} />
  if (id && isHistoryLoading) return <LoadingImage />

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-4 text-center">
      <h1 className="text-2xl font-bold text-slate-800">Image unavailable</h1>
      <p className="text-slate-500">Open a screenshot in the viewer to use Beautify.</p>
      <Button asChild variant="outline">
        <Link href="/">
          <ArrowLeft className="h-4 w-4" />
          Back to Viewer
        </Link>
      </Button>
    </div>
  )
}

function SettingOptions<Option extends { label: string, shortLabel: string }>({
  label, options, selected, onSelect,
}: {
  label: string
  options: readonly Option[]
  selected: Option
  onSelect: (option: Option) => void
}) {
  const labelId = useId()

  return (
    <div className="flex items-center justify-between gap-3">
      <h3 id={labelId} className="text-xs font-bold uppercase tracking-wider text-slate-600">
        {label}
      </h3>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="grid w-40 max-w-[65%] shrink-0 grid-cols-4 gap-0.5 rounded-lg border border-slate-200 bg-slate-50 p-0.5"
      >
        {options.map((option) => (
          <label key={option.label} title={option.label} className="min-w-0 cursor-pointer">
            <input
              type="radio"
              name={labelId}
              aria-label={option.label}
              checked={selected === option}
              onChange={() => onSelect(option)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="flex h-8 items-center justify-center rounded-md text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 peer-checked:bg-blue-100 peer-checked:text-blue-800 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-blue-500"
            >
              {option.shortLabel}
            </span>
          </label>
        ))}
      </div>
    </div>
  )
}

function BeautifyEditor({ imageItem }: { imageItem: HistoryItem }) {
  const [gradient, setGradient] = useState(GRADIENTS[0])
  const [padding, setPadding] = useState(PADDING_OPTIONS[1])
  const [radius, setRadius] = useState(RADIUS_OPTIONS[2])
  const [shadow, setShadow] = useState(SHADOW_OPTIONS[2])
  const [exportAction, setExportAction] = useState<"copy" | "download" | null>(null)
  const [exportFeedback, setExportFeedback] = useState<Notification | null>(null)

  const previewRef = useRef<HTMLImageElement>(null)
  const output = beautifiedSize(imageItem, padding.value)
  const previewUnits = 100 / output.width

  const createPng = async () => {
    const image = previewRef.current
    if (!image) throw new Error("Screenshot preview is unavailable")

    await image.decode()
    return renderBeautifiedPng(image, {
      gradient,
      padding: padding.value,
      radius: radius.value,
      shadow,
    })
  }

  const handleExport = async (action: "copy" | "download") => {
    setExportAction(action)
    setExportFeedback(null)

    try {
      if (action === "copy") {
        const copied = await copyPng(createPng)
        setExportFeedback(copied
          ? { type: "success", message: "Image copied to clipboard." }
          : { type: "error", message: "Image copying is unavailable here. Use Download instead." })
        return
      }

      const blob = await createPng()
      const baseName = imageItem.name.replace(/\.[^/.]+$/, "") || "screenshot"
      const url = URL.createObjectURL(blob)

      try {
        downloadImage(url, `beautified-${baseName}.png`)
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
    } catch (error) {
      console.error("Failed to export image", error)
      setExportFeedback({
        type: "error",
        message: action === "copy"
          ? "Couldn’t copy the image to the clipboard. Use Download instead."
          : "Couldn’t export this image. Try again or open a smaller screenshot.",
      })
    } finally {
      setExportAction(null)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 transition-colors">
      <div className="mx-auto max-w-6xl pt-4 md:pt-10">
        <div className="relative mb-8 hidden text-center md:block">
          <Button
            asChild
            variant="ghost"
            className="absolute left-0 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
          >
            <Link href="/">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Link>
          </Button>

          <h1 className="text-3xl font-bold text-slate-800 flex items-center justify-center gap-3">
            <Image src="/logo.png" alt="Logo" width={32} height={32} />
            Screenshot Viewer <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-normal">v3.0</span>
          </h1>

          <p className="mt-2 text-slate-500">
            Add beautiful backgrounds, corners, and drop shadows
          </p>
        </div>

        <div className="relative mb-6 flex items-center justify-center gap-3 md:hidden">
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="absolute left-0 top-1/2 -translate-y-1/2 border border-slate-200 text-slate-500"
          >
            <Link href="/" aria-label="Back to Home">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>

          <h1 className="flex items-center justify-center gap-2 text-xl font-bold text-slate-800">
            <Wand2 className="h-5 w-5 text-purple-500" />
            Beautify Screenshot
          </h1>
        </div>

        <div className="flex min-h-[500px] flex-col overflow-hidden rounded-2xl bg-white shadow-xl animate-in fade-in zoom-in-95 duration-200 md:h-[calc(100vh-180px)] md:min-h-0 md:flex-row">
          <div className="flex min-h-0 flex-1 flex-col border-b border-slate-200 md:border-b-0 md:border-r">
            <div className="flex flex-shrink-0 items-center justify-between border-b border-slate-200 bg-slate-50/50 p-3">
              <span className="ml-2 flex items-center gap-2 text-sm font-medium text-slate-600">
                <ImageIcon className="h-4 w-4 text-slate-400" />
                Preview Window
              </span>

              <span className="mr-2 text-xs font-mono text-slate-500">
                Output {output.width} × {output.height} px
              </span>
            </div>

            <div className="relative flex min-h-[500px] flex-1 items-start justify-center overflow-auto bg-[url('/grid-pattern.svg')] bg-slate-50 p-4 md:min-h-0 md:p-8">
              <div
                className="w-full"
                style={{
                  maxWidth: `min(${output.width}px, ${72 * output.width / output.height}vh)`,
                  containerType: "inline-size",
                }}
              >
                <div
                  style={{
                    backgroundImage: gradientCss(gradient),
                    padding: `${padding.value * previewUnits}%`,
                  }}
                >
                  <img
                    ref={previewRef}
                    src={imageItem.dataUrl}
                    alt="Screenshot"
                    width={imageItem.width}
                    height={imageItem.height}
                    className="block h-auto w-full"
                    style={{
                      borderRadius: `${radius.value * previewUnits}cqw`,
                      boxShadow: `0 ${shadow.offset * previewUnits}cqw ${shadow.blur * previewUnits}cqw ${shadow.color}`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex min-h-0 w-full flex-col bg-white md:w-80 md:flex-shrink-0">
            <div className="flex-shrink-0 border-b border-slate-100 py-[10px] px-4">
              <h3 className="flex items-center gap-2 font-semibold text-slate-700">
                <Wand2 className="h-4 w-4 text-blue-500" />
                Settings
              </h3>
            </div>

            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6">
              <div>
                <div className="mb-3 flex items-baseline justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Background
                  </h3>
                  <span className="text-xs font-medium text-slate-600">{gradient.name}</span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {GRADIENTS.map((grad) => (
                    <button
                      key={grad.name}
                      type="button"
                      onClick={() => setGradient(grad)}
                      style={{ backgroundImage: gradientCss(grad) }}
                      aria-label={grad.name}
                      aria-pressed={gradient === grad}
                      className={`h-10 rounded-md border border-black/10 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700 ${gradient === grad
                          ? "ring-2 ring-blue-500 ring-offset-2"
                          : "hover:scale-105"
                        }`}
                      title={grad.name}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <SettingOptions label="Padding" options={PADDING_OPTIONS} selected={padding} onSelect={setPadding} />
                <SettingOptions label="Corners" options={RADIUS_OPTIONS} selected={radius} onSelect={setRadius} />
                <SettingOptions label="Shadow" options={SHADOW_OPTIONS} selected={shadow} onSelect={setShadow} />
              </div>
            </div>

            <div className="z-10 w-full flex-shrink-0 border-t border-slate-100 bg-white p-4 shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.02)]">
              {exportFeedback && (
                <p
                  role={exportFeedback.type === "error" ? "alert" : "status"}
                  className={`mb-3 text-sm ${exportFeedback.type === "error" ? "text-red-700" : "text-emerald-700"}`}
                >
                  {exportFeedback.message}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleExport("copy")}
                  disabled={exportAction !== null}
                  className="h-11 gap-1.5"
                >
                  {exportAction === "copy" ? <LoaderCircle className="animate-spin" /> : <Copy />}
                  {exportAction === "copy" ? "Copying…" : "Copy image"}
                </Button>
                <Button
                  type="button"
                  onClick={() => handleExport("download")}
                  disabled={exportAction !== null}
                  className="h-11 gap-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md hover:from-blue-700 hover:to-indigo-700 hover:shadow-lg"
                >
                  {exportAction === "download" ? <LoaderCircle className="animate-spin" /> : <Download />}
                  {exportAction === "download" ? "Exporting…" : "Download"}
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 hidden pb-8 text-center md:block">
          <p className="text-xs text-slate-500">
            Screenshots stay in your browser. History saves up to five recent images on this device.
          </p>
        </div>
      </div>
    </div>
  )
}

export default function BeautifyPage() {
  return (
    <Suspense fallback={<LoadingImage />}>
      <BeautifierContent />
    </Suspense>
  )
}
