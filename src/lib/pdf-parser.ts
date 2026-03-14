export async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const PDFParser = require('pdf2json')

  return new Promise((resolve, reject) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const parser = new PDFParser() as any

    parser.on('pdfParser_dataReady', () => {
      resolve(parser.getRawTextContent() as string)
    })

    parser.on('pdfParser_dataError', (err: { parserError: Error }) => {
      reject(err.parserError)
    })

    parser.parseBuffer(buffer)
  })
}
