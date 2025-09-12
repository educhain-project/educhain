'use client'

import { useState, useRef, useEffect } from 'react'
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
import {
  useWriteContract,
  useWaitForTransactionReceipt,
  useReadContract,
} from 'wagmi'
import { CredentialRegistryABI } from '@/constants/abi'
import { CREDENTIAL_REGISTRY_ADDRESS, IPFS_GATEWAY } from '@/constants'
import type { Address } from 'viem'
import {
  uploadFileToIPFS,
  uploadJSONToIPFS,
  unpinFileFromIPFS,
} from '@/app/api/ipfs'
import { generateCredentialPdf } from '@/lib/pdf'
import { useUserRole } from '@/hooks/use-user-role'

interface BatchIssueModalProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onIssuedSuccess?: () => void
}

export function BatchIssueModal({
  isOpen,
  onOpenChange,
  onIssuedSuccess,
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

  // Batch issuance state
  const [uploadedCids, setUploadedCids] = useState<string[]>([])
  const [preprocessSuccessCount, setPreprocessSuccessCount] = useState(0)
  const [preprocessFailureCount, setPreprocessFailureCount] = useState(0)

  // Wallet/role and contract hooks
  const { isConnected, isInstitution, address } = useUserRole()
  const { writeContract, data: hash, error, reset } = useWriteContract()
  const { isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash })
  const { data: userData } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'users',
    args: address ? [address] : undefined,
    query: { enabled: Boolean(isConnected && address) },
  })

  const cleanupUploadedFiles = async (cids: string[]) => {
    for (const cid of cids) {
      try {
        await unpinFileFromIPFS(cid)
      } catch {}
    }
    setUploadedCids([])
  }

  // Handle transaction success
  useEffect(() => {
    if (isConfirmed) {
      toast.success('Batch issued successfully!', {
        id: 'tx',
        description: `${preprocessSuccessCount} credentials issued${preprocessFailureCount > 0 ? `, ${preprocessFailureCount} skipped` : ''}`,
      })
      setBatchProgress(100)
      setBatchCredentials([])
      setCsvFile(null)
      setCsvError('')
      onIssuedSuccess?.()
      onOpenChange(false)
      setBatchProgress(0)
      if (fileInputRef.current) fileInputRef.current.value = ''
      setUploadedCids([])
      setIsBatchSubmitting(false)
    }
  }, [
    isConfirmed,
    onOpenChange,
    onIssuedSuccess,
    preprocessFailureCount,
    preprocessSuccessCount,
  ])

  // Handle transaction error (incl. user rejection)
  useEffect(() => {
    if (error) {
      const msg = error.message?.toLowerCase?.() || ''
      const isUserRejection =
        msg.includes('user rejected') ||
        msg.includes('user rejected the request')

      toast.error(
        isUserRejection ? 'Transaction Cancelled' : 'Transaction Failed',
        {
          description: isUserRejection
            ? 'You cancelled the transaction in your wallet.'
            : error.message,
          id: 'tx',
        }
      )

      if (isUserRejection && uploadedCids.length > 0) {
        toast.loading('Cleaning up uploaded files...', { id: 'cleanup' })
        cleanupUploadedFiles(uploadedCids).then(() => {
          toast.success('Files cleaned up successfully', { id: 'cleanup' })
        })
      }

      setIsBatchSubmitting(false)
      reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error])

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

  const handleBatchSubmit = async () => {
    if (!isBatchFormValid()) {
      toast.error('Please fix all errors before submitting')
      return
    }

    if (!isConnected || !isInstitution) {
      toast.error('Wallet not connected or not authorized as Institution')
      return
    }

    setIsBatchSubmitting(true)
    setBatchProgress(0)
    setPreprocessSuccessCount(0)
    setPreprocessFailureCount(0)

    const preparedRecipients: Address[] = []
    const preparedCids: string[] = []
    const uploadedCidsForCleanup: string[] = []

    try {
      // Resolve institution name from on-chain users[address].cid metadata (fallback to address)
      let issuerName = address ?? 'Unknown issuer'
      try {
        let institutionCid: string | undefined
        if (Array.isArray(userData)) {
          const tuple = userData as readonly [number, string]
          if (typeof tuple[1] === 'string') {
            institutionCid = tuple[1]
          }
        }
        if (institutionCid) {
          const res = await fetch(`${IPFS_GATEWAY}${institutionCid}`)
          if (res.ok) {
            const meta = await res.json()
            if (
              meta?.institutionName &&
              typeof meta.institutionName === 'string'
            ) {
              issuerName = meta.institutionName
            }
          }
        }
      } catch {
        // ignore, fallback to address
      }

      // Preprocess each credential: generate PDF, upload to IPFS, create metadata
      const total = batchCredentials.length
      // Single toast for all document uploads
      toast.loading('Uploading documents...', { id: 'upload-pdfs' })
      for (let i = 0; i < total; i++) {
        const row = batchCredentials[i]
        try {
          toast.loading(`Preparing ${row.studentName}...`, { id: `prep-${i}` })
          const pdfFile = await generateCredentialPdf({
            studentName: row.studentName.trim(),
            credentialName: row.credentialName.trim(),
            issuerName,
            issuerAddress: address as string,
            issuedAt: new Date(),
          })
          toast.success(`PDF ready: ${row.studentName}`, { id: `prep-${i}` })
          const documentCid = await uploadFileToIPFS(pdfFile)
          uploadedCidsForCleanup.push(documentCid)

          const metadata = {
            studentName: row.studentName.trim(),
            credentialName: row.credentialName.trim(),
            issuerAddress: address,
            issuerName,
            issuedAt: new Date().toISOString(),
            documentCid,
          }

          toast.loading('Uploading credential metadata...', {
            id: `upload-meta-${i}`,
          })
          const metadataCid = await uploadJSONToIPFS(metadata)
          uploadedCidsForCleanup.push(metadataCid)
          toast.success('Metadata uploaded!', { id: `upload-meta-${i}` })

          preparedRecipients.push(row.studentAddress as Address)
          preparedCids.push(metadataCid)
          setPreprocessSuccessCount((c) => c + 1)
        } catch (err) {
          setPreprocessFailureCount((c) => c + 1)
          toast.error(`Failed to prepare credential for ${row.studentName}`, {
            description:
              err instanceof Error ? err.message : 'An unknown error occurred.',
          })
        }

        // Progress for preprocessing phase (0 - 70)
        const prepProgress = Math.round(((i + 1) / total) * 70)
        setBatchProgress(prepProgress)
      }

      // Resolve the single upload toast based on whether any documents were uploaded
      if (uploadedCidsForCleanup.length > 0) {
        toast.success('Documents uploaded!', { id: 'upload-pdfs' })
      } else {
        toast.dismiss('upload-pdfs')
      }

      setUploadedCids(uploadedCidsForCleanup)

      if (preparedRecipients.length === 0) {
        toast.error('No credentials prepared for submission')
        setIsBatchSubmitting(false)
        return
      }

      // Single on-chain call for the prepared items
      toast.loading('Please confirm the transaction in your wallet...', {
        id: 'tx',
      })
      writeContract({
        address: CREDENTIAL_REGISTRY_ADDRESS,
        abi: CredentialRegistryABI,
        functionName: 'batchIssueCredentials',
        args: [preparedRecipients, preparedCids],
      })

      // Indicate chain phase in progress bar
      setBatchProgress((prev) => Math.max(prev, 90))
    } catch (outer) {
      toast.dismiss('tx')
      toast.dismiss('upload-pdfs')
      await cleanupUploadedFiles(uploadedCidsForCleanup)
      toast.error('Batch processing failed', {
        description:
          outer instanceof Error ? outer.message : 'Please try again later',
      })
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
