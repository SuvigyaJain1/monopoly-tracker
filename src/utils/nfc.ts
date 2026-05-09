export const NFC_RECORD_TYPE = 'text/plain'

export function isNFCSupported(): boolean {
  return 'NDEFReader' in window
}

export async function readNFCTag(): Promise<string> {
  if (!isNFCSupported()) throw new Error('Web NFC is not supported in this browser.')
  const reader = new (window as any).NDEFReader()
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reader.abort?.()
      reject(new Error('NFC scan timed out. Try again.'))
    }, 30_000)

    reader.scan().then(() => {
      reader.onreadingerror = () => {
        clearTimeout(timeout)
        reject(new Error('Could not read NFC tag.'))
      }
      reader.onreading = (event: any) => {
        clearTimeout(timeout)
        for (const record of event.message.records) {
          if (record.recordType === 'text') {
            const decoder = new TextDecoder(record.encoding ?? 'utf-8')
            const text = decoder.decode(record.data)
            if (text.startsWith('mtag:')) {
              resolve(text.slice(5))
              return
            }
          }
        }
        reject(new Error('Tag not recognised. Make sure this tag was set up in this app.'))
      }
    }).catch((err: Error) => {
      clearTimeout(timeout)
      reject(err)
    })
  })
}

export async function writeNFCTag(playerId: string): Promise<void> {
  if (!isNFCSupported()) throw new Error('Web NFC is not supported in this browser.')
  const writer = new (window as any).NDEFReader()
  await writer.write({
    records: [{ recordType: 'text', data: `mtag:${playerId}` }],
  })
}
