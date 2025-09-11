'use client'

import { useMemo } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge, badgeVariants } from '@/components/ui/badge'
import type { Credential, StudentApplication } from '@/types'
import { CalendarIcon, DownloadIcon, EyeIcon, FileTextIcon } from 'lucide-react'
import type { VariantProps } from 'class-variance-authority'

type BadgeVariant = VariantProps<typeof badgeVariants>['variant']

type Props = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  application: StudentApplication | null
  attachedCredentials: Credential[]
}

export default function EmployerApplicationDetailsModal({
  isOpen,
  onOpenChange,
  application,
  attachedCredentials,
}: Props) {
  const formatDate = (date?: Date) => {
    if (!date) return '-'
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

  const pdfUrl = useMemo(() => {
    if (!application) return ''
    return (
      application.resumeUrl ??
      `data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PAovVHlwZSAvQ2F0YWxvZwovUGFnZXMgMiAwIFIKPj4KZW5kb2JqCjIgMCBvYmoKPDwKL1R5cGUgL1BhZ2VzCi9LaWRzIFszIDAgUl0KL0NvdW50IDEKPD4KZW5kb2JqCjMgMCBvYmoKPDwKL1R5cGUgL1BhZ2UKL1BhcmVudCAyIDAgUgovUmVzb3VyY2VzIDw8Ci9Gb250IDw8Ci9GMSA0IDAgUgo+Pgo+PgovTWVkaWFCb3ggWzAgMCA2MTIgNzkyXQovQ29udGVudHMgNSAwIFIKPj4KZW5kb2JqCjQgMCBvYmoKPDwKL1R5cGUgL0ZvbnQKL1N1YnR5cGUgL1R5cGUxCi9CYXNlRm9udCAvSGVsdmV0aWNhCj4+CmVuZG9iago1IDAgb2JqCjw8Ci9MZW5ndGggNDQKPj4Kc3RyZWFtCkJUCi9GMSAyNCBUZgo1MCA3MDAgVGQKKENyZWRlbnRpYWwgUERGKSBUagpFVApzdHJlYW0KZW5kb2JqCnhyZWYKMCA2CjAwMDAwMDAwMDAgNjU1MzUgZgowMDAwMDAwMDE1IDAwMDAwIG4KMDAwMDAwMDA2NiAwMDAwMCBuCjAwMDAwMDAxMjUgMDAwMDAgbgowMDAwMDAwMjc5IDAwMDAwIG4KMDAwMDAwMDM3NiAwMDAwMCBuCnRyYWlsZXIKPDwKL1NpemUgNgovUm9vdCAxIDAgUgo+PgpzdGFydHhyZWYKNDcwCiUlRU9G`
    )
  }, [application])

  const statusBadgeVariant: BadgeVariant =
    application?.status === 'verified'
      ? 'secondary'
      : application?.status === 'refuted'
        ? 'destructive'
        : 'outline'

  const truncateAddress = (addr?: string) => {
    if (!addr) return '-'
    if (addr.length <= 10) return addr
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }

  const applicantName = useMemo(() => {
    if (attachedCredentials && attachedCredentials.length > 0) {
      return attachedCredentials[0]?.studentName
    }
    return undefined
  }, [attachedCredentials])

  const handleViewResume = () => {
    if (!application) return
    const newWindow = window.open('', '_blank')
    if (newWindow) {
      newWindow.document.write(`
        <html>
          <head>
            <title>Resume - ${application.resumeFileName}</title>
            <style>
              body { margin: 0; padding: 0; }
              iframe { width: 100vw; height: 100vh; border: none; }
            </style>
          </head>
          <body>
            <iframe src="${pdfUrl}" type="application/pdf"></iframe>
          </body>
        </html>
      `)
      newWindow.document.close()
    }
  }

  const handleDownloadResume = () => {
    if (!application) return
    const a = document.createElement('a')
    a.href = pdfUrl
    a.download = application.resumeFileName || 'resume.pdf'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  const handleViewCredential = (cred: Credential) => {
    const hasDoc = !!cred.documentUrl
    if (hasDoc) {
      const w = window.open('', '_blank')
      if (w) {
        w.document.write(`
          <html>
            <head>
              <title>${cred.credentialName} - Document</title>
              <style>
                body { margin: 0; padding: 0; }
                iframe { width: 100vw; height: 100vh; border: none; }
              </style>
            </head>
            <body>
              <iframe src="${cred.documentUrl}" />
            </body>
          </html>
        `)
        w.document.close()
      }
      return
    }

    // Fallback to JSON view
    const json = JSON.stringify(
      {
        id: cred.id,
        credentialName: cred.credentialName,
        institutionName: cred.institutionName,
        issueDate: cred.issueDate,
        status: cred.status,
        details: cred.credentialDetails,
      },
      null,
      2
    )
    const w = window.open('', '_blank')
    if (w) {
      w.document.write(`
        <html>
          <head>
            <title>${cred.credentialName} - Details</title>
            <style>
              body { margin: 0; padding: 1rem; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; background: #0b1020; color: #e6edf3; }
              pre { white-space: pre-wrap; word-wrap: break-word; }
            </style>
          </head>
          <body>
            <h3>${cred.credentialName}</h3>
            <pre>${json}</pre>
          </body>
        </html>
      `)
      w.document.close()
    }
  }

  const handleDownloadCredential = (cred: Credential) => {
    if (cred.documentUrl) {
      const a = document.createElement('a')
      a.href = cred.documentUrl
      a.download = `${cred.credentialName.replace(/\s+/g, '_')}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      return
    }

    const data = {
      id: cred.id,
      credentialName: cred.credentialName,
      institutionName: cred.institutionName,
      issueDate: cred.issueDate,
      status: cred.status,
      details: cred.credentialDetails,
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${cred.credentialName.replace(/\s+/g, '_')}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Application Details</DialogTitle>
          <DialogDescription>
            View application information, resume, and attached credentials.
          </DialogDescription>
        </DialogHeader>

        {!application ? (
          <div className="text-sm text-muted-foreground">
            No application selected.
          </div>
        ) : (
          <div className="space-y-6">
            {/* Application Info */}
            <section className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Applicant</p>
                <div className="flex flex-col">
                  <span className="font-medium">{applicantName ?? '—'}</span>
                  <span className="text-xs text-muted-foreground">
                    {truncateAddress(application.studentAddress)}
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Date Sent</p>
                <p className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                  <span>{formatDate(application.dateSent)}</span>
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Status</p>
                <Badge variant={statusBadgeVariant}>
                  {application.status.charAt(0).toUpperCase() +
                    application.status.slice(1)}
                </Badge>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Resume</p>
                <p className="font-medium break-all">
                  {application.resumeFileName}
                </p>
                <div className="flex gap-1 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleViewResume}
                    title="View resume"
                  >
                    <EyeIcon className="h-4 w-4 mr-2" />
                    View
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadResume}
                    title="Download resume"
                  >
                    <DownloadIcon className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
            </section>

            {/* Attached Credentials */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <FileTextIcon className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold">
                  Attached Credentials ({attachedCredentials.length})
                </h3>
              </div>

              {attachedCredentials.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No credentials attached.
                </p>
              ) : (
                <div className="max-h-64 overflow-y-auto rounded-md border divide-y">
                  {attachedCredentials.map((cred) => (
                    <div
                      key={cred.id}
                      className="p-3 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-medium">
                          {cred.credentialName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {cred.institutionName} • Issued{' '}
                          {formatDate(cred.issueDate)}
                        </p>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewCredential(cred)}
                          title="View credential"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDownloadCredential(cred)}
                          title="Download credential"
                        >
                          <DownloadIcon className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
