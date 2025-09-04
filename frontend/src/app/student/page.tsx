'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { mockCredentials, mockStudentApplications } from '@/mock'
import { BriefcaseIcon } from 'lucide-react'
import StudentApplicationModal from './application-modal'
import StudentDashboardOverview from './dashboard-overview'
import CredentialsSection from './credentials-section'
import ApplicationsSection from './applications-section'

export default function StudentPage() {
  // Mock student wallet address (in real app, this would come from wallet connection)
  const studentAddress = '0xstudent1234567890123456789012345678901234'

  // Application modal
  const [isApplicationOpen, setIsApplicationOpen] = useState(false)

  // Filter credentials for this student
  const studentCredentials = mockCredentials
    .filter((credential) => credential.studentAddress === studentAddress)
    .sort(
      (a, b) =>
        new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime()
    )

  // Filter applications for this student
  const studentApplications = mockStudentApplications
    .filter((app) => app.studentAddress === studentAddress)
    .sort(
      (a, b) => new Date(b.dateSent).getTime() - new Date(a.dateSent).getTime()
    )

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Student Dashboard</h1>
          <p className="text-muted-foreground">
            View and manage your academic credentials
          </p>
        </div>
        <Button onClick={() => setIsApplicationOpen(true)} className="gap-2">
          <BriefcaseIcon className="h-4 w-4" />
          Submit Application
        </Button>
      </div>

      {/* Dashboard Overview */}
      <div className="grid gap-4 md:grid-cols-1">
        <StudentDashboardOverview totalCount={studentCredentials.length} />
      </div>

      {/* Credentials Table */}
      <CredentialsSection credentials={studentCredentials} />

      {/* Submitted Applications Table */}
      <ApplicationsSection applications={studentApplications} />

      <StudentApplicationModal
        isOpen={isApplicationOpen}
        onOpenChange={setIsApplicationOpen}
        studentCredentials={studentCredentials}
      />
    </div>
  )
}
