import { COMMENT_CONFIG } from '@/lib/comments-config'

// Big photos are shrunk before upload (max side 1600 px, webp). Falls back to the original file.
export async function shrinkImage(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file
  if (file.size <= COMMENT_CONFIG.imageShrinkOverBytes) return file
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, COMMENT_CONFIG.imageMaxSide / Math.max(bmp.width, bmp.height))
    const w = Math.max(1, Math.round(bmp.width * scale))
    const h = Math.max(1, Math.round(bmp.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(bmp, 0, 0, w, h)
    bmp.close()
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.82))
    if (!blob || blob.size >= file.size) return file
    const base = file.name.replace(/\.[^.]+$/, '') || 'photo'
    return new File([blob], `${base}.webp`, { type: 'image/webp' })
  } catch {
    return file
  }
}
