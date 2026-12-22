// ============================================================================================
//  COMMENTS: the numbers and rules in one place (safe to import from the browser too).
// ============================================================================================

export const COMMENT_CONFIG = {
  maxLength: 2000, // characters per comment (also enforced in SQL file 12)
  maxMentions: 10, // @people per comment (also in SQL)
  maxFiles: 4, // attachments per comment
  maxFileBytes: 24 * 1024 * 1024, // 24 MB per file (also the bucket limit in SQL)
  // Old files are deleted for real. Admins and mods get a warning first.
  filesKeepDays: 30, // files are deleted this many days after the comment was posted
  filesWarnDaysBefore: 7, // admins/mods are warned this many days before
  deletedKeepDays: 30, // a deleted comment stays readable for admins/mods this long
  // Photos are shrunk in the browser before upload (saves storage and data)
  imageMaxSide: 1600,
  imageShrinkOverBytes: 300 * 1024,
} as const

export type CommentTag = 'reviewer' | 'sauce'
export const COMMENT_TAGS: { id: CommentTag; label: string }[] = [
  { id: 'reviewer', label: 'Reviewer' },
  { id: 'sauce', label: 'Sauce' },
]

export type FileKind = 'image' | 'video' | 'file'

// Allowed uploads. Keep in sync with allowed_mime_types of the bucket in SQL file 12.
const BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  pdf: 'application/pdf',
  txt: 'text/plain',
  zip: 'application/zip',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
}
export const ALLOWED_MIMES = new Set(Object.values(BY_EXT))
export const FILE_ACCEPT = Object.keys(BY_EXT)
  .map((e) => `.${e}`)
  .join(',')

export function extOf(name: string) {
  const m = /\.([A-Za-z0-9]{1,8})$/.exec(name)
  return m ? m[1].toLowerCase() : ''
}

// The file type to trust: what the browser says if it is allowed, else from the extension.
export function mimeFor(name: string, reported: string) {
  if (ALLOWED_MIMES.has(reported)) return reported
  return BY_EXT[extOf(name)] ?? null
}

export function kindOf(mime: string): FileKind {
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('video/')) return 'video'
  return 'file'
}

export function fileSizeLabel(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
