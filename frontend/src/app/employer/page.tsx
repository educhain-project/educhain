'use client'

import { useMemo } from 'react'
import { useUserRole } from '@/hooks/use-user-role'
import { mockEmployers, mockCredentials } from '@/mock'
import EmployerDashboardOverview from './dashboard-overview'
import EmployerApplicationsSection from './applications-section'
import { useEmployerApplications } from './use-employer-metadata'

export default function EmployerPage() {
  const { address, isConnected } = useUserRole()
  
  // Get employer data from blockchain hook
  const {
    pendingApplications,
    completedApplications,
    refutedApplications,
    stats,
    isLoading,
    error,
    refetch
  } = useEmployerApplications()

  const employer = useMemo(() => {
    if (!isConnected || !address) return null
    const match = mockEmployers.find(
      (e) => e.walletAddress.toLowerCase() === address.toLowerCase()
    )
    return match ?? mockEmployers[0]
  }, [isConnected, address])

  // Combine all applications for the applications section
  const allApplications = useMemo(() => {
    return [...pendingApplications, ...completedApplications, ...refutedApplications]
      .sort((a, b) => b.dateSent.getTime() - a.dateSent.getTime())
  }, [pendingApplications, completedApplications, refutedApplications])

  const credentialsById = useMemo(() => {
    return mockCredentials.reduce<
      Record<string, (typeof mockCredentials)[number]>
    >((acc, cred) => {
      acc[cred.id] = cred
      return acc
    }, {})
  }, [])

  if (error) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Error Loading Applications</h1>
          <p className="text-muted-foreground mb-4">{error}</p>
          <button 
            onClick={() => refetch()}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Employer Dashboard</h1>
        <p className="text-muted-foreground">
          {employer
            ? `Manage and review applications sent to ${employer.name}`
            : 'Connect your wallet to view applications sent to your company'}
        </p>
        {isLoading && (
          <p className="text-sm text-blue-600 mt-2">Loading applications...</p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-1">
        <EmployerDashboardOverview
          totalApplications={stats.total}
          pendingCount={stats.pending}
          processedCount={stats.completed + stats.refuted}
        />
      </div>

      <EmployerApplicationsSection
        applications={allApplications}
        credentialsById={credentialsById}
        onUpdateApplications={() => {
          // After updating applications, refetch from blockchain
          refetch()
        }}
      />
    </div>
  )
}
