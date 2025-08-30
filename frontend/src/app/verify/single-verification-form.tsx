import { useState } from 'react'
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
import { SearchIcon } from 'lucide-react'
import { toast } from 'sonner'

export function SingleVerificationForm() {
  const [verificationLink, setVerificationLink] = useState('')
  const [linkError, setLinkError] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)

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

  return (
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
  )
}
