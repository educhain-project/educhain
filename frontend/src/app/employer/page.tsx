'use client'

import { useEmployerInfo } from '@/hooks/use-employer-info'
import EmployerDashboardOverview from './dashboard-overview'
import EmployerApplicationsSection from './applications-section'
import { useEmployerApplications } from './use-employer-metadata'

export default function EmployerPage() {
  // Get employer data from smart contract
  const {
    employerInfo,
    isLoading: isLoadingEmployer,
    error: employerError,
    refetch: refetchEmployer
  } = useEmployerInfo()
  
  // Get employer data from blockchain hook
  const {
    stats,
    isLoading: isLoadingApplications,
    error: applicationsError,
    refetch: refetchApplications
  } = useEmployerApplications()

  const isLoading = isLoadingEmployer || isLoadingApplications
  const error = employerError || applicationsError

  const refetch = () => {
    refetchEmployer()
    refetchApplications()
  }

  if (error) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Error Loading Data</h1>
          <p className="text-muted-foreground mb-4">{String(error)}</p>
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
          {employerInfo
            ? `Manage and review applications sent to ${employerInfo.name}`
            : 'Connect your wallet to view applications sent to your company'}
        </p>
        {isLoading && (
          <p className="text-sm text-blue-600 mt-2">Loading data...</p>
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
        onViewDetails={() => {
          // View details is handled internally by the component modal
        }}
        onApproveRequest={() => {
          // Refresh data after approval
          refetchApplications()
        }}
        onRejectRequest={() => {
          // Refresh data after rejection
          refetchApplications()
        }}
      />
    </div>
  )
}
