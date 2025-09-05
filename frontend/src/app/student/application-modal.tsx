'use client'

import { useMemo, useRef, useState } from 'react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { mockEmployers } from '@/mock'
import type { Credential } from '@/types'
import { toast } from 'sonner'
import { UploadIcon } from 'lucide-react'

type Props = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  studentCredentials: Credential[]
}

export default function StudentApplicationModal({
  isOpen,
  onOpenChange,
  studentCredentials,
}: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [employerId, setEmployerId] = useState('')
  const [resumeFile, setResumeFile] = useState<File | null>(null)
  const [selectedCredentialIds, setSelectedCredentialIds] = useState<
    Set<string>
  >(new Set())
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [applicantName, setApplicantName] = useState('')

  const [errors, setErrors] = useState<{
    employerId?: string
    resumeFile?: string
    credentials?: string
  }>({})

  const employers = mockEmployers

  const selectedEmployer = useMemo(
    () => employers.find((e) => e.id === employerId),
    [employerId, employers]
  )

  const validateEmployer = (id: string) => {
    let error = ''
    if (!id) error = 'Employer is required'
    setErrors((prev) => ({ ...prev, employerId: error }))
    return !error
  }

  const validateResume = (file: File | null) => {
    let error = ''
    if (!file) {
      error = 'Resume (PDF) is required'
    } else if (
      file.type !== 'application/pdf' &&
      !file.name.toLowerCase().endsWith('.pdf')
    ) {
      error = 'Only PDF files are allowed'
    } else if (file.size > 10 * 1024 * 1024) {
      // 10MB size guard
      error = 'File size must be less than 10MB'
    }
    setErrors((prev) => ({ ...prev, resumeFile: error }))
    return !error
  }

  const validateCredentials = (ids: Set<string>) => {
    let error = ''
    if (ids.size === 0) error = 'Select at least one credential'
    setErrors((prev) => ({ ...prev, credentials: error }))
    return !error
  }

  const isFormValid = () => {
    const okEmployer = validateEmployer(employerId)
    const okResume = validateResume(resumeFile)
    const okCreds = validateCredentials(selectedCredentialIds)
    return okEmployer && okResume && okCreds
  }

  const handleToggleCredential = (id: string) => {
    setSelectedCredentialIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      // live-validate
      validateCredentials(next)
      return next
    })
  }

  // deprecated in favor of handleFileInputChange

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null
    setResumeFile(file)
    validateResume(file)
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
      setResumeFile(file)
      validateResume(file)
    }
  }

  const resetForm = () => {
    setEmployerId('')
    setResumeFile(null)
    setSelectedCredentialIds(new Set())
    setErrors({})
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isFormValid()) return

    setIsSubmitting(true)
    try {
      // simulate network
      await new Promise((r) => setTimeout(r, 1500))

      if (Math.random() > 0.15) {
        const employerName = selectedEmployer?.name ?? 'Employer'
        toast.success('Application submitted', {
          description: `Sent to ${employerName} with ${selectedCredentialIds.size} credential(s)`,
        })
        resetForm()
        onOpenChange(false)
      } else {
        toast.error('Failed to submit application. Please try again.')
      }
    } catch {
      toast.error('An error occurred while submitting application')
    } finally {
      setIsSubmitting(false)
    }
  }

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
    <Dialog
      open={isOpen}
      onOpenChange={(open) => !isSubmitting && onOpenChange(open)}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Submit Application to Employer</DialogTitle>
          <DialogDescription>
            Choose an employer, attach your resume (PDF), and select the
            credentials to include.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              placeholder="Your full name"
              value={applicantName}
              onChange={(e) => setApplicantName(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          {/* Employer */}
          <div className="space-y-2">
            <Label htmlFor="employer">Employer</Label>
            <Select
              value={employerId}
              onValueChange={(v) => {
                setEmployerId(v)
                validateEmployer(v)
              }}
            >
              <SelectTrigger id="employer" className="w-full">
                <SelectValue placeholder="Select employer" />
              </SelectTrigger>
              <SelectContent>
                {employers.map((emp) => (
                  <SelectItem key={emp.id} value={emp.id}>
                    {emp.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.employerId && (
              <p className="text-sm text-red-600">{errors.employerId}</p>
            )}
          </div>

          {/* Resume */}
          <div className="space-y-2">
            <Label htmlFor="resume">Resume/CV (PDF)</Label>
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                errors.resumeFile
                  ? 'border-red-300 bg-red-50'
                  : isDragOver
                    ? 'border-blue-400 bg-blue-50'
                    : resumeFile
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

              {resumeFile ? (
                <div className="space-y-2">
                  <UploadIcon className="mx-auto h-8 w-8 text-green-500" />
                  <p className="text-sm font-medium text-green-700">
                    {resumeFile.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {Math.ceil(resumeFile.size / 1024)} KB
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setResumeFile(null)
                      setErrors((prev) => ({ ...prev, resumeFile: '' }))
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

          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={
                isSubmitting ||
                !employerId ||
                !resumeFile ||
                selectedCredentialIds.size === 0
              }
            >
              {isSubmitting ? 'Submitting...' : 'Submit Application'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
