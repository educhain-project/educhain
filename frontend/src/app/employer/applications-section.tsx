'use client'

import { useMemo, useState } from 'react'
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
import { CalendarIcon, FileTextIcon, Loader2 } from 'lucide-react'
import type { Credential, StudentApplication } from '@/types'
import EmployerApplicationDetailsModal from './application-details-modal'
import { toast } from 'sonner'
import { useWriteContract } from 'wagmi'
import { CREDENTIAL_REGISTRY_ADDRESS } from '@/constants'
import { CredentialRegistryABI } from '@/constants/abi'
import { useEmployerApplications } from './use-employer-metadata'

type BadgeVariant = VariantProps<typeof badgeVariants>['variant']

type Props = {
  applications: StudentApplication[]
  credentialsById: Record<string, Credential | undefined>
  onUpdateApplications?: (
    updater: (prev: StudentApplication[]) => StudentApplication[]
  ) => void
}
export default function EmployerApplicationsSection({
  credentialsById,
}: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedApp, setSelectedApp] = useState<StudentApplication | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({})

  // Use the employer applications hook instead of direct contract calls
  const {
    pendingApplications: pendingApps,
    completedApplications: verifiedApps,
    refutedApplications: refutedApps,
    refetch
  } = useEmployerApplications()

  // Smart contract hooks
  const { writeContract } = useWriteContract()
  
  const processedApps = useMemo(() => {
    return [...verifiedApps, ...refutedApps]
  }, [verifiedApps, refutedApps])

  // Verify credentials before approving application
  const verifyCredentialsAndApprove = async (app: StudentApplication) => {
    try {
      setLoadingStates(prev => ({ ...prev, [app.id]: true }))

      // Call verifyApplication which will verify credentials and approve/reject automatically
      await writeContract({
        address: CREDENTIAL_REGISTRY_ADDRESS,
        abi: CredentialRegistryABI,
        functionName: 'verifyApplication',
        args: [app.id as `0x${string}`],
      })
      
      toast.success('Application processed successfully')

      // Refresh data
      await refetch()
      setSelectedIds(prev => {
        const next = new Set(prev)
        next.delete(app.id)
        return next
      })

    } catch (error) {
      console.error('Error processing application:', error)
      toast.error('Failed to process application')
    } finally {
      setLoadingStates(prev => ({ ...prev, [app.id]: false }))
    }
  }

  // Batch verify selected applications
  const verifySelected = async () => {
    const selectedApps = pendingApps.filter(app => selectedIds.has(app.id))
    if (selectedApps.length === 0) {
      toast.message('Select at least one pending application')
      return
    }

    setLoadingStates(prev => {
      const newState = { ...prev }
      selectedApps.forEach(app => {
        newState[app.id] = true
      })
      return newState
    })

    let processedCount = 0

    try {
      for (const app of selectedApps) {
        try {
          // Call verifyApplication for each selected app
          await writeContract({
            address: CREDENTIAL_REGISTRY_ADDRESS,
            abi: CredentialRegistryABI,
            functionName: 'verifyApplication',
            args: [app.id as `0x${string}`],
          })
          processedCount++
        } catch (error) {
          console.error(`Error processing application ${app.id}:`, error)
        }
      }

      toast.success(`Processed ${processedCount} applications`)

      // Refresh data and clear selections
      await refetch()
      setSelectedIds(new Set())

    } catch (error) {
      console.error('Error in batch verification:', error)
      toast.error('Batch verification failed')
    } finally {
      setLoadingStates({})
    }
  }

  // Manually reject application
  const rejectApplication = async (appId: string) => {
    try {
      setLoadingStates(prev => ({ ...prev, [appId]: true }))
      
      await writeContract({
        address: CREDENTIAL_REGISTRY_ADDRESS,
        abi: CredentialRegistryABI,
        functionName: 'rejectApplication',
        args: [appId as `0x${string}`],
      })

      toast.success('Application rejected')
      await refetch()
      setSelectedIds(prev => {
        const next = new Set(prev)
        next.delete(appId)
        return next
      })

    } catch (error) {
      console.error('Error rejecting application:', error)
      toast.error('Failed to reject application')
    } finally {
      setLoadingStates(prev => ({ ...prev, [appId]: false }))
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
      ? 'secondary'
      : status === 'refuted'
        ? 'destructive'
        : 'outline'

  const openDetails = (app: StudentApplication) => {
    setSelectedApp(app)
    setIsModalOpen(true)
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const isAllPendingSelected = useMemo(
    () =>
      pendingApps.length > 0 && pendingApps.every((a) => selectedIds.has(a.id)),
    [pendingApps, selectedIds]
  )

  const selectedPendingCount = useMemo(
    () => pendingApps.filter((a) => selectedIds.has(a.id)).length,
    [pendingApps, selectedIds]
  )

  const toggleSelectAllPending = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (isAllPendingSelected) {
        pendingApps.forEach((a) => next.delete(a.id))
      } else {
        pendingApps.forEach((a) => next.add(a.id))
      }
      return next
    })
  }

  const getApplicantName = (app: StudentApplication) => {
    const firstCredId = app.attachedCredentialIds[0]
    const cred = firstCredId ? credentialsById[firstCredId] : undefined
    return cred?.studentName || app.resumeFileName || '—'
  }

  const renderTable = (rows: StudentApplication[], isPending: boolean) => {
    if (rows.length === 0) {
      return (
        <div className="text-center py-12">
          <FileTextIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            No applications found
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Nothing to display for this tab
          </p>
        </div>
      )
    }

    return (
      <Table>
        <TableHeader>
          <TableRow>
            {isPending && (
              <TableHead className="w-10">
                <input
                  type="checkbox"
                  aria-label="Select all pending applications"
                  checked={isAllPendingSelected}
                  onChange={toggleSelectAllPending}
                />
              </TableHead>
            )}
            <TableHead>Applicant</TableHead>
            <TableHead>Date Sent</TableHead>
            <TableHead>Attached Credentials</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((app) => (
            <TableRow key={app.id}>
              {isPending && (
                <TableCell>
                  <input
                    type="checkbox"
                    aria-label={`Select ${getApplicantName(app)}`}
                    checked={selectedIds.has(app.id)}
                    onChange={() => toggleSelect(app.id)}
                  />
                </TableCell>
              )}
              <TableCell>
                <div className="flex flex-col">
                  <span className="font-medium">{getApplicantName(app)}</span>
                  <span className="text-xs text-muted-foreground">
                    {truncateAddress(app.studentAddress)}
                  </span>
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
                  {isPending && (
                    <>
                      <Button
                        size="sm"
                        onClick={() => verifyCredentialsAndApprove(app)}
                        disabled={loadingStates[app.id]}
                        title="Verify credentials and approve application"
                      >
                        {loadingStates[app.id] ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          'Approve'
                        )}
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => rejectApplication(app.id)}
                        disabled={loadingStates[app.id]}
                        title="Reject application"
                      >
                        {loadingStates[app.id] ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          'Reject'
                        )}
                      </Button>
                    </>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openDetails(app)}
                    title="View details"
                  >
                    View Details
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )
  }

  const attachedForSelected: Credential[] = useMemo(() => {
    if (!selectedApp) return []
    return selectedApp.attachedCredentialIds
      .map((id) => credentialsById[id])
      .filter(Boolean) as Credential[]
  }, [selectedApp, credentialsById])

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
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm text-muted-foreground">
                  {selectedPendingCount > 0
                    ? `${selectedPendingCount} selected`
                    : ' '}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={verifySelected}
                    disabled={selectedPendingCount === 0 || Object.values(loadingStates).some(Boolean)}
                    title="Verify selected applications"
                  >
                    {Object.values(loadingStates).some(Boolean) ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : null}
                    Verify Selected
                  </Button>
                </div>
              </div>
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