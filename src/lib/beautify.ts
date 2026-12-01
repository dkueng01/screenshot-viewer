import { createImageCanvas, encodePng } from "@/lib/image"

export const GRADIENTS = [
  { angle: 135, colors: ["#a855f7", "#ec4899"] },
  { angle: 45, colors: ["#22d3ee", "#3b82f6"] },
  { angle: 90, colors: ["#2dd4bf", "#34d399"] },
  { angle: 225, colors: ["#fb923c", "#f43f5e"] },
  { angle: 315, colors: ["#1e293b", "#0f172a"] },
  { angle: 135, colors: ["#6366f1", "#a855f7", "#ec4899"] },
  { angle: 90, colors: ["#86efac", "#c084fc"] },
  { angle: 90, colors: ["#fb7185", "#fdba74"] },
]

export const PADDING_OPTIONS = [
  { label: "Small", value: 24 },
  { label: "Medium", value: 40 },
  { label: "Large", value: 56 },
  { label: "Extra Large", value: 80 },
]

export const RADIUS_OPTIONS = [
  { label: "None", value: 0 },
  { label: "Small", value: 12 },
  { label: "Medium", value: 16 },
  { label: "Large", value: 24 },
]

export const SHADOW_OPTIONS = [
  { label: "None", offset: 0, blur: 0, color: "transparent" },
  { label: "Subtle", offset: 10, blur: 40, color: "rgba(0, 0, 0, 0.15)" },
  { label: "Medium", offset: 20, blur: 60, color: "rgba(0, 0, 0, 0.3)" },
  { label: "Intense", offset: 30, blur: 90, color: "rgba(0, 0, 0, 0.5)" },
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
