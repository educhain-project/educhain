import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FileTextIcon } from 'lucide-react'

interface DashboardOverviewProps {
  totalCredentialsIssued: number
}

export function DashboardOverview({
  totalCredentialsIssued,
}: DashboardOverviewProps) {
  return (
    <div className="grid gap-4 md:grid-cols-1">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Total Credentials Issued
          </CardTitle>
          <FileTextIcon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalCredentialsIssued}</div>
          <p className="text-xs text-muted-foreground">
            Lifetime credential issuance
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
