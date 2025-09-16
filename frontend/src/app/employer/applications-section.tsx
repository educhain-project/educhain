'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge, badgeVariants } from '@/components/ui/badge'
import type { VariantProps } from 'class-variance-authority'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CheckIcon, XIcon, EyeIcon, ExternalLinkIcon, CalendarIcon } from 'lucide-react'
import type { Credential, StudentApplication } from '@/types'
import EmployerApplicationDetailsModal from './application-details-modal'
import { toast } from 'sonner'
import { useWriteContract,useWaitForTransactionReceipt } from 'wagmi'
import { CREDENTIAL_REGISTRY_ADDRESS } from '@/constants'
import { CredentialRegistryABI } from '@/constants/abi'
import { useEmployerApplications } from './use-employer-metadata'

type PendingAction = 'approve' | 'reject'
type PendingTxState = {
  appId: string
  action: PendingAction
} | null
interface PendingApplicationTableProps {
  filteredRequests: StudentApplication[]
  onViewDetails: (request: StudentApplication) => void
  onApproveRequest: (requestId: string) => void
  onRejectRequest: (requestId: string) => void
  credentialsById: Record<string, Credential>
}
type BadgeVariant = VariantProps<typeof badgeVariants>['variant']


export default function EmployerApplicationsSection({
  onViewDetails,
  onApproveRequest,
  onRejectRequest,
  credentialsById,
}: Omit<PendingApplicationTableProps, 'filteredRequests'>) {
  const { writeContract, data: hash, error, reset } = useWriteContract()
  const { isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash })
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedApp, setSelectedApp] = useState<StudentApplication | null>(null)
  // Track the currently pending tx (one at a time)
  const [pendingTx, setPendingTx] = useState<PendingTxState>(null)

  // Use the employer applications hook instead of direct contract calls
  const {
    pendingApplications: pendingApps,
    completedApplications: verifiedApps,
    refutedApplications: refutedApps,
    refetch,
  } = useEmployerApplications()

