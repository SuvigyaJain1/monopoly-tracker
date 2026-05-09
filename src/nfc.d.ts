// Minimal Web NFC type declarations
interface NDEFRecord {
  recordType: string
  mediaType?: string
  id?: string
  data?: DataView
  encoding?: string
  lang?: string
}

interface NDEFMessage {
  records: NDEFRecord[]
}

interface NDEFReadingEvent extends Event {
  serialNumber: string
  message: NDEFMessage
}

interface NDEFReader extends EventTarget {
  onreading: ((event: NDEFReadingEvent) => void) | null
  onreadingerror: ((event: Event) => void) | null
  scan(options?: { signal?: AbortSignal }): Promise<void>
  write(message: NDEFMessageInit | string, options?: { signal?: AbortSignal }): Promise<void>
  abort?: () => void
}

interface NDEFRecordInit {
  recordType: string
  mediaType?: string
  id?: string
  data?: string | BufferSource | NDEFMessageInit
  encoding?: string
  lang?: string
}

interface NDEFMessageInit {
  records: NDEFRecordInit[]
}

declare var NDEFReader: {
  prototype: NDEFReader
  new(): NDEFReader
}
