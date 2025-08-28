'use client'

import { useState } from 'react'
import { mockCredentials } from '@/mock'
import { DashboardOverview } from '@/components/institution/dashboard-overview'
import { QuickIssueForm } from '@/components/institution/quick-issue-form'
import { BatchIssueModal } from '@/components/institution/batch-issue-modal'
import { IssuedCredentialsTable } from '@/components/institution/issued-credentials-table'

export default function InstitutionPage() {
  const [isQuickIssueOpen, setIsQuickIssueOpen] = useState(false)
  const [isBatchIssueOpen, setIsBatchIssueOpen] = useState(false)

  // Mock issued credentials (sorted by date, newest first)
  const issuedCredentials = mockCredentials
    .filter((credential) => credential.status === 'issued')
    .sort(
      (a, b) =>
        new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime()
    )

  // Calculate total credentials issued from mock data
  const totalCredentialsIssued = mockCredentials.length

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Institution Dashboard</h1>
        <p className="text-muted-foreground">
          Issue and manage academic credentials
        </p>
      </div>

      {/* Dashboard Overview */}
      <DashboardOverview totalCredentialsIssued={totalCredentialsIssued} />

      {/* Quick Actions */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Issue Credentials</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <QuickIssueForm
            isOpen={isQuickIssueOpen}
            onOpenChange={setIsQuickIssueOpen}
          />
          <BatchIssueModal
            isOpen={isBatchIssueOpen}
            onOpenChange={setIsBatchIssueOpen}
          />
        </div>
      </div>

      {/* Issued Credentials Table */}
      <IssuedCredentialsTable credentials={issuedCredentials} />
    </div>
  )
}
