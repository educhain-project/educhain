'use client'

import { useState, useRef } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { mockCredentials } from '@/mock'
import {
  PlusIcon,
  FileTextIcon,
  UploadIcon,
  TrashIcon,
  DownloadIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import Papa from 'papaparse'

interface BatchCredential {
  id: string
  studentName: string
  studentAddress: string
  credentialName: string
  errors: {
    studentName: string
    studentAddress: string
    credentialName: string
  }
}

export default function InstitutionPage() {
  const [isQuickIssueOpen, setIsQuickIssueOpen] = useState(false)
  const [isBatchIssueOpen, setIsBatchIssueOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isBatchSubmitting, setIsBatchSubmitting] = useState(false)

  // Quick issue form state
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

  // Batch issue state
  const [batchCredentials, setBatchCredentials] = useState<BatchCredential[]>(
    []
  )
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [csvError, setCsvError] = useState('')
  const [isDragOver, setIsDragOver] = useState(false)
  const [batchProgress, setBatchProgress] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Calculate total credentials issued from mock data
  const totalCredentialsIssued = mockCredentials.length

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

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))

    // Validate field on change
    validateField(field, value)
  }

  const isFormValid = () => {
    const hasErrors = Object.values(errors).some((error) => error !== '')
    const hasEmptyFields = Object.values(formData).some(
      (value) => !value.trim()
    )
    return !hasErrors && !hasEmptyFields
  }

  // Batch credential validation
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

  // CSV file handling
  const validateCsvFile = (file: File): string | null => {
    if (!file) return 'No file selected'
    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      return 'Only CSV files are allowed'
    }
    if (file.size > 5 * 1024 * 1024) {
      // 5MB limit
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

        // Convert to batch credentials format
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

  // Batch data editing functions
  const updateBatchCredential = (
    id: string,
    field: keyof Omit<BatchCredential, 'id' | 'errors'>,
    value: string
  ) => {
    setBatchCredentials((prev) =>
      prev.map((credential) => {
        if (credential.id === id) {
          const updatedCredential = { ...credential, [field]: value }
          // Revalidate the field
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

  // Batch submission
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

  const handleBatchSubmit = async () => {
    if (!isBatchFormValid()) {
      toast.error('Please fix all errors before submitting')
      return
    }

    setIsBatchSubmitting(true)
    setBatchProgress(0)

    try {
      const totalCredentials = batchCredentials.length
      let successCount = 0
      let failureCount = 0

      for (let i = 0; i < totalCredentials; i++) {
        // Simulate individual credential processing
        await new Promise((resolve) => setTimeout(resolve, 500))

        // 85% success rate for each credential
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

      // Reset batch form on success
      setBatchCredentials([])
      setCsvFile(null)
      setCsvError('')
      setIsBatchIssueOpen(false)
      setBatchProgress(0)

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch {
      toast.error('Batch processing failed', {
        description: 'Please try again later',
      })
    } finally {
      setIsBatchSubmitting(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!isFormValid()) return

    setIsSubmitting(true)

    // Simulate API call with random success/failure
    try {
      await new Promise((resolve) => setTimeout(resolve, 2000)) // 2 second delay

      // 80% success rate simulation
      if (Math.random() > 0.2) {
        toast.success('Credential issued successfully!')
        setFormData({ studentName: '', studentAddress: '', credentialName: '' })
        setErrors({ studentName: '', studentAddress: '', credentialName: '' })
        setIsQuickIssueOpen(false)
      } else {
        toast.error('Failed to issue credential. Please try again.')
      }
    } catch {
      toast.error('An error occurred while issuing credential')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Institution Dashboard</h1>
        <p className="text-muted-foreground">
          Issue and manage academic credentials
        </p>
      </div>

      {/* Dashboard Overview */}
      <div className="grid gap-4 md:grid-cols-1">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Credentials Issued
            </CardTitle>
            <FileTextIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCredentialsIssued}</div>
            <p className="text-xs text-muted-foreground">
              Lifetime credential issuance
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Dialog open={isQuickIssueOpen} onOpenChange={setIsQuickIssueOpen}>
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
                  Create a credential for a student. The credential will be
                  issued immediately upon submission.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="studentName">Student Name</Label>
                  <Input
                    id="studentName"
                    placeholder="Enter student's full name"
                    value={formData.studentName}
                    onChange={(e) =>
                      handleInputChange('studentName', e.target.value)
                    }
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
                    <p className="text-sm text-red-600">
                      {errors.studentAddress}
                    </p>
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
                    <p className="text-sm text-red-600">
                      {errors.credentialName}
                    </p>
                  )}
                </div>
                <div className="flex gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsQuickIssueOpen(false)}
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

          <Dialog open={isBatchIssueOpen} onOpenChange={setIsBatchIssueOpen}>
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
                  Upload a CSV file with student data or manually add
                  credentials to issue multiple at once.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6">
                {/* CSV Upload Section */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label>CSV Upload</Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={downloadCsvTemplate}
                    >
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
                          onClick={() => {
                            setCsvFile(null)
                            setCsvError('')
                            setBatchCredentials([])
                            if (fileInputRef.current)
                              fileInputRef.current.value = ''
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

                  {csvError && (
                    <p className="text-sm text-red-600">{csvError}</p>
                  )}
                </div>

                {/* Manual Entry Option */}
                {batchCredentials.length === 0 && !csvFile && (
                  <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                    <div className="space-y-4">
                      <div>
                        <PlusIcon className="mx-auto h-8 w-8 text-gray-400" />
                        <p className="mt-2 text-sm text-gray-600">
                          No credentials to display
                        </p>
                        <p className="text-xs text-gray-500">
                          Upload a CSV file or add credentials manually
                        </p>
                      </div>
                      <Button variant="outline" onClick={addNewBatchCredential}>
                        <PlusIcon className="h-4 w-4 mr-2" />
                        Add First Credential
                      </Button>
                    </div>
                  </div>
                )}

                {/* Data Preview and Edit Section */}
                {batchCredentials.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>
                        Credential Data ({batchCredentials.length} credentials)
                      </Label>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={addNewBatchCredential}
                      >
                        <PlusIcon className="h-4 w-4 mr-2" />
                        Add Row
                      </Button>
                    </div>

                    <div className="border rounded-lg overflow-hidden">
                      <div className="max-h-[500px] overflow-auto">
                        <div className="min-w-full">
                          {/* Header */}
                          <div className="bg-gray-50 border-b sticky top-0 z-10">
                            <div className="grid grid-cols-12 gap-2 p-3 font-medium text-sm text-gray-700">
                              <div className="col-span-3">Student Name</div>
                              <div className="col-span-4">Wallet Address</div>
                              <div className="col-span-4">Credential Name</div>
                              <div className="col-span-1 text-center">
                                Action
                              </div>
                            </div>
                          </div>

                          {/* Body */}
                          <div className="divide-y">
                            {batchCredentials.map((credential, index) => (
                              <div
                                key={credential.id}
                                className="grid grid-cols-12 gap-2 p-3 hover:bg-gray-50"
                              >
                                {/* Student Name */}
                                <div className="col-span-3">
                                  <div className="space-y-1">
                                    <Input
                                      value={credential.studentName}
                                      onChange={(e) =>
                                        updateBatchCredential(
                                          credential.id,
                                          'studentName',
                                          e.target.value
                                        )
                                      }
                                      placeholder="Enter full name"
                                      className={`text-sm ${credential.errors.studentName ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                                      disabled={isBatchSubmitting}
                                    />
                                    {credential.errors.studentName && (
                                      <p className="text-xs text-red-600 leading-tight">
                                        {credential.errors.studentName}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {/* Wallet Address */}
                                <div className="col-span-4">
                                  <div className="space-y-1">
                                    <Input
                                      value={credential.studentAddress}
                                      onChange={(e) =>
                                        updateBatchCredential(
                                          credential.id,
                                          'studentAddress',
                                          e.target.value
                                        )
                                      }
                                      placeholder="0x1234567890123456789012345678901234567890"
                                      className={`text-sm font-mono ${credential.errors.studentAddress ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                                      disabled={isBatchSubmitting}
                                    />
                                    {credential.errors.studentAddress && (
                                      <p className="text-xs text-red-600 leading-tight">
                                        {credential.errors.studentAddress}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {/* Credential Name */}
                                <div className="col-span-4">
                                  <div className="space-y-1">
                                    <Input
                                      value={credential.credentialName}
                                      onChange={(e) =>
                                        updateBatchCredential(
                                          credential.id,
                                          'credentialName',
                                          e.target.value
                                        )
                                      }
                                      placeholder="e.g. Bachelor of Science in Computer Science"
                                      className={`text-sm ${credential.errors.credentialName ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                                      disabled={isBatchSubmitting}
                                    />
                                    {credential.errors.credentialName && (
                                      <p className="text-xs text-red-600 leading-tight">
                                        {credential.errors.credentialName}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {/* Actions */}
                                <div className="col-span-1 flex items-start justify-center pt-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      removeBatchCredential(credential.id)
                                    }
                                    disabled={isBatchSubmitting}
                                    className="h-8 w-8 p-0 hover:bg-red-50"
                                    title={`Remove credential ${index + 1}`}
                                  >
                                    <TrashIcon className="h-4 w-4 text-red-500" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Empty state for manual entry */}
                          {batchCredentials.length === 0 && (
                            <div className="p-8 text-center text-gray-500">
                              <p>
                                No credentials loaded. Upload a CSV file or add
                                rows manually.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Summary */}
                    <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                      <div className="flex items-center justify-between">
                        <span>
                          Total: {batchCredentials.length} credentials
                          {batchCredentials.length > 0 && (
                            <>
                              {' • '}
                              Valid:{' '}
                              {
                                batchCredentials.filter(
                                  (c) =>
                                    !c.errors.studentName &&
                                    !c.errors.studentAddress &&
                                    !c.errors.credentialName &&
                                    c.studentName.trim() &&
                                    c.studentAddress.trim() &&
                                    c.credentialName.trim()
                                ).length
                              }
                              {' • '}
                              Errors:{' '}
                              {
                                batchCredentials.filter(
                                  (c) =>
                                    c.errors.studentName ||
                                    c.errors.studentAddress ||
                                    c.errors.credentialName ||
                                    !c.studentName.trim() ||
                                    !c.studentAddress.trim() ||
                                    !c.credentialName.trim()
                                ).length
                              }
                            </>
                          )}
                        </span>
                        {batchCredentials.length > 0 && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setBatchCredentials([])
                              setCsvFile(null)
                              setCsvError('')
                              if (fileInputRef.current)
                                fileInputRef.current.value = ''
                            }}
                            disabled={isBatchSubmitting}
                          >
                            Clear All
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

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
                    onClick={() => setIsBatchIssueOpen(false)}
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
        </div>
      </div>
    </div>
  )
}
