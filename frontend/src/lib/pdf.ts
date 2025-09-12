import { jsPDF } from 'jspdf'

export type CredentialPdfParams = {
  studentName: string
  credentialName: string
  issuerName: string
  issuerAddress: string
  issuedAt?: Date
}

/**
 * generateCredentialPdf()
 * Creates a simple one-page PDF that captures the essential credential details.
 * Returns a File object suitable for direct upload to IPFS.
 */
export async function generateCredentialPdf({
  studentName,
  credentialName,
  issuerName,
  issuerAddress,
  issuedAt = new Date(),
}: CredentialPdfParams): Promise<File> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const margin = 72
  const pageWidth = doc.internal.pageSize.getWidth()
  const yStart = margin

  // Title
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(22)
  doc.text('Academic Credential', pageWidth / 2, yStart, { align: 'center' })

  // Subtitle
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12)
  doc.text(
    'Issued via Educhain Credential Registry',
    pageWidth / 2,
    yStart + 18,
    {
      align: 'center',
    }
  )

  // Separator
  doc.setDrawColor(200)
  doc.setLineWidth(1)
  doc.line(margin, yStart + 28, pageWidth - margin, yStart + 28)

  let y = yStart + 60
  const label = (text: string) => {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12)
    doc.text(text, margin, y)
    y += 4
  }
  const value = (text: string) => {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(14)
    const maxWidth = pageWidth - margin * 2
    const lines = doc.splitTextToSize(text, maxWidth)
    doc.text(lines, margin, y + 14)
    y += 14 + (lines.length - 1) * 14 + 18
  }

  label('Student Name')
  value(studentName)

  label('Credential Name')
  value(credentialName)

  label('Issued By')
  value(`${issuerName} (${issuerAddress})`)

  label('Issued At')
  value(issuedAt.toLocaleDateString('en-GB'))

  const blob = doc.output('blob')
  const file = new File([blob], 'credential.pdf', { type: 'application/pdf' })
  return file
}
