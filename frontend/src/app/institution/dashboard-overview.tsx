import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FileTextIcon, LoaderIcon } from 'lucide-react'

interface DashboardOverviewProps {
  totalCredentialsIssued: number
  isLoading?: boolean
}

export function DashboardOverview({
  totalCredentialsIssued,
  isLoading = false,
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
          <div className="text-2xl font-bold">
            {isLoading ? (
              <div className="flex items-center gap-2">
                <LoaderIcon className="h-5 w-5 animate-spin" />
                <span className="text-muted-foreground">Loading...</span>
              </div>
            ) : (
              totalCredentialsIssued
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Lifetime credential issuance
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
