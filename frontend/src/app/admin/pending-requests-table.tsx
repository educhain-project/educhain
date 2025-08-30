import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CheckIcon, XIcon, EyeIcon, ExternalLinkIcon } from 'lucide-react'
import type { InstitutionRegistrationRequest } from '@/types'

interface PendingRequestsTableProps {
  filteredRequests: InstitutionRegistrationRequest[]
  onViewDetails: (request: InstitutionRegistrationRequest) => void
  onApproveRequest: (requestId: string) => void
  onRejectRequest: (requestId: string) => void
  formatDate: (date: Date) => string
}

export function PendingRequestsTable({
  filteredRequests,
  onViewDetails,
  onApproveRequest,
  onRejectRequest,
  formatDate,
}: PendingRequestsTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pending Institution Requests</CardTitle>
        <CardDescription>
          Review and approve institution registration requests
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Institution</TableHead>
              <TableHead>Contact Email</TableHead>
              <TableHead>Submitted</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRequests.map((request) => (
              <TableRow key={request.id}>
                <TableCell className="font-medium">
                  <div>
                    <div>{request.institutionName}</div>
                    <div className="text-sm text-muted-foreground">
                      <a
                        href={request.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline inline-flex items-center gap-1"
                      >
                        {request.website}
                        <ExternalLinkIcon className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{request.contactEmail}</TableCell>
                <TableCell>{formatDate(request.submittedDate)}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      request.status === 'rejected'
                        ? 'destructive'
                        : 'secondary'
                    }
                  >
                    {request.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onViewDetails(request)}
                    >
                      <EyeIcon className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onApproveRequest(request.id)}
                      className="text-green-600 hover:text-green-700 hover:bg-green-50"
                    >
                      <CheckIcon className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onRejectRequest(request.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <XIcon className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {filteredRequests.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            No pending requests found matching your criteria.
          </div>
        )}
      </CardContent>
    </Card>
  )
}
