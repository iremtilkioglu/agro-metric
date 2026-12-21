export type CsvCell =
  | string
  | number
  | boolean
  | null
  | undefined

function escapeCsvCell(value: CsvCell): string {
  if (value === null || value === undefined) {
    return ''
  }

  let text = String(value)

  if (
    typeof value === 'string' &&
    /^[\s\uFEFF]*[=+\-@＝＋－＠\t\r\n]/u.test(text)
  ) {
    text = "'" + text
  }

  return '"' + text.replaceAll('"', '""') + '"'
}

export function createCsv(
  headers: readonly string[],
  rows: readonly (readonly CsvCell[])[],
): string {
  if (headers.length === 0) {
    throw new Error('CSV headers cannot be empty')
  }

  if (rows.some((row) => row.length !== headers.length)) {
    throw new Error('CSV column count mismatch')
  }

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join(String.fromCharCode(13, 10))
}

export function downloadCsv(
  filename: string,
  headers: readonly string[],
  rows: readonly (readonly CsvCell[])[],
): void {
  const content = createCsv(headers, rows)

  const blob = new Blob(
    [String.fromCharCode(0xFEFF), content],
    { type: 'text/csv;charset=utf-8' },
  )

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = filename.endsWith('.csv')
    ? filename
    : filename + '.csv'

  document.body.appendChild(link)
  link.click()
  link.remove()

  window.setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 1000)
}
