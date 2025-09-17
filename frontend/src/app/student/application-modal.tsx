'use client'

import { useState, useRef, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { UploadIcon } from 'lucide-react'
import { uploadFileToIPFS, unpinFileFromIPFS } from '@/app/api/ipfs' // Assuming this is available for resume upload
import type { Credential } from '@/types'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useEmployers } from '@/hooks/use-employers'
import { useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { CREDENTIAL_REGISTRY_ADDRESS } from '@/constants'
import { CredentialRegistryABI } from '@/constants/abi'
import { Address } from 'viem'

type Props = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  studentCredentials: Credential[]
  onSubmittedSuccess?: () => void
}

export default function StudentApplicationModal({
  isOpen,
  onOpenChange,
  studentCredentials,
  onSubmittedSuccess,
}: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [uploadedCids, setUploadedCids] = useState<string[]>([])
  const [formData, setFormData] = useState({
    applicantName: '',
    employerAddress: '',
    resumeFile: null as File | null,
  })
  const {
    writeContract,
    data: hash,
    error: writeError,
    reset: resetWrite,
  } = useWriteContract()
  const { isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash })
  const [selectedCredentialIds, setSelectedCredentialIds] = useState<
    Set<string>
  >(new Set())
  const [errors, setErrors] = useState({
    applicantName: '',
    employerAddress: '',
    resumeFile: '',
    credentials: '',
  })
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      resetForm()
    }
  }, [isOpen])

  // Validate individual fields (similar to quick-issue-form.tsx)
  const validateField = (
    field: string,
    value: string | File | null | Set<string>
  ) => {
    let error = ''

    switch (field) {
      case 'applicantName':
        if (!value || (typeof value === 'string' && !value.trim())) {
          error = 'Applicant name is required'
        } else if (typeof value === 'string' && value.trim().length < 2) {
          error = 'Applicant name must be at least 2 characters'
        }
        break
      case 'employerAddress':
        if (!value || (typeof value === 'string' && !value.trim())) {
          error = 'Employer address is required'
        } else if (typeof value === 'string' && !value.startsWith('0x')) {
          error = 'Address must start with 0x'
        } else if (typeof value === 'string' && value.length !== 42) {
          error = 'Address must be exactly 42 characters'
        } else if (
          typeof value === 'string' &&
          !/^0x[a-fA-F0-9]{40}$/.test(value)
        ) {
          error = 'Address must contain only valid hexadecimal characters'
        }
        break
      case 'resumeFile':
        if (!value || !(value instanceof File)) {
          error = 'Resume (PDF) is required'
        } else if (
          value.type !== 'application/pdf' &&
          !value.name.toLowerCase().endsWith('.pdf')
        ) {
          error = 'Only PDF files are allowed'
        } else if (value.size > 10 * 1024 * 1024) {
          error = 'File size must be less than 10MB'
        }
        break
      case 'credentials':
        if (value instanceof Set && value.size === 0) {
          error = 'Select at least one credential'
        }
        break
    }

    setErrors((prev) => ({
      ...prev,
      [field]: error,
    }))

    return error === ''
  }

  // Handle input changes and validate (similar to quick-issue-form.tsx)
  const handleInputChange = (field: string, value: string | File | null) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))
    validateField(field, value)
  }

  // Handle credential selection
  const handleToggleCredential = (id: string) => {
    setSelectedCredentialIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      validateField('credentials', next)
      return next
    })
  }

  // Employers list for selector
  const {
    employers,
    isLoading: isLoadingEmployers,
    error: employersError,
  } = useEmployers()
  const selectedEmployer = employers?.find(
    (e) =>
      (formData.employerAddress || '').toLowerCase() ===
      e.walletAddress.toLowerCase()
  )

  const cleanupUploadedFiles = async (cids: string[]) => {
    for (const cid of cids) {
      try {
        await unpinFileFromIPFS(cid)
      } catch {}
    }
    setUploadedCids([])
  }

  // Check overall form validity (similar to quick-issue-form.tsx)
  const isFormValid = () => {
    const hasErrors = Object.values(errors).some((error) => error !== '')
    const hasEmptyFields =
      !formData.applicantName.trim() ||
      !formData.employerAddress.trim() ||
      !formData.resumeFile ||
      selectedCredentialIds.size === 0
    return !hasErrors && !hasEmptyFields
  }

  // Handle file input change
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null
    handleInputChange('resumeFile', file)
  }

  // Drag/drop handlers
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
      handleInputChange('resumeFile', file)
    }
  }

  // Reset form (similar to quick-issue-form.tsx)
  const resetForm = () => {
    setFormData({ applicantName: '', employerAddress: '', resumeFile: null })
    setSelectedCredentialIds(new Set())
    setErrors({
      applicantName: '',
      employerAddress: '',
      resumeFile: '',
      credentials: '',
    })
    setUploadedCids([])
  }

  // Handle form submission (async, with toast, similar to quick-issue-form.tsx)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!isFormValid()) {
      toast.error('Form is invalid')
      return
    }

    setIsSubmitting(true)
    const uploadedCidsForCleanup: string[] = []

    try {
      // Placeholder: Upload resume to IPFS (adjust as needed)
      toast.loading('Uploading resume...', { id: 'upload-resume' })
      const resumeCid = await uploadFileToIPFS(formData.resumeFile!)
      uploadedCidsForCleanup.push(resumeCid)
      setUploadedCids((prev) => [...prev, resumeCid])

      toast.success('Resume uploaded!', { id: 'upload-resume' })

      // Placeholder: Submit application (e.g., to a contract or API)
      toast.loading('Submitting application...', { id: 'submit-app' })

      toast.loading('Please confirm the transaction in your wallet...', {
        id: 'tx',
      })

      writeContract({
        address: CREDENTIAL_REGISTRY_ADDRESS,
        abi: CredentialRegistryABI,
        functionName: 'submitApplication',
        args: [
          formData.employerAddress as Address,
          formData.applicantName,
          Array.from(selectedCredentialIds) as unknown as `0x${string}`[], // bytes32[] (credential hashes)
          resumeCid,
        ],
      })

      // Transaction initiated - wait for confirmation before closing modal
    } catch (err) {
      toast.dismiss('upload-resume')
      toast.dismiss('submit-app')
      await cleanupUploadedFiles(uploadedCidsForCleanup)
      toast.error('Submission failed', {
        description:
          err instanceof Error ? err.message : 'An unknown error occurred.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // When confirmed, notify and reset/close
  useEffect(() => {
    if (isConfirmed) {
      toast.dismiss('submit-app')
      toast.success('Application submitted successfully!', { id: 'tx' })
      resetForm()
      setSelectedCredentialIds(new Set())
      onSubmittedSuccess?.()
      onOpenChange(false)
      setIsSubmitting(false)
    }
  }, [isConfirmed, onOpenChange, onSubmittedSuccess])

  // Handle transaction error (incl. user rejection)
  useEffect(() => {
    if (writeError) {
      const msg = writeError.message?.toLowerCase?.() || ''
      const isUserRejection =
        msg.includes('user rejected') ||
        msg.includes('user rejected the request')
      toast.error(
        isUserRejection ? 'Transaction Cancelled' : 'Transaction Failed',
        {
          description: isUserRejection
            ? 'You cancelled the transaction in your wallet.'
            : writeError.message,
          id: 'tx',
        }
      )

      if (isUserRejection && uploadedCids.length > 0) {
        toast.loading('Cleaning up uploaded files...', { id: 'cleanup' })
        cleanupUploadedFiles(uploadedCids).then(() => {
          toast.success('Files cleaned up successfully', { id: 'cleanup' })
        })
      }

      setIsSubmitting(false)
      resetWrite()
    }
  }, [writeError, resetWrite, uploadedCids])

  // Helpers
  const shortenAddress = (addr?: string) => {
    if (!addr) return ''
    if (addr.length <= 10) return addr
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }

  // Format date helper
  const formatDate = (date: Date) => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(date)
    } catch {
      return String(date)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Submit Application to Employer</DialogTitle>
          <DialogDescription>
            Choose an employer, attach your resume (PDF), and select the
            credentials to include.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Applicant Name */}
          <div className="space-y-2">
            <Label htmlFor="applicantName">Applicant Name</Label>
            <Input
              id="applicantName"
              placeholder="Your full name"
              value={formData.applicantName}
              onChange={(e) =>
                handleInputChange('applicantName', e.target.value)
              }
              disabled={isSubmitting}
              className={
                errors.applicantName
                  ? 'border-red-500 focus-visible:ring-red-500'
                  : ''
              }
            />
            {errors.applicantName && (
              <p className="text-sm text-red-600">{errors.applicantName}</p>
            )}
          </div>

          {/* Employer */}
          <div className="space-y-2">
            <Label htmlFor="employerAddress">Employer</Label>

            {isLoadingEmployers ? (
              <p className="text-sm text-muted-foreground">
                Loading employers...
              </p>
            ) : employersError ? (
              <p className="text-sm text-red-600">{employersError}</p>
            ) : employers && employers.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No employers available.
              </p>
            ) : (
              <Select
                value={formData.employerAddress || undefined}
                onValueChange={(value) =>
                  handleInputChange('employerAddress', value)
                }
                disabled={
                  isSubmitting ||
                  isLoadingEmployers ||
                  !employers ||
                  employers.length === 0
                }
              >
                <SelectTrigger
                  className={`w-full ${
                    errors.employerAddress
                      ? 'border-red-500 focus-visible:ring-red-500'
                      : ''
                  }`}
                >
                  <SelectValue placeholder="Select employer" />
                </SelectTrigger>
                <SelectContent>
                  {employers?.map((emp) => (
                    <SelectItem
                      key={emp.walletAddress}
                      value={emp.walletAddress}
                    >
                      {emp.name} — {shortenAddress(emp.walletAddress)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {formData.employerAddress && selectedEmployer && (
              <p className="text-sm text-muted-foreground">
                {selectedEmployer.name} •{' '}
                {shortenAddress(selectedEmployer.walletAddress)}
              </p>
            )}
            {errors.employerAddress && (
              <p className="text-sm text-red-600">{errors.employerAddress}</p>
            )}
          </div>

          {/* Resume Upload */}
          <div className="space-y-2">
            <Label htmlFor="resume">Resume/CV (PDF)</Label>
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                errors.resumeFile
                  ? 'border-red-300 bg-red-50'
                  : isDragOver
                    ? 'border-blue-400 bg-blue-50'
                    : formData.resumeFile
                      ? 'border-green-300 bg-green-50'
                      : 'border-gray-300'
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                id="resume"
                type="file"
                accept="application/pdf"
                onChange={handleFileInputChange}
                disabled={isSubmitting}
                className="hidden"
              />
              {formData.resumeFile ? (
                <div className="space-y-2">
                  <UploadIcon className="mx-auto h-8 w-8 text-green-500" />
                  <p className="text-sm font-medium text-green-700">
                    {formData.resumeFile.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {Math.ceil(formData.resumeFile.size / 1024)} KB
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      handleInputChange('resumeFile', null)
                      if (fileInputRef.current) fileInputRef.current.value = ''
                    }}
                    disabled={isSubmitting}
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
                      disabled={isSubmitting}
                    >
                      Click to upload
                    </button>{' '}
                    or drag and drop PDF file
                  </p>
                  <p className="text-xs text-gray-500">PDF up to 10MB</p>
                </div>
              )}
            </div>
            {errors.resumeFile && (
              <p className="text-sm text-red-600">{errors.resumeFile}</p>
            )}
          </div>

          {/* Credentials */}
          <div className="space-y-2">
            <Label>Attach Credentials</Label>
            {studentCredentials.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No credentials available to attach.
              </p>
            ) : (
              <div className="max-h-56 overflow-y-auto rounded-md border divide-y">
                {studentCredentials.map((cred) => {
                  const checked = selectedCredentialIds.has(cred.id)
                  return (
                    <label
                      key={cred.id}
                      className="flex items-start gap-3 p-3 cursor-pointer hover:bg-accent/40"
                    >
                      <input
                        type="checkbox"
                        className="mt-1 h-4 w-4"
                        checked={checked}
                        onChange={() => handleToggleCredential(cred.id)}
                        disabled={isSubmitting}
                      />
                      <div className="space-y-0.5">
                        <p className="text-sm font-medium">
                          {cred.credentialName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {cred.institutionName} • Issued{' '}
                          {formatDate(cred.issueDate)}
                        </p>
                      </div>
                    </label>
                  )
                })}
              </div>
            )}
            {errors.credentials && (
              <p className="text-sm text-red-600">{errors.credentials}</p>
            )}
          </div>

          {/* Buttons */}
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
              {isSubmitting ? 'Submitting...' : 'Submit Application'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
