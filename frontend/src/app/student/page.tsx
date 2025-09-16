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
import { useSubmittedApplications } from './use-submitted-applications'

export default function StudentPage() {
  const {
    stats,
    credentials,
    isLoading: isLoadingCredentials,
    error: credentialsError,
  } = useStudentCredentials()
  const {
    applications,
    isLoading: isLoadingApplications,
    error: applicationsError,
    refetch: refetchApplications,
  } = useSubmittedApplications()

  // Application modal
  const [isApplicationOpen, setIsApplicationOpen] = useState(false)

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
            <Badge variant="default">{applications.length}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="credentials" className="mt-4">
          <CredentialsSection
            credentials={credentials}
            isLoading={isLoadingCredentials}
            error={credentialsError}
          />
        </TabsContent>

        <TabsContent value="applications" className="mt-4">
          <ApplicationsSection
            applications={applications}
            isLoading={isLoadingApplications}
            error={applicationsError}
          />
        </TabsContent>
      </Tabs>

      <StudentApplicationModal
        isOpen={isApplicationOpen}
        onOpenChange={setIsApplicationOpen}
        studentCredentials={credentials}
        onSubmittedSuccess={() => refetchApplications()}
      />
    </div>
  )
}
