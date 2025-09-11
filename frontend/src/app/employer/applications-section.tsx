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
import { CalendarIcon, FileTextIcon } from 'lucide-react'
import type { Credential, StudentApplication } from '@/types'
import EmployerApplicationDetailsModal from './application-details-modal'
import { toast } from 'sonner'

type BadgeVariant = VariantProps<typeof badgeVariants>['variant']

type Props = {
  applications: StudentApplication[]
  credentialsById: Record<string, Credential | undefined>
  onUpdateApplications?: (
    updater: (prev: StudentApplication[]) => StudentApplication[]
  ) => void
}

export default function EmployerApplicationsSection({
  applications,
  credentialsById,
  onUpdateApplications,
}: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedApp, setSelectedApp] = useState<StudentApplication | null>(
    null
  )

  // Local mutable copy so we can update statuses in-memory
  const [appList, setAppList] = useState<StudentApplication[]>(applications)
  useEffect(() => {
    setAppList(applications)
  }, [applications])

  // Selection state for batch actions
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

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

  const pendingApps = useMemo(
    () => appList.filter((a) => a.status === 'pending'),
    [appList]
  )
  const processedApps = useMemo(
    () =>
      appList.filter((a) => a.status === 'verified' || a.status === 'refuted'),
    [appList]
  )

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

  const verifyApplication = (id: string) => {
    const app = appList.find((a) => a.id === id)
    if (!app) return

    // Mock simulation: deterministically decide verified/refuted based on id hash
    const score = Array.from(app.id).reduce(
      (sum, ch) => sum + ch.charCodeAt(0),
      0
    )
    const newStatus: StudentApplication['status'] =
      score % 3 === 0 ? 'refuted' : 'verified'

    if (onUpdateApplications) {
      onUpdateApplications((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: newStatus } : a))
      )
    } else {
      setAppList((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: newStatus } : a))
      )
    }
    setSelectedIds((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })

    if (newStatus === 'verified') {
      toast.success('Application verified')
    } else {
      toast.error('Application refuted')
    }
  }

  const verifySelected = () => {
    const selectedPending = pendingApps.filter((a) => selectedIds.has(a.id))
    const ids = selectedPending.map((a) => a.id)
    if (ids.length === 0) {
      toast.message('Select at least one pending application')
      return
    }

    let verifiedCount = 0
    let refutedCount = 0
    const statusById = new Map<string, StudentApplication['status']>()
    for (const app of selectedPending) {
      // Mock simulation: deterministically decide verified/refuted based on id hash
      const score = Array.from(app.id).reduce(
        (sum, ch) => sum + ch.charCodeAt(0),
        0
      )
      const newStatus: StudentApplication['status'] =
        score % 3 === 0 ? 'refuted' : 'verified'
      statusById.set(app.id, newStatus)
      if (newStatus === 'verified') verifiedCount++
      else if (newStatus === 'refuted') refutedCount++
    }

    if (onUpdateApplications) {
      onUpdateApplications((prev) =>
        prev.map((a) =>
          statusById.has(a.id) ? { ...a, status: statusById.get(a.id)! } : a
        )
      )
    } else {
      setAppList((prev) =>
        prev.map((a) =>
          statusById.has(a.id) ? { ...a, status: statusById.get(a.id)! } : a
        )
      )
    }
    setSelectedIds((prev) => {
      const next = new Set(prev)
      ids.forEach((id) => next.delete(id))
      return next
    })

    toast.success(
      `Verification complete — Verified ${verifiedCount}, Refuted ${refutedCount}`
    )
  }

  const getApplicantName = (app: StudentApplication) => {
    const firstCredId = app.attachedCredentialIds[0]
    const cred = firstCredId ? credentialsById[firstCredId] : undefined
    return cred?.studentName || '—'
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
                    <Button
                      size="sm"
                      onClick={() => verifyApplication(app.id)}
                      title="Verify application"
                    >
                      Verify
                    </Button>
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
            View job applications, inspect attached credentials, and access the
            applicant’s resume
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
                    disabled={selectedPendingCount === 0}
                    title="Verify selected applications"
                  >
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
