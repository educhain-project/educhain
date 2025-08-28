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
import { EyeIcon, ExternalLinkIcon } from 'lucide-react'
import type { Institution } from '@/types'

interface ApprovedInstitutionsTableProps {
  filteredInstitutions: Institution[]
  onViewDetails: (institution: Institution) => void
  formatDate: (date: Date) => string
}

export function ApprovedInstitutionsTable({
  filteredInstitutions,
  onViewDetails,
  formatDate,
}: ApprovedInstitutionsTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Registered Institutions</CardTitle>
        <CardDescription>
          Manage approved institutions on the platform
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Institution</TableHead>
              <TableHead>Contact Email</TableHead>
              <TableHead>Approved Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredInstitutions.map((institution) => (
              <TableRow key={institution.id}>
                <TableCell className="font-medium">
                  <div>
                    <div>{institution.name}</div>
                    <div className="text-sm text-muted-foreground">
                      <a
                        href={institution.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline inline-flex items-center gap-1"
                      >
                        {institution.website}
                        <ExternalLinkIcon className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{institution.email}</TableCell>
                <TableCell>
                  {institution.approvedDate
                    ? formatDate(institution.approvedDate)
                    : 'N/A'}
                </TableCell>
                <TableCell>
                  <Badge variant="default">{institution.status}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onViewDetails(institution)}
                  >
                    <EyeIcon className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {filteredInstitutions.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            No approved institutions found matching your criteria.
          </div>
        )}
      </CardContent>
    </Card>
  )
}
