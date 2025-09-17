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
import { EyeIcon, CalendarIcon } from 'lucide-react'
import type { Credential, StudentApplication } from '@/types'
import EmployerApplicationDetailsModal from './application-details-modal'
import { toast } from 'sonner'
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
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
}: Omit<PendingApplicationTableProps, 'filteredRequests' | 'credentialsById'>) {
  const { writeContract, data: hash, error, reset } = useWriteContract()
  const { isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash })
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedApp, setSelectedApp] = useState<StudentApplication | null>(
    null
  )
  // Track the currently pending tx (one at a time)
  const [pendingTx, setPendingTx] = useState<PendingTxState>(null)
  // Track loading state per application ID
  const [loadingAppIds, setLoadingAppIds] = useState<Set<string>>(new Set())

  // Use the employer applications hook instead of direct contract calls
  const {
    pendingApplications: pendingApps,
    completedApplications: verifiedApps,
    refutedApplications: refutedApps,
    credentialDataById,
    refetch,
  } = useEmployerApplications()

  // Debug logs for IDs and loading set
  useEffect(() => {
    try {
      console.debug('[pendingApps ids]', pendingApps.map((a) => a?.id))
    } catch {}
  }, [pendingApps])

  useEffect(() => {
    try {
      console.debug('[loadingAppIds]', Array.from(loadingAppIds))
    } catch {}
  }, [loadingAppIds])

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
    refetch().catch((e) => {
      console.error('Failed to refresh applications after transaction', e)
    })

    // Notify parent (e.g., to refetch)
    if (action === 'approve') {
      onApproveRequest(appId)
    } else {
      onRejectRequest(appId)
    }

    // Clear loading state for this app
    setLoadingAppIds((prev) => {
      const newSet = new Set(prev)
      newSet.delete(appId)
      return newSet
    })
    setPendingTx(null)
    reset()
  }, [
    isConfirmed,
    pendingTx,
    onApproveRequest,
    onRejectRequest,
    reset,
    refetch,
  ])

  // Handle transaction error (including user rejection)
  useEffect(() => {
    if (!error || !pendingTx) return

    const { appId, action } = pendingTx
    const toastId = `tx-${action}-${appId}`
    const msg = (error as Error).message || 'Unknown error'
    const isUserRejection = msg.toLowerCase().includes('user rejected')

    toast.error(
      isUserRejection ? 'Transaction Cancelled' : 'Transaction Failed',
      {
        id: toastId,
        description: isUserRejection
          ? 'You cancelled the transaction in your wallet.'
          : msg,
      }
    )

    // Clear loading state for this app
    setLoadingAppIds((prev) => {
      const newSet = new Set(prev)
      newSet.delete(appId)
      return newSet
    })
    setPendingTx(null)
    reset()
  }, [error, pendingTx, reset])

  const processedApps = useMemo(() => {
    return [...verifiedApps, ...refutedApps]
  }, [verifiedApps, refutedApps])

  const handleApproveClick = (app: StudentApplication) => {
    console.debug('[approveClick]', { appId: app?.id })
    if (!app?.id) {
      console.warn('[approveClick] Missing app.id for app:', app)
    }
    if (loadingAppIds.has(app.id)) return // prevent multiple clicks on same app
    const toastId = `tx-approve-${app.id}`
    toast.loading('Please confirm the approval in your wallet...', {
      id: toastId,
    })

    // Add this app to loading state
    setLoadingAppIds((prev) => new Set(prev).add(app.id))
    setPendingTx({ appId: app.id, action: 'approve' })

    try {
      writeContract({
        address: CREDENTIAL_REGISTRY_ADDRESS,
        abi: CredentialRegistryABI,
        functionName: 'verifyApplication',
        // Contract now verifies by appId (bytes32), not applicant address
        args: [app.id as `0x${string}`],
      })
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unknown error'
      toast.error('Approval failed', { id: toastId, description: message })
      setPendingTx(null)
      // Remove from loading state on error
      setLoadingAppIds((prev) => {
        const newSet = new Set(prev)
        newSet.delete(app.id)
        return newSet
      })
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
            <TableHead>Date Sent</TableHead>
            <TableHead>Credentials</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {displayRows.map((app, idx) => {
            const isRowLoading = loadingAppIds.has(app.id)
            try {
              console.debug('[renderRow]', { idx, appId: app?.id, isRowLoading })
            } catch {}
            return (
              <TableRow key={idx}>
                <TableCell className="font-medium">
                  <div>
                    <div>{app.studentName}</div>
                    <div className="text-sm text-muted-foreground">
                      {truncateAddress(app.studentAddress)}
                    </div>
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
                      disabled={isRowLoading}
                    >
                      <EyeIcon className="h-4 w-4" />
                    </Button>
                    {isPending && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleApproveClick(app)}
                          disabled={isRowLoading}
                          aria-busy={isRowLoading}
                          title="Verify credentials and approve application"
                        >
                          {isRowLoading ? (
                            <>
                              <span className="h-4 w-4 inline-block border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                              Verifying...
                            </>
                          ) : (
                            'Verify'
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

    // Get the raw credential data for this application from the hook
    const rawCredData = credentialDataById[selectedApp.id]
    if (rawCredData && rawCredData.creds) {
      return rawCredData.creds // Return the full credential objects from the hook
    }

    // Fallback to the processed creds from the application object
    return selectedApp.creds || []
  }, [selectedApp, credentialDataById])

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardDescription>
            View job applications, inspect attached credentials, and access the
            applicants resume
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
