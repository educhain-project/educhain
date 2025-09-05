import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface AdminOverviewProps {
  totalPendingInstitutions: number
  totalPendingEmployers: number
  totalApprovedInstitutions: number
  totalApprovedEmployers: number
}

export function AdminOverview({
  totalPendingInstitutions,
  totalPendingEmployers,
  totalApprovedInstitutions,
  totalApprovedEmployers,
}: AdminOverviewProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Pending Institutions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalPendingInstitutions}</div>
          <p className="text-xs text-muted-foreground">
            Awaiting approval or rejection
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Pending Employers</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalPendingEmployers}</div>
          <p className="text-xs text-muted-foreground">
            Awaiting approval or rejection
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Approved Institutions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalApprovedInstitutions}</div>
          <p className="text-xs text-muted-foreground">
            Active on the platform
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Approved Employers</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalApprovedEmployers}</div>
          <p className="text-xs text-muted-foreground">
            Active on the platform
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
