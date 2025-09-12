import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
import { EyeIcon, ExternalLinkIcon } from 'lucide-react'
import type { Employer } from '@/types'

interface ApprovedEmployersTableProps {
  filteredEmployers: Employer[]
  onViewDetails: (employer: Employer) => void
}

export function ApprovedEmployersTable({
  filteredEmployers,
  onViewDetails,
}: ApprovedEmployersTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Registered Employers</CardTitle>
        <CardDescription>
          Manage approved employers on the platform
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employer</TableHead>
              <TableHead>Contact Email</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredEmployers.map((employer) => (
              <TableRow key={employer.id}>
                <TableCell className="font-medium">
                  <div>
                    <div>{employer.name}</div>
                    <div className="text-sm text-muted-foreground">
                      <a
                        href={employer.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline inline-flex items-center gap-1"
                      >
                        {employer.website}
                        <ExternalLinkIcon className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{employer.email}</TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onViewDetails(employer)}
                  >
                    <EyeIcon className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {filteredEmployers.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            No approved employers found matching your criteria.
          </div>
        )}
      </CardContent>
    </Card>
  )
}
