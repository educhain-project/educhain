import { useState, useRef } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { FileUpIcon, DownloadIcon, UploadIcon } from 'lucide-react'
import { toast } from 'sonner'
import Papa from 'papaparse'
import type { BatchVerificationItem } from './types'

interface BatchVerificationUploadProps {
  onItemsLoaded: (items: BatchVerificationItem[]) => void
}

export function BatchVerificationUpload({
  onItemsLoaded,
}: BatchVerificationUploadProps) {
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [csvError, setCsvError] = useState('')
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const validateCsvFile = (file: File): string | null => {
    if (!file) return 'No file selected'
    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      return 'Only CSV files are allowed'
    }
    if (file.size > 10 * 1024 * 1024) {
      return 'File size must be less than 10MB'
    }
    return null
  }

  const handleCsvFileSelect = (file: File) => {
    const error = validateCsvFile(file)
    if (error) {
      setCsvError(error)
      setCsvFile(null)
      return
    }

    setCsvError('')
    setCsvFile(file)

    // Parse CSV file
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsedData = results.data as Record<string, string>[]

        if (parsedData.length === 0) {
          setCsvError('CSV file is empty')
          return
        }

        // Expected columns
        const requiredColumns = [
          'studentName',
          'credentialName',
          'verificationLink',
        ]
        const fileColumns = Object.keys(parsedData[0] || {})
        const missingColumns = requiredColumns.filter(
          (col) => !fileColumns.includes(col)
        )

        if (missingColumns.length > 0) {
          setCsvError(`Missing required columns: ${missingColumns.join(', ')}`)
          return
        }

        // Convert to batch items format
        const batchData: BatchVerificationItem[] = parsedData.map(
          (row, index) => ({
            id: `batch-${Date.now()}-${index}`,
            studentName: row.studentName?.trim() || '',
            credentialName: row.credentialName?.trim() || '',
            verificationLink: row.verificationLink?.trim() || '',
            status: 'pending',
          })
        )

        onItemsLoaded(batchData)
        toast.success(`Loaded ${batchData.length} items from CSV`)
      },
      error: (error) => {
        setCsvError('Failed to parse CSV file: ' + error.message)
      },
    })
  }

  const handleCsvDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleCsvDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }

  const handleCsvDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) {
      handleCsvFileSelect(file)
    }
  }

  const handleCsvFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleCsvFileSelect(file)
    }
  }

  const downloadCsvTemplate = () => {
    const csvContent =
      'studentName,credentialName,verificationLink\nJohn Doe,Bachelor of Science,https://educhain.app/verify/12345\nJane Smith,Master of Arts,https://educhain.app/verify/67890'
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'batch_verification_template.csv'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  const resetUpload = () => {
    setCsvFile(null)
    setCsvError('')
    onItemsLoaded([])
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileUpIcon className="h-5 w-5" />
          Batch Verification
        </CardTitle>
        <CardDescription>
          Upload a CSV file to verify multiple credentials at once
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label>CSV Upload</Label>
            <Button variant="outline" size="sm" onClick={downloadCsvTemplate}>
              <DownloadIcon className="h-4 w-4 mr-2" />
              Download Template
            </Button>
          </div>

          <div
            className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
              csvError
                ? 'border-red-300 bg-red-50'
                : isDragOver
                  ? 'border-blue-400 bg-blue-50'
                  : csvFile
                    ? 'border-green-300 bg-green-50'
                    : 'border-gray-300'
            }`}
            onDragOver={handleCsvDragOver}
            onDragLeave={handleCsvDragLeave}
            onDrop={handleCsvDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleCsvFileInputChange}
              className="hidden"
            />

            {csvFile ? (
              <div className="space-y-2">
                <UploadIcon className="mx-auto h-8 w-8 text-green-500" />
                <p className="text-sm font-medium text-green-700">
                  {csvFile.name}
                </p>
                <p className="text-xs text-gray-500">
                  {(csvFile.size / 1024).toFixed(2)} KB
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={resetUpload}
                >
                  Remove file
                </Button>
              </div>
            ) : (
              <div>
                <UploadIcon className="mx-auto h-8 w-8 text-gray-400" />
                <p className="mt-2 text-sm text-gray-600">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="font-medium text-blue-600 hover:text-blue-500"
                  >
                    Click to upload
                  </button>{' '}
                  or drag and drop CSV file
                </p>
                <p className="text-xs text-gray-500">CSV up to 10MB</p>
              </div>
            )}
          </div>

          {csvError && <p className="text-sm text-red-600">{csvError}</p>}
        </div>
      </CardContent>
    </Card>
  )
}