// Handle confirmation
  useEffect(() => {
    if (!isConfirmed || !pendingTx) return
    const { appId, action } = pendingTx
    const toastId = `tx-${action}-${appId}`

    toast.success(
      action === 'approve'
        ? 'Application approved successfully'
        : 'Application rejected successfully',
      { id: toastId }
    )

    // Refresh data from blockchain instead of optimistic updates
    refetch().catch(e => {
      console.error('Failed to refresh applications after transaction', e);
    });

    // Notify parent (e.g., to refetch)
    if (action === 'approve') {
      onApproveRequest(appId)
    } else {
      onRejectRequest(appId)
    }

    setPendingTx(null)
    reset()
  }, [isConfirmed, pendingTx, onApproveRequest, onRejectRequest, reset, refetch])

  // Handle transaction error (including user rejection)
  useEffect(() => {
    if (!error || !pendingTx) return

    const { appId, action } = pendingTx
    const toastId = `tx-${action}-${appId}`
    const msg = (error as Error).message || 'Unknown error'
    const isUserRejection = msg.toLowerCase().includes('user rejected')

    toast.error(isUserRejection ? 'Transaction Cancelled' : 'Transaction Failed', {
      id: toastId,
      description: isUserRejection
        ? 'You cancelled the transaction in your wallet.'
        : msg,
    })

    setPendingTx(null)
    reset()
  }, [error, pendingTx, reset])

  
  const processedApps = useMemo(() => {
    return [...verifiedApps, ...refutedApps]
  }, [verifiedApps, refutedApps])

  const handleApproveClick = (app: StudentApplication) => {
    if (pendingTx) return // prevent multiple simultaneous tx
    const toastId = `tx-approve-${app.id}`
    toast.loading('Please confirm the approval in your wallet...', { id: toastId })
    setPendingTx({ appId: app.id, action: 'approve' })
    try {
      writeContract({
        address: CREDENTIAL_REGISTRY_ADDRESS,
        abi: CredentialRegistryABI,
        functionName: 'verifyApplication',
        args: [app.studentAddress],
      })
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unknown error'
      toast.error('Approval failed', { id: toastId, description: message })
      setPendingTx(null)
    }
  }

  const handleRejectClick = (app: StudentApplication) => {
    if (pendingTx) return // prevent multiple simultaneous tx
    const toastId = `tx-reject-${app.id}`
    toast.loading('Please confirm the rejection in your wallet...', { id: toastId })
    setPendingTx({ appId: app.id, action: 'reject' })
    try {
      writeContract({
        address: CREDENTIAL_REGISTRY_ADDRESS,
        abi: CredentialRegistryABI,
        functionName: 'rejectApplication',
        args: [app.studentAddress],
      })
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unknown error'
      toast.error('Rejection failed', { id: toastId, description: message })
      setPendingTx(null)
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

  const statusBadgeVariant = (
    status: StudentApplication['status']
  ): BadgeVariant =>
    status === 'verified'
      ? 'success'
      : status === 'refuted'
        ? 'destructive'
        : 'outline'


  const renderTable = (rows: StudentApplication[], isPending: boolean) => {
    // Use the actual data from the blockchain, no optimistic filtering
    const displayRows = isPending ? pendingApps : rows
    
    if (displayRows.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          No applications found matching your criteria.
        </div>
      )
    }

    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Applicant</TableHead>
            <TableHead>Resume</TableHead>
            <TableHead>Date Sent</TableHead>
            <TableHead>Credentials</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {displayRows.map((app: StudentApplication) => {
            const isRowPending = pendingTx?.appId === app.id;
            return (
              <TableRow key={app.id}>
                <TableCell className="font-medium">
                  <div>
                    <div>{app.studentName}</div>
                    <div className="text-sm text-muted-foreground">
                      {truncateAddress(app.studentAddress)}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">{app.resumeFileName || 'Resume'}</div>
                    {app.cid && (
                      <div className="text-sm text-muted-foreground">
                        <a
                          href={app.resumeUrl || `${process.env.NEXT_PUBLIC_IPFS_GATEWAY}${app.cid}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline inline-flex items-center gap-1"
                        >
                          View Resume
                          <ExternalLinkIcon className="h-3 w-3" />
                        </a>
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center text-sm text-gray-600">
                    <CalendarIcon className="h-4 w-4 mr-2" />
                    {formatDate(app.dateSent)}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="text-sm text-gray-700">
                    {app.attachedCredentialIds.length} item(s)
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={statusBadgeVariant(app.status)}>
                    {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedApp(app)
                        setIsModalOpen(true)
                        onViewDetails(app)
                      }}
                      disabled={!!pendingTx}
                    >
                      <EyeIcon className="h-4 w-4" />
                    </Button>
                    {isPending && (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleApproveClick(app)}
                          className="text-green-600 hover:text-green-700 hover:bg-green-50 disabled:opacity-50"
                          disabled={!!pendingTx}
                          aria-busy={isRowPending}
                          title="Verify credentials and approve application"
                        >
                          {isRowPending && pendingTx?.action === 'approve' ? (
                            <span className="h-4 w-4 inline-block border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <CheckIcon className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRejectClick(app)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 disabled:opacity-50"
                          disabled={!!pendingTx}
                          aria-busy={isRowPending}
                          title="Reject application"
                        >
                          {isRowPending && pendingTx?.action === 'reject' ? (
                            <span className="h-4 w-4 inline-block border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <XIcon className="h-4 w-4" />
                          )}
                        </Button>
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    )
  }

  const attachedForSelected: Credential[] = useMemo(() => {
    if (!selectedApp) return []
    return selectedApp.attachedCredentialIds
      .map((id) => credentialsById[id])
      .filter(Boolean) as Credential[]
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedApp])

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardDescription>
            View job applications, inspect attached credentials, and access the applicants resume
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs defaultValue="pending" className="space-y-4">
            <TabsList>
              <TabsTrigger value="pending">
                Pending ({pendingApps.length})
              </TabsTrigger>
              <TabsTrigger value="processed">
                Verified / Refuted ({processedApps.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending">
              {renderTable(pendingApps, true)}
            </TabsContent>
            <TabsContent value="processed">
              {renderTable(processedApps, false)}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <EmployerApplicationDetailsModal
        isOpen={isModalOpen}
        onOpenChange={setIsModalOpen}
        application={selectedApp}
        attachedCredentials={attachedForSelected}
      />
    </div>
  )
}

function truncateAddress(addr: string) {
  if (!addr) return '-'
  return addr.length <= 10 ? addr : `${addr.slice(0, 6)}...${addr.slice(-4)}`
}