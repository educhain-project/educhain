import { useRef, useState } from 'react'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DownloadIcon, PlusIcon, UploadIcon } from 'lucide-react'
import { toast } from 'sonner'
// import removed: BatchCredential is not used
import Papa from 'papaparse'
import { pinata } from '@/lib/pinata'

interface QuickIssueFormProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
}

export function QuickIssueForm({ isOpen, onOpenChange }: QuickIssueFormProps) {
  // Remove unused batchCredential state
  const [csvError, setCsvError] = useState('')
  const [csvFile, setCsvFile] = useState<File | null>(null)
  // Remove batchCredential state, use formData and errors only
  const [isDragOver, setIsDragOver] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [formData, setFormData] = useState({
    studentName: '',
    studentAddress: '',
    credentialName: '',
  })
  const [errors, setErrors] = useState({
    studentName: '',
    studentAddress: '',
    credentialName: '',
  })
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

  const validateField = (field: string, value: string) => {
    let error = ''

    switch (field) {
      case 'studentName':
        if (!value.trim()) {
          error = 'Student name is required'
        } else if (value.trim().length < 2) {
          error = 'Student name must be at least 2 characters'
        }
        break
      case 'studentAddress':
        if (!value.trim()) {
          error = 'Student wallet address is required'
        } else if (!value.startsWith('0x')) {
          error = 'Address must start with 0x'
        } else if (value.length !== 42) {
          error = 'Address must be exactly 42 characters'
        } else if (!/^0x[a-fA-F0-9]{40}$/.test(value)) {
          error = 'Address must contain only valid hexadecimal characters'
        }
        break
      case 'credentialName':
        if (!value.trim()) {
          error = 'Credential name is required'
        } else if (value.trim().length < 5) {
          error = 'Credential name must be at least 5 characters'
        }
        break
    }

    setErrors((prev) => ({
      ...prev,
      [field]: error,
    }))

    return error === ''
  }
  const validateCsvFile = (file: File): string | null => {
    if (!file) return 'No file selected'
    // if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
    //   return 'Only CSV files are allowed'
    // }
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

        // Only use the first row for formData and errors
        const row = parsedData[0]
        setFormData({
          studentName: row.studentName?.trim() || '',
          studentAddress: row.studentAddress?.trim() || '',
          credentialName: row.credentialName?.trim() || '',
        })
        setErrors({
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
        })
        toast.success('Loaded credential from CSV')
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
  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))
    validateField(field, value)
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

  const isFormValid = () => {
    const hasErrors = Object.values(errors).some((error) => error !== '')
    const hasEmptyFields = Object.values(formData).some(
      (value) => !value.trim()
    )
    return !hasErrors && !hasEmptyFields
  }
  const uploadFile = async () => {
    if (!csvFile) {
      alert('No file selected')
      return
    }

    try {
      const urlRequest = await fetch('/api/url') // Fetches the temporary upload URL
      const urlResponse = await urlRequest.json()
      const upload = await pinata.upload.public
        .file(csvFile)
        .url(urlResponse.url)
      // Assume upload returns an object with a 'cid' property

      // If you want to use the uploaded CID, you can get it from the upload response
      // Example: const uploadedCid = upload?.cid || upload?.IpfsHash || null;
      // For now, just log upload and let user enter CID manually
      console.log(upload)

      console.log(upload)
    } catch (e) {
      console.log(e)
      alert('Trouble uploading file')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!isFormValid()) return

    setIsSubmitting(true)

    try {
      await new Promise((resolve) => setTimeout(resolve, 2000))

      if (Math.random() > 0.2) {
        toast.success('Credential issued successfully!')
        setFormData({ studentName: '', studentAddress: '', credentialName: '' })
        setErrors({ studentName: '', studentAddress: '', credentialName: '' })
        onOpenChange(false)
      } else {
        toast.error('Failed to issue credential. Please try again.')
      }
      // No batchCredential state
      setCsvFile(null)
      setCsvError('')
      onOpenChange(false)
      uploadFile()

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch {
      toast.error('An error occurred while issuing credential')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PlusIcon className="h-5 w-5" />
              Issue Single Credential
            </CardTitle>
            <CardDescription>
              Create a credential for an individual student
            </CardDescription>
          </CardHeader>
        </Card>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Issue New Credential</DialogTitle>
          <DialogDescription>
            Create a credential for a student. The credential will be issued
            immediately upon submission.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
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
                      // removed: setBatchCredential(null)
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

          <div className="space-y-2">
            <Label htmlFor="studentName">Student Name</Label>
            <Input
              id="studentName"
              placeholder="Enter student's full name"
              value={formData.studentName}
              onChange={(e) => handleInputChange('studentName', e.target.value)}
              disabled={isSubmitting}
              className={
                errors.studentName
                  ? 'border-red-500 focus-visible:ring-red-500'
                  : ''
              }
            />
            {errors.studentName && (
              <p className="text-sm text-red-600">{errors.studentName}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="studentAddress">Student Wallet Address</Label>
            <Input
              id="studentAddress"
              placeholder="0x..."
              value={formData.studentAddress}
              onChange={(e) =>
                handleInputChange('studentAddress', e.target.value)
              }
              disabled={isSubmitting}
              className={
                errors.studentAddress
                  ? 'border-red-500 focus-visible:ring-red-500'
                  : ''
              }
            />
            {errors.studentAddress && (
              <p className="text-sm text-red-600">{errors.studentAddress}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="credentialName">Credential Name</Label>
            <Input
              id="credentialName"
              placeholder="e.g. Bachelor of Science in Computer Science"
              value={formData.credentialName}
              onChange={(e) =>
                handleInputChange('credentialName', e.target.value)
              }
              disabled={isSubmitting}
              className={
                errors.credentialName
                  ? 'border-red-500 focus-visible:ring-red-500'
                  : ''
              }
            />
            {errors.credentialName && (
              <p className="text-sm text-red-600">{errors.credentialName}</p>
            )}
          </div>
          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !isFormValid()}
              className="flex-1"
            >
              {isSubmitting ? 'Issuing...' : 'Issue Credential'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
