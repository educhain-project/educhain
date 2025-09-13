'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { mockCredentials, mockStudentApplications } from '@/mock'
import { BriefcaseIcon } from 'lucide-react'
import StudentApplicationModal from './application-modal'
import StudentDashboardOverview from './dashboard-overview'
import CredentialsSection from './credentials-section'
import ApplicationsSection from './applications-section'
import { useAccount, useReadContract } from 'wagmi'
import { CREDENTIAL_REGISTRY_ADDRESS } from '@/constants'
import { CredentialRegistryABI } from '@/constants/abi'
import { useStudentCredentials } from './use-issued-credentials'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'

export default function StudentPage() {
  // Mock student wallet address (in real app, this would come from wallet connection)
  const studentAddress = '0xstudent1234567890123456789012345678901234'

  
  const { address } = useAccount()
  console.log('address', address)
  
  const { stats, credentials } = useStudentCredentials()

  console.log("stuCreds", credentials)
  console.log("stuStats", stats)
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
        <StudentDashboardOverview totalCount={stats.total} />
      </div>

      {/* Tabs for Credentials and Applications */}
      <Tabs defaultValue="credentials" className="w-full">
        <TabsList>
          <TabsTrigger value="credentials" className="flex items-center gap-2">
            Credentials
            <Badge variant="default">{stats.total}</Badge>
          </TabsTrigger>
          <TabsTrigger value="applications" className="flex items-center gap-2">
            Applications
            <Badge variant="default">{studentApplications.length}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="credentials" className="mt-4">
          <CredentialsSection credentials={credentials} />
        </TabsContent>

        <TabsContent value="applications" className="mt-4">
          <ApplicationsSection applications={studentApplications} />
        </TabsContent>
      </Tabs>

      <StudentApplicationModal
        isOpen={isApplicationOpen}
        onOpenChange={setIsApplicationOpen}
        studentCredentials={studentCredentials}
      />
    </div>
  )
}
