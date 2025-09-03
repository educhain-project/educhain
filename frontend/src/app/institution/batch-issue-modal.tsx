import { useState, useRef } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { UploadIcon, DownloadIcon } from 'lucide-react'
import { toast } from 'sonner'
import Papa from 'papaparse'
import { BatchCredentialsTable } from './batch-credentials-table'
import type { BatchCredential } from '@/types'
import { pinata } from '@/lib/pinata'

interface BatchIssueModalProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
}

export function BatchIssueModal({
  isOpen,
  onOpenChange,
}: BatchIssueModalProps) {
  const [batchCredentials, setBatchCredentials] = useState<BatchCredential[]>(
    []
  )
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [csvError, setCsvError] = useState('')
  const [isDragOver, setIsDragOver] = useState(false)
  const [isBatchSubmitting, setIsBatchSubmitting] = useState(false)
  const [batchProgress, setBatchProgress] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const validateBatchField = (field: string, value: string) => {
    let error = ''

    switch (field) {
      case 'studentName':
        if (!value.trim()) {
          error = 'Required'
        } else if (value.trim().length < 2) {
          error = 'Min 2 chars'
        }
        break
      case 'studentAddress':
        if (!value.trim()) {
          error = 'Required'
        } else if (!value.startsWith('0x')) {
          error = 'Must start with 0x'
        } else if (value.length !== 42) {
          error = 'Must be 42 chars'
        } else if (!/^0x[a-fA-F0-9]{40}$/.test(value)) {
          error = 'Invalid hex'
        }
        break
      case 'credentialName':
        if (!value.trim()) {
          error = 'Required'
        } else if (value.trim().length < 5) {
          error = 'Min 5 chars'
        }
        break
    }

    return error
  }

  const validateCsvFile = (file: File): string | null => {
    if (!file) return 'No file selected'
    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      return 'Only CSV files are allowed'
    }
    if (file.size > 5 * 1024 * 1024) {
      return 'File size must be less than 5MB'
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

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsedData = results.data as Record<string, string>[]

        if (parsedData.length === 0) {
          setCsvError('CSV file is empty')
          return
        }

        const requiredColumns = [
          'studentName',
          'studentAddress',
          'credentialName',
        ]
        const fileColumns = Object.keys(parsedData[0] || {})
        const missingColumns = requiredColumns.filter(
          (col) => !fileColumns.includes(col)
        )

        if (missingColumns.length > 0) {
          setCsvError(`Missing required columns: ${missingColumns.join(', ')}`)
          return
        }

        const batchData: BatchCredential[] = parsedData.map((row, index) => ({
          id: `batch-${Date.now()}-${index}`,
          studentName: row.studentName?.trim() || '',
          studentAddress: row.studentAddress?.trim() || '',
          credentialName: row.credentialName?.trim() || '',
          errors: {
            studentName: validateBatchField(
              'studentName',
              row.studentName?.trim() || ''
            ),
            studentAddress: validateBatchField(
              'studentAddress',
              row.studentAddress?.trim() || ''
            ),
            credentialName: validateBatchField(
              'credentialName',
              row.credentialName?.trim() || ''
            ),
          },
        }))

        setBatchCredentials(batchData)
        toast.success(`Loaded ${batchData.length} credentials from CSV`)
      },
      error: (error) => {
        setCsvError('Failed to parse CSV file: ' + error.message)
      },
    })
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) {
      handleCsvFileSelect(file)
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleCsvFileSelect(file)
    }
  }

  const downloadCsvTemplate = () => {
    const csvContent =
      'studentName,studentAddress,credentialName\nJohn Doe,0x1234567890123456789012345678901234567890,Bachelor of Science in Computer Science\nJane Smith,0x0987654321098765432109876543210987654321,Master of Business Administration'
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'credentials_template.csv'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  const updateBatchCredential = (
    id: string,
    field: keyof Omit<BatchCredential, 'id' | 'errors'>,
    value: string
  ) => {
    setBatchCredentials((prev) =>
      prev.map((credential) => {
        if (credential.id === id) {
          const updatedCredential = { ...credential, [field]: value }
          updatedCredential.errors = {
            ...credential.errors,
            [field]: validateBatchField(field, value),
          }
          return updatedCredential
        }
        return credential
      })
    )
  }

  const addNewBatchCredential = () => {
    const newCredential: BatchCredential = {
      id: `batch-${Date.now()}`,
      studentName: '',
      studentAddress: '',
      credentialName: '',
      errors: {
        studentName: 'Required',
        studentAddress: 'Required',
        credentialName: 'Required',
      },
    }
    setBatchCredentials((prev) => [...prev, newCredential])
  }

  const removeBatchCredential = (id: string) => {
    setBatchCredentials((prev) =>
      prev.filter((credential) => credential.id !== id)
    )
  }

  const clearAllCredentials = () => {
    setBatchCredentials([])
    setCsvFile(null)
    setCsvError('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const isBatchFormValid = () => {
    if (batchCredentials.length === 0) return false
    return batchCredentials.every(
      (credential) =>
        !credential.errors.studentName &&
        !credential.errors.studentAddress &&
        !credential.errors.credentialName &&
        credential.studentName.trim() &&
        credential.studentAddress.trim() &&
        credential.credentialName.trim()
    )
  }

  const uploadFile = async () => {
    toast.info('uploadFile called')
    console.log('uploadFile called, csvFile:', csvFile)
    if (!csvFile) {
      toast.error('No file selected for upload')
      return false
    }
    try {
      const urlRequest = await fetch('/api/url') // Fetches the temporary upload URL
      const urlResponse = await urlRequest.json()
      const upload = await pinata.upload.public
        .file(csvFile)
        .url(urlResponse.url)
      console.log('Pinata upload result:', upload)
      return true
    } catch (e) {
      console.log(e)
      toast.error('Trouble uploading file')
      return false
    }
  }

  const handleBatchSubmit = async () => {
    console.log('handleBatchSubmit called')
    toast.info('handleBatchSubmit called')
    try {
      if (!isBatchFormValid()) {
        toast.error('Please fix all errors before submitting')
        console.log('Batch form not valid')
        return
      }

      setIsBatchSubmitting(true)
      setBatchProgress(0)

      const totalCredentials = batchCredentials.length
      let successCount = 0
      let failureCount = 0

      for (let i = 0; i < totalCredentials; i++) {
        await new Promise((resolve) => setTimeout(resolve, 500))

        if (Math.random() > 0.15) {
          successCount++
        } else {
          failureCount++
        }

        setBatchProgress(Math.round(((i + 1) / totalCredentials) * 100))
      }

      toast.success(`Batch processing complete!`, {
        description: `${successCount} credentials issued successfully${failureCount > 0 ? `, ${failureCount} failed` : ''}`,
      })

      toast.info('Starting uploadFile from handleBatchSubmit')
      console.log('Calling uploadFile from handleBatchSubmit')
      const uploaded = await uploadFile()
      console.log('uploaded result:', uploaded)
      if (!uploaded) {
        console.log('Upload failed, aborting clear')
        return
      }
      setBatchCredentials([])
      setCsvFile(null)
      setCsvError('')
      onOpenChange(false)
      setBatchProgress(0)

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (err) {
      console.log('Error in handleBatchSubmit:', err)
      toast.error('Batch processing failed', {
        description: 'Please try again later',
      })
    } finally {
      setIsBatchSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UploadIcon className="h-5 w-5" />
              Batch Issue Credentials
            </CardTitle>
            <CardDescription>
              Upload CSV to issue multiple credentials at once
            </CardDescription>
          </CardHeader>
        </Card>
      </DialogTrigger>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Batch Issue Credentials</DialogTitle>
          <DialogDescription>
            Upload a CSV file with student data or manually add credentials to
            issue multiple at once.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* CSV Upload Section */}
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
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileInputChange}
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
                    onClick={() => {
                      setCsvFile(null)
                      setCsvError('')
                      setBatchCredentials([])
                      if (fileInputRef.current) fileInputRef.current.value = ''
                    }}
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
                  <p className="text-xs text-gray-500">CSV up to 5MB</p>
                </div>
              )}
            </div>

            {csvError && <p className="text-sm text-red-600">{csvError}</p>}
          </div>

          {/* Data Preview and Edit Section */}
          <BatchCredentialsTable
            batchCredentials={batchCredentials}
            onUpdateCredential={updateBatchCredential}
            onAddCredential={addNewBatchCredential}
            onRemoveCredential={removeBatchCredential}
            onClearAll={clearAllCredentials}
            isSubmitting={isBatchSubmitting}
          />

          {/* Progress Bar */}
          {isBatchSubmitting && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Processing credentials...</span>
                <span>{batchProgress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${batchProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isBatchSubmitting}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleBatchSubmit}
              disabled={!isBatchFormValid() || isBatchSubmitting}
              className="flex-1"
            >
              {isBatchSubmitting
                ? `Processing... (${batchProgress}%)`
                : `Issue ${batchCredentials.length} Credentials`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
