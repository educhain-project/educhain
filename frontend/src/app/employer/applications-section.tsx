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
import { CalendarIcon, FileTextIcon } from 'lucide-react'
import type { Credential, StudentApplication } from '@/types'
import EmployerApplicationDetailsModal from './application-details-modal'

type BadgeVariant = VariantProps<typeof badgeVariants>['variant']

type Props = {
  applications: StudentApplication[]
  credentialsById: Record<string, Credential | undefined>
}

export default function EmployerApplicationsSection({
  applications,
  credentialsById,
}: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedApp, setSelectedApp] = useState<StudentApplication | null>(
    null
  )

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
    () => applications.filter((a) => a.status === 'pending'),
    [applications]
  )
  const processedApps = useMemo(
    () =>
      applications.filter(
        (a) => a.status === 'verified' || a.status === 'refuted'
      ),
    [applications]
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

  const getApplicantName = (app: StudentApplication) => {
    const firstCredId = app.attachedCredentialIds[0]
    const cred = firstCredId ? credentialsById[firstCredId] : undefined
    return cred?.studentName || '—'
  }

  const renderTable = (rows: StudentApplication[]) => {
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
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openDetails(app)}
                  title="View details"
                >
                  View Details
                </Button>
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
              {renderTable(pendingApps)}
            </TabsContent>
            <TabsContent value="processed">
              {renderTable(processedApps)}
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
