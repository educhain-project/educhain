import { useState } from 'react'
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

interface QuickIssueFormProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
}

export function QuickIssueForm({ isOpen, onOpenChange }: QuickIssueFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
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
    return !hasErrors && !hasEmptyFields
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