'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FileTextIcon } from 'lucide-react'

type Props = {
  totalCount: number
}

export default function StudentDashboardOverview({ totalCount }: Props) {

  return (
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
  )
}
