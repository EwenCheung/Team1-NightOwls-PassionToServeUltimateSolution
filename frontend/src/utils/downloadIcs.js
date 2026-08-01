import { apiClient } from '@/utils/api'

// Downloads a .ics the backend generated. Every role exports a calendar from a
// different page (operator/member calendars, volunteer shift list) but the
// browser side is identical: fetch the blob, honour the filename the server
// put in Content-Disposition, click a throwaway link.
export async function downloadIcs(path, fallbackName = 'calendar.ics') {
  const res = await apiClient.getBlob(path)
  const blob = await res.blob()

  const disposition = res.headers.get('Content-Disposition')
  const match = disposition?.match(/filename[^;=\n]*=(['"]?)([^'";\n]*)\1/)
  const filename = match?.[2] || fallbackName

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
