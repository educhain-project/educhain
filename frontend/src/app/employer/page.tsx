'use client'

import { useEffect, useMemo, useState } from 'react'
import { useUserRole } from '@/hooks/use-user-role'
import { mockEmployers, mockStudentApplications, mockCredentials } from '@/mock'
import EmployerDashboardOverview from './dashboard-overview'
import EmployerApplicationsSection from './applications-section'

export default function EmployerPage() {
  const { address, isConnected } = useUserRole()

  const employer = useMemo(() => {
    if (!isConnected || !address) return null
    const match = mockEmployers.find(
      (e) => e.walletAddress.toLowerCase() === address.toLowerCase()
    )
    return match ?? mockEmployers[0]
  }, [isConnected, address])

  const employerId = employer?.id

  const initialApplications = useMemo(() => {
    if (!employerId) return []
    return mockStudentApplications
      .filter((app) => app.employerId === employerId)
      .sort(
        (a, b) =>
          new Date(b.dateSent).getTime() - new Date(a.dateSent).getTime()
      )
  }, [employerId])

  const [applications, setApplications] = useState(initialApplications)
  useEffect(() => {
    setApplications(initialApplications)
  }, [initialApplications])

  const totalApplications = applications.length
  const pendingCount = applications.filter((a) => a.status === 'pending').length
  const processedCount = totalApplications - pendingCount

  const credentialsById = useMemo(() => {
    return mockCredentials.reduce<
      Record<string, (typeof mockCredentials)[number]>
    >((acc, cred) => {
      acc[cred.id] = cred
      return acc
    }, {})
  }, [])

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Employer Dashboard</h1>
        <p className="text-muted-foreground">
          {employer
            ? `Manage and review applications sent to ${employer.name}`
            : 'Connect your wallet to view applications sent to your company'}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-1">
        <EmployerDashboardOverview
          totalApplications={totalApplications}
          pendingCount={pendingCount}
          processedCount={processedCount}
        />
      </div>

      <EmployerApplicationsSection
        applications={applications}
        credentialsById={credentialsById}
        onUpdateApplications={(updater) =>
          setApplications((prev) => updater(prev))
        }
      />
    </div>
  )
}
