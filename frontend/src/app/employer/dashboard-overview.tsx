'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FileTextIcon, HourglassIcon, BadgeCheckIcon } from 'lucide-react'

type EmployerDashboardOverviewProps = {
  totalApplications: number
  pendingCount: number
  processedCount: number
}

export default function EmployerDashboardOverview({
  totalApplications,
  pendingCount,
  processedCount,
}: EmployerDashboardOverviewProps) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Total Applications
          </CardTitle>
          <FileTextIcon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalApplications}</div>
          <p className="text-xs text-muted-foreground">
            All time applications sent to you
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Pending</CardTitle>
          <HourglassIcon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{pendingCount}</div>
          <p className="text-xs text-muted-foreground">
            Waiting for verification
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Processed</CardTitle>
          <BadgeCheckIcon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{processedCount}</div>
          <p className="text-xs text-muted-foreground">Verified or refuted</p>
        </CardContent>
      </Card>
    </div>
  )
}
