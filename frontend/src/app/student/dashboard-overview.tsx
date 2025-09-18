'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FileTextIcon, BriefcaseIcon } from 'lucide-react'

type Props = {
  totalCount: number
  totalApplications: number
}

export default function StudentDashboardOverview({
  totalCount,
  totalApplications,
}: Props) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Total Credentials Earned
          </CardTitle>
          <FileTextIcon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalCount}</div>
          <p className="text-xs text-muted-foreground">
            Academic credentials in your wallet
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Total Applications
          </CardTitle>
          <BriefcaseIcon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalApplications}</div>
          <p className="text-xs text-muted-foreground">
            Job applications submitted
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
