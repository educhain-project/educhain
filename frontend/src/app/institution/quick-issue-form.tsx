'use client'
import { useState, useEffect } from 'react'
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
import { PlusIcon } from 'lucide-react'
import { toast } from 'sonner'
import { useUserRole } from '@/hooks/use-user-role'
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

interface QuickIssueFormProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onIssuedSuccess?: () => void
}

export function QuickIssueForm({
  isOpen,
  onOpenChange,
  onIssuedSuccess,
}: QuickIssueFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [uploadedCids, setUploadedCids] = useState<string[]>([])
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

  // Wallet/role and contract hooks
  const { isConnected, address, isInstitution } = useUserRole()
  const { writeContract, data: hash, error, reset } = useWriteContract()
  const { isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash })
  const { data: userData } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'users',
    args: address ? [address] : undefined,
    query: {
      enabled: Boolean(isConnected && address),
    },
  })

  const cleanupUploadedFiles = async (cids: string[]) => {
    for (const cid of cids) {
      try {
        await unpinFileFromIPFS(cid)
      } catch {}
    }
    setUploadedCids([])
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

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))
    validateField(field, value)
  }

  const isFormValid = () => {
    const hasErrors = Object.values(errors).some((error) => error !== '')
    const hasEmptyFields = Object.values(formData).some(
      (value) => !value.trim()
    )
    return !hasErrors && !hasEmptyFields && isConnected && isInstitution
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!isFormValid()) {
      toast.error('Form is invalid or wallet not connected/authorized')
      return
    }

    setIsSubmitting(true)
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
        // ignore and fallback to address
      }

      // 1) Generate PDF
      toast.loading('Generating credential PDF...', { id: 'gen-pdf' })
      const pdfFile = await generateCredentialPdf({
        studentName: formData.studentName.trim(),
        credentialName: formData.credentialName.trim(),
        issuerName,
        issuerAddress: address as string,
        issuedAt: new Date(),
      })
      toast.success('PDF generated!', { id: 'gen-pdf' })

      // 2) Upload PDF to IPFS
      toast.loading('Uploading document...', { id: 'upload-pdf' })
      const documentCid = await uploadFileToIPFS(pdfFile)
      uploadedCidsForCleanup.push(documentCid)
      setUploadedCids((prev) => [...prev, documentCid])
      toast.success('Document uploaded!', { id: 'upload-pdf' })

      // 3) Create and upload metadata JSON
      const metadata = {
        studentName: formData.studentName.trim(),
        credentialName: formData.credentialName.trim(),
        issuerAddress: address,
        issuerName,
        issuedAt: new Date().toISOString(),
        documentCid,
      }

      toast.loading('Uploading credential metadata...', { id: 'upload-meta' })
      const metadataCid = await uploadJSONToIPFS(metadata)
      uploadedCidsForCleanup.push(metadataCid)
      setUploadedCids((prev) => [...prev, metadataCid])
      toast.success('Metadata uploaded!', { id: 'upload-meta' })

      // 4) Contract call
      toast.loading('Please confirm the transaction in your wallet...', {
        id: 'tx',
      })
      writeContract({
        address: CREDENTIAL_REGISTRY_ADDRESS,
        abi: CredentialRegistryABI,
        functionName: 'issueCredential',
        args: [formData.studentAddress as Address, metadataCid],
      })
    } catch (err) {
      toast.dismiss('gen-pdf')
      toast.dismiss('upload-pdf')
      toast.dismiss('upload-meta')
      toast.dismiss('tx')
      await cleanupUploadedFiles(uploadedCidsForCleanup)
      toast.error('Issuance failed during upload', {
        description:
          err instanceof Error ? err.message : 'An unknown error occurred.',
      })
      setIsSubmitting(false)
    }
  }

  // Handle transaction success
  // When confirmed, notify and reset/close
  useEffect(() => {
    if (isConfirmed) {
      toast.success('Credential issued successfully!', { id: 'tx' })
      setFormData({ studentName: '', studentAddress: '', credentialName: '' })
      setErrors({ studentName: '', studentAddress: '', credentialName: '' })
      setUploadedCids([])
      onIssuedSuccess?.()
      onOpenChange(false)
      setIsSubmitting(false)
    }
  }, [isConfirmed, onOpenChange, onIssuedSuccess])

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

      setIsSubmitting(false)
      reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error])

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
