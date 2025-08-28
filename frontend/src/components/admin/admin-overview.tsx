import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface AdminOverviewProps {
  totalPending: number
  totalApproved: number
}

export function AdminOverview({ totalPending, totalApproved }: AdminOverviewProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Pending Review
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalPending}</div>
          <p className="text-xs text-muted-foreground">
            Awaiting approval or rejection
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Approved Institutions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalApproved}</div>
          <p className="text-xs text-muted-foreground">
            Active on the platform
          </p>
        </CardContent>
      </Card>
    </div>
  )
}