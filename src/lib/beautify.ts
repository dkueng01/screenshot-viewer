import { createImageCanvas, encodePng } from "@/lib/image"

export const GRADIENTS = [
  { name: "Tidal", angle: 135, colors: ["#164e63", "#329e95", "#cdeacb"] },
  { name: "Apricot Dusk", angle: 155, colors: ["#663448", "#d27776", "#ffd0a0"] },
  { name: "Matcha", angle: 45, colors: ["#344b30", "#8da768", "#f4e5ad"] },
  { name: "Graphite", angle: 125, colors: ["#10131a", "#485362"] },
  { name: "Ultramarine", angle: 145, colors: ["#191950", "#3a4bd0", "#86b6ff"] },
  { name: "Salt Flats", angle: 25, colors: ["#d79e7a", "#eddfce", "#a9cbd9"] },
  { name: "Golden Hour", angle: 125, colors: ["#b84c27", "#efaa40", "#ffe7a6"] },
  { name: "Mulberry", angle: 150, colors: ["#2b163e", "#783d6b", "#d68da7"] },
  { name: "Porcelain", angle: 130, colors: ["#c8d6e3", "#f4f5f4", "#e5d6c8"] },
  { name: "Wildflower", angle: 120, colors: ["#7163b7", "#c390bf", "#f4dd95"] },
  { name: "Aurora", angle: 35, colors: ["#14163a", "#4642a6", "#44b5a4", "#b9f2aa"] },
  { name: "Lemon Sorbet", angle: 105, colors: ["#f8bd77", "#fff1ac", "#e2f2c5"] },
]

export const PADDING_OPTIONS = [
  { label: "Small", shortLabel: "S", value: 24 },
  { label: "Medium", shortLabel: "M", value: 40 },
  { label: "Large", shortLabel: "L", value: 56 },
  { label: "Extra Large", shortLabel: "XL", value: 80 },
]

export const RADIUS_OPTIONS = [
  { label: "None", shortLabel: "Off", value: 0 },
  { label: "Small", shortLabel: "S", value: 12 },
  { label: "Medium", shortLabel: "M", value: 16 },
  { label: "Large", shortLabel: "L", value: 24 },
]

export const SHADOW_OPTIONS = [
  { label: "None", shortLabel: "Off", offset: 0, blur: 0, color: "transparent" },
  { label: "Subtle", shortLabel: "S", offset: 10, blur: 40, color: "rgba(0, 0, 0, 0.15)" },
  { label: "Medium", shortLabel: "M", offset: 20, blur: 60, color: "rgba(0, 0, 0, 0.3)" },
  { label: "Intense", shortLabel: "L", offset: 30, blur: 90, color: "rgba(0, 0, 0, 0.5)" },
]

type Gradient = (typeof GRADIENTS)[number]
type Shadow = (typeof SHADOW_OPTIONS)[number]

export function gradientCss({ angle, colors }: Gradient) {
  return `linear-gradient(${angle}deg, ${colors.join(", ")})`
}

export function beautifiedSize(image: { width: number, height: number }, padding: number) {
  return { width: image.width + 2 * padding, height: image.height + 2 * padding }
}

export function renderBeautifiedPng(
  image: HTMLImageElement,
  { gradient, padding, radius, shadow }: {
    gradient: Gradient
    padding: number
    radius: number
    shadow: Shadow
  },
) {
  const sourceWidth = image.naturalWidth
  const sourceHeight = image.naturalHeight
  const { width, height } = beautifiedSize({ width: sourceWidth, height: sourceHeight }, padding)
  const { canvas, context } = createImageCanvas(width, height)

  const angle = gradient.angle * Math.PI / 180
  const x = Math.sin(angle)
  const y = -Math.cos(angle)
  const halfLength = (Math.abs(x) * width + Math.abs(y) * height) / 2
  const background = context.createLinearGradient(
    width / 2 - x * halfLength, height / 2 - y * halfLength,
    width / 2 + x * halfLength, height / 2 + y * halfLength,
  )
  gradient.colors.forEach((color, index) => background.addColorStop(index / (gradient.colors.length - 1), color))
  context.fillStyle = background
  context.fillRect(0, 0, width, height)

  if (shadow.blur > 0) {
    // Draw the shadow outside the image so transparent source pixels still show the gradient.
    context.save()
    context.beginPath()
    context.rect(0, 0, width, height)
    context.roundRect(padding, padding, sourceWidth, sourceHeight, radius)
    context.clip("evenodd")
    context.shadowColor = shadow.color
    context.shadowBlur = shadow.blur
    context.shadowOffsetY = shadow.offset
    context.fillStyle = "#000"
    context.beginPath()
    context.roundRect(padding, padding, sourceWidth, sourceHeight, radius)
    context.fill()
    context.restore()
  }

  context.beginPath()
  context.roundRect(padding, padding, sourceWidth, sourceHeight, radius)
  context.clip()
  context.drawImage(image, padding, padding)
  return encodePng(canvas)
}
