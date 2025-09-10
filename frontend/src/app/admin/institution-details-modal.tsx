import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CopyIcon, ExternalLinkIcon } from 'lucide-react'
import type { InstitutionRegistrationRequest, Institution, Employer } from '@/types'

interface InstitutionDetailsModalProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  selectedInstitution: InstitutionRegistrationRequest | Institution | Employer | null
  formatDate: (date: Date) => string
  onCopyToClipboard: (text: string) => void
}

export function InstitutionDetailsModal({
  isOpen,
  onOpenChange,
  selectedInstitution,
  formatDate,
  onCopyToClipboard,
}: InstitutionDetailsModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Organization Details</DialogTitle>
          <DialogDescription>
            Complete information about the organization
          </DialogDescription>
        </DialogHeader>

        {selectedInstitution && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  Organization Name
                </label>
                <p className="text-sm font-medium">
                  {'institutionName' in selectedInstitution
                    ? selectedInstitution.institutionName
                    : selectedInstitution.name}
                </p>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  Contact Email
                </label>
                <p className="text-sm">
                  {'contactEmail' in selectedInstitution
                    ? selectedInstitution.contactEmail
                    : selectedInstitution.email}
                </p>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  Website
                </label>
                <div className="pt-1">
                  <a
                    href={selectedInstitution.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:underline inline-flex items-center gap-1"
                  >
                    {selectedInstitution.website}
                    <ExternalLinkIcon className="h-3 w-3" />
                  </a>
                </div>
              </div>
              
              {'status' in selectedInstitution && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Status
                  </label>
                  <div>
                    <Badge
                      variant={
                        selectedInstitution.status === 'approved'
                          ? 'default'
                          : selectedInstitution.status === 'rejected'
                            ? 'destructive'
                            : 'secondary'
                      }
                    >
                      {selectedInstitution.status}
                    </Badge>
                  </div>
                </div>
              )}
              {'submittedDate' in selectedInstitution && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Submitted Date
                  </label>
                  <p className="text-sm">
                    {formatDate(selectedInstitution.submittedDate)}
                  </p>
                </div>
              )}
              {'approvedDate' in selectedInstitution &&
                selectedInstitution.approvedDate && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-muted-foreground">
                      Approved Date
                    </label>
                    <p className="text-sm">
                      {formatDate(selectedInstitution.approvedDate)}
                    </p>
                  </div>
                )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">
                Wallet Address
              </label>
              <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                <p className="text-sm font-mono flex-1 break-all">
                  {selectedInstitution.walletAddress}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    onCopyToClipboard(selectedInstitution.walletAddress)
                  }
                  className="shrink-0"
                >
                  <CopyIcon className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {selectedInstitution.description && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  Description
                </label>
                <p className="text-sm text-muted-foreground">
                  {selectedInstitution.description}
                </p>
              </div>
            )}

            {'documentUrl' in selectedInstitution &&
              selectedInstitution.documentUrl && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Accreditation Document
                  </label>
                  <div>
                    <a
                      href={selectedInstitution.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:underline inline-flex items-center gap-1"
                    >
                      View Document
                      <ExternalLinkIcon className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}

            {'ipfsHash' in selectedInstitution &&
              selectedInstitution.ipfsHash && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    IPFS Hash
                  </label>
                  <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                    <p className="text-sm font-mono flex-1 break-all">
                      {selectedInstitution.ipfsHash}
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        selectedInstitution.ipfsHash &&
                        onCopyToClipboard(selectedInstitution.ipfsHash)
                      }
                      className="shrink-0"
                    >
                      <CopyIcon className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
