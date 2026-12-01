export async function loadImage(src: string) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

export function createImageCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext("2d")
  if (!context) throw new Error("Could not create an image canvas")
  return { canvas, context }
}

export function encodePng(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error("Could not encode the PNG"))
    }, "image/png")
  })
}

export async function imageToPng(src: string) {
  if (src.startsWith("data:image/png;")) {
    return (await fetch(src)).blob()
  }

  const image = await loadImage(src)
  const { canvas, context } = createImageCanvas(image.naturalWidth, image.naturalHeight)
  context.drawImage(image, 0, 0)
  return encodePng(canvas)
}

export async function copyPng(createPng: () => Promise<Blob>) {
  const clipboard = navigator.clipboard
  if (!clipboard?.write || typeof ClipboardItem === "undefined") return false

  const png = createPng()
  // Start the clipboard write during the click, while the PNG is being prepared.
  const write = async () => clipboard.write([new ClipboardItem({ "image/png": png })])
  await Promise.all([png, write()])
  return true
}

const IMAGE_EXTENSIONS = new Map([
  ["jpeg", ["jpg", "jpeg", "jpe", "jfif"]],
  ["svg+xml", ["svg"]],
  ["vnd.microsoft.icon", ["ico"]],
  ["x-icon", ["ico"]],
  ["x-png", ["png"]],
  ["x-ms-bmp", ["bmp"]],
  ["tiff", ["tiff", "tif"]],
])

export function originalImageName(name: string, src: string, fallback: string) {
  const subtype = /^data:image\/([^;,]+)/i.exec(src)?.[1].toLowerCase()
  const extensions = subtype && /^[a-z0-9.+-]+$/.test(subtype)
    ? IMAGE_EXTENSIONS.get(subtype) ?? [subtype]
    : []
  const filename = name.trim() || fallback
  const dot = filename.lastIndexOf(".")
  const extension = dot > 0 ? filename.slice(dot + 1).toLowerCase() : ""

  if (extensions.length === 0 || extensions.includes(extension)) return filename

  const base = name.trim() && dot > 0 ? filename.slice(0, dot) : filename
  return `${base}.${extensions[0]}`
}

export function downloadImage(src: string, filename: string) {
  const link = document.createElement("a")
  link.href = src
  link.download = filename
  link.click()
}
