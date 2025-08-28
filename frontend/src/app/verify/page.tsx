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
import { FileUpIcon, SearchIcon, DownloadIcon, UploadIcon } from 'lucide-react'
import { toast } from 'sonner'
import Papa from 'papaparse'

interface BatchVerificationItem {
  id: string
  studentName: string
  credentialName: string
  verificationLink: string
  status?: 'pending' | 'verified' | 'failed'
  result?: string
}

export default function VerifyPage() {
  const [verificationLink, setVerificationLink] = useState('')
  const [linkError, setLinkError] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)

  // Batch verification state
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [csvError, setCsvError] = useState('')
  const [isDragOver, setIsDragOver] = useState(false)
  const [batchItems, setBatchItems] = useState<BatchVerificationItem[]>([])
  const [isBatchVerifying, setIsBatchVerifying] = useState(false)
  const [batchProgress, setBatchProgress] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const validateLink = (link: string) => {
    let error = ''

    if (!link.trim()) {
      error = 'Verification link is required'
    } else if (!link.startsWith('http://') && !link.startsWith('https://')) {
      error = 'Link must start with http:// or https://'
    } else {
      try {
        new URL(link)
      } catch {
        error = 'Please enter a valid URL'
      }
    }

    setLinkError(error)
    return error === ''
  }

  const handleLinkChange = (value: string) => {
    setVerificationLink(value)
    validateLink(value)
  }

  const isLinkFormValid = () => {
    return linkError === '' && verificationLink.trim() !== ''
  }

  const handleVerifyCredential = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!isLinkFormValid()) return

    setIsVerifying(true)

    try {
      await new Promise((resolve) => setTimeout(resolve, 2000))

      // 85% success rate simulation
      if (Math.random() > 0.15) {
        toast.success('Credential verified successfully!', {
          description: 'This credential is authentic and valid',
        })
      } else {
        toast.error('Credential verification failed', {
          description:
            'This credential could not be verified or may be invalid',
        })
      }
    } catch {
      toast.error('Verification failed', {
        description: 'Please try again later',
      })
    } finally {
      setIsVerifying(false)
    }
  }

  // Batch verification functions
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

        setBatchItems(batchData)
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

  const handleBatchVerification = async () => {
    if (batchItems.length === 0) {
      toast.error('No items to verify')
      return
    }

    setIsBatchVerifying(true)
    setBatchProgress(0)

    try {
      const totalItems = batchItems.length
      let verifiedCount = 0
      let failedCount = 0

      for (let i = 0; i < totalItems; i++) {
        // Simulate verification delay
        await new Promise((resolve) => setTimeout(resolve, 1000))

        // 85% success rate simulation
        const isVerified = Math.random() > 0.15

        setBatchItems((prev) =>
          prev.map((item) =>
            item.id === batchItems[i].id
              ? {
                  ...item,
                  status: isVerified ? 'verified' : 'failed',
                  result: isVerified
                    ? 'Valid credential'
                    : 'Verification failed',
                }
              : item
          )
        )

        if (isVerified) {
          verifiedCount++
        } else {
          failedCount++
        }

        setBatchProgress(Math.round(((i + 1) / totalItems) * 100))
      }

      toast.success(`Batch verification complete!`, {
        description: `${verifiedCount} verified, ${failedCount} failed`,
      })
    } catch {
      toast.error('Batch verification failed', {
        description: 'Please try again later',
      })
    } finally {
      setIsBatchVerifying(false)
    }
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Verify Credentials</h1>
        <p className="text-muted-foreground">
          Enter credential information to verify authenticity. No wallet
          connection required.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SearchIcon className="h-5 w-5" />
            Single Verification
          </CardTitle>
          <CardDescription>
            Verify a single credential using its verification link
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleVerifyCredential} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="verificationLink">Verification Link</Label>
              <Input
                id="verificationLink"
                type="url"
                placeholder="https://educhain.app/verify/..."
                value={verificationLink}
                onChange={(e) => handleLinkChange(e.target.value)}
                disabled={isVerifying}
                className={
                  linkError ? 'border-red-500 focus-visible:ring-red-500' : ''
                }
              />
              {linkError && <p className="text-sm text-red-600">{linkError}</p>}
              <p className="text-sm text-muted-foreground">
                Paste the verification link shared by the credential holder
              </p>
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={isVerifying || !isLinkFormValid()}
            >
              {isVerifying ? 'Verifying...' : 'Verify Credential'}
            </Button>
          </form>
        </CardContent>
      </Card>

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
                    onClick={() => {
                      setCsvFile(null)
                      setCsvError('')
                      setBatchItems([])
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
                  <p className="text-xs text-gray-500">CSV up to 10MB</p>
                </div>
              )}
            </div>

            {csvError && <p className="text-sm text-red-600">{csvError}</p>}

            {/* Results Table */}
            {batchItems.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>
                    Verification Results ({batchItems.length} items)
                  </Label>
                  <Button
                    onClick={handleBatchVerification}
                    disabled={isBatchVerifying}
                    size="sm"
                  >
                    {isBatchVerifying
                      ? `Verifying... ${batchProgress}%`
                      : 'Start Verification'}
                  </Button>
                </div>

                <div className="border rounded-lg overflow-hidden">
                  <div className="max-h-[400px] overflow-auto">
                    <div className="min-w-full">
                      {/* Header */}
                      <div className="bg-gray-50 border-b sticky top-0 z-10">
                        <div className="grid grid-cols-12 gap-2 p-3 font-medium text-sm text-gray-700">
                          <div className="col-span-3">Student Name</div>
                          <div className="col-span-4">Credential Name</div>
                          <div className="col-span-3">Status</div>
                          <div className="col-span-2">Result</div>
                        </div>
                      </div>

                      {/* Body */}
                      <div className="divide-y">
                        {batchItems.map((item) => (
                          <div
                            key={item.id}
                            className="grid grid-cols-12 gap-2 p-3 hover:bg-gray-50"
                          >
                            <div className="col-span-3 text-sm">
                              {item.studentName}
                            </div>
                            <div className="col-span-4 text-sm">
                              {item.credentialName}
                            </div>
                            <div className="col-span-3">
                              <span
                                className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                  item.status === 'verified'
                                    ? 'bg-green-100 text-green-800'
                                    : item.status === 'failed'
                                      ? 'bg-red-100 text-red-800'
                                      : 'bg-yellow-100 text-yellow-800'
                                }`}
                              >
                                {item.status === 'pending'
                                  ? 'Pending'
                                  : item.status === 'verified'
                                    ? 'Verified'
                                    : 'Failed'}
                              </span>
                            </div>
                            <div className="col-span-2 text-sm text-gray-600">
                              {item.result || '-'}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                {isBatchVerifying && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>Verifying credentials...</span>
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
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
