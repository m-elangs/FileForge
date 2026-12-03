import JSZip from 'jszip'

export interface ZipEntryInput {
  filename: string
  blob: Blob
}

export async function createZipArchive(
  entries: ZipEntryInput[],
  onProgress?: (percent: number) => void
): Promise<Blob> {
  const zip = new JSZip()
  const usedNames = new Map<string, number>()

  for (const entry of entries) {
    let finalName = entry.filename
    const count = usedNames.get(finalName) ?? 0
    if (count > 0) {
      const dotIdx = finalName.lastIndexOf('.')
      if (dotIdx > 0) {
        finalName = `${finalName.slice(0, dotIdx)} (${count + 1})${finalName.slice(dotIdx)}`
      } else {
        finalName = `${finalName} (${count + 1})`
      }
    }
    usedNames.set(entry.filename, count + 1)
    zip.file(finalName, entry.blob)
  }

  return await zip.generateAsync(
    {
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    },
    (metadata) => {
      if (onProgress) {
        onProgress(Math.round(metadata.percent))
      }
    }
  )
}
