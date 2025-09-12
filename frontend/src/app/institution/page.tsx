'use client'

import { useState } from 'react'
import { DashboardOverview } from '@/app/institution/dashboard-overview'
import { QuickIssueForm } from '@/app/institution/quick-issue-form'
import { BatchIssueModal } from '@/app/institution/batch-issue-modal'
import { IssuedCredentialsTable } from '@/app/institution/issued-credentials-table'
import { useIssuedCredentials } from './use-issued-credentials'

export default function InstitutionPage() {
  const [isQuickIssueOpen, setIsQuickIssueOpen] = useState(false)
  const [isBatchIssueOpen, setIsBatchIssueOpen] = useState(false)

  // Load issued credentials from the smart contract for the connected institution
  const { credentials, isLoading, error, refetch } = useIssuedCredentials()

  // Only show currently issued (non-revoked) in the table; already sorted by hook (newest first)
  const issuedCredentials = credentials.filter((c) => c.status === 'issued')

  // Lifetime issuance count (including revoked) for overview
  const totalCredentialsIssued = credentials.length

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Institution Dashboard</h1>
        <p className="text-muted-foreground">
          Issue and manage academic credentials
        </p>
      </div>

      {/* Dashboard Overview */}
      <DashboardOverview
        totalCredentialsIssued={totalCredentialsIssued}
        isLoading={isLoading}
      />

      {/* Quick Actions */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Issue Credentials</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <QuickIssueForm
            isOpen={isQuickIssueOpen}
            onOpenChange={setIsQuickIssueOpen}
            onIssuedSuccess={() => refetch()}
          />
          <BatchIssueModal
            isOpen={isBatchIssueOpen}
            onOpenChange={setIsBatchIssueOpen}
            onIssuedSuccess={() => refetch()}
          />
        </div>
      </div>

      {/* Issued Credentials Table */}
      {error ? (
        <div className="text-sm text-red-600">
          Failed to load credentials: {error}
        </div>
      ) : null}
      <IssuedCredentialsTable
        credentials={issuedCredentials}
        isLoading={isLoading}
      />
    </div>
  )
}
