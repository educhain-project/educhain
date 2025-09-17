'use client'

import { useEffect, useMemo, useState } from 'react'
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
import { CheckIcon, XIcon, EyeIcon, ExternalLinkIcon } from 'lucide-react'
import type { InstitutionRegistrationRequest } from '@/types'
import { toast } from 'sonner'
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { CredentialRegistryABI } from '@/constants/abi'
import { CREDENTIAL_REGISTRY_ADDRESS } from '@/constants'

interface PendingRequestsTableProps {
  filteredRequests: InstitutionRegistrationRequest[]
  onViewDetails: (request: InstitutionRegistrationRequest) => void
  onApproveRequest: (requestId: string) => void
  onRejectRequest: (requestId: string) => void
  entityLabel: 'Institution' | 'Employer'
}

type PendingAction = 'approve' | 'reject'
type PendingTxState = {
  requestId: string
  action: PendingAction
} | null

export function PendingRequestsTable({
  filteredRequests,
  onViewDetails,
  onApproveRequest,
  onRejectRequest,
  entityLabel,
}: PendingRequestsTableProps) {
  // Track processed requests to optimistically update UI (remove the row after success)
  const [processedIds, setProcessedIds] = useState<Set<string>>(new Set())
  // Track the currently pending tx (one at a time)
  const [pendingTx, setPendingTx] = useState<PendingTxState>(null)

  const { writeContract, data: hash, error, reset } = useWriteContract()
  const { isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash })

  // Derive the visible list by removing processed ids
  const visibleRequests = useMemo(
    () => filteredRequests.filter((r) => !processedIds.has(r.id)),
    [filteredRequests, processedIds]
  )

  // Handle confirmation
  useEffect(() => {
    if (!isConfirmed || !pendingTx) return
    const { requestId, action } = pendingTx
    const toastId = `tx-${action}-${requestId}`

    toast.success(
      action === 'approve'
        ? 'Institution approved successfully'
        : 'Institution rejected successfully',
      { id: toastId }
    )

    // Optimistic UI: remove the processed row
    setProcessedIds((prev) => {
      const next = new Set(prev)
      next.add(requestId)
      return next
    })

    // Notify parent (e.g., to refetch)
    if (action === 'approve') {
      onApproveRequest(requestId)
    } else {
      onRejectRequest(requestId)
    }

    setPendingTx(null)
    reset()
  }, [isConfirmed, pendingTx, onApproveRequest, onRejectRequest, reset])

  // Handle transaction error (including user rejection)
  useEffect(() => {
    if (!error || !pendingTx) return

    const { requestId, action } = pendingTx
    const toastId = `tx-${action}-${requestId}`
    const msg = (error as Error).message || 'Unknown error'
    const isUserRejection = msg.toLowerCase().includes('user rejected')

    toast.error(
      isUserRejection ? 'Transaction Cancelled' : 'Transaction Failed',
      {
        id: toastId,
        description: isUserRejection
          ? 'You cancelled the transaction in your wallet.'
          : msg,
      }
    )

    setPendingTx(null)
    reset()
  }, [error, pendingTx, reset])

  const handleApproveClick = (request: InstitutionRegistrationRequest) => {
    if (pendingTx) return // prevent multiple simultaneous tx
    const toastId = `tx-approve-${request.id}`
    toast.loading('Please confirm the approval in your wallet...', {
      id: toastId,
    })
    setPendingTx({ requestId: request.id, action: 'approve' })
    try {
      writeContract({
        address: CREDENTIAL_REGISTRY_ADDRESS,
        abi: CredentialRegistryABI,
        functionName: 'approveInstitution',
        args: [request.walletAddress],
      })
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unknown error'
      toast.error('Approval failed', { id: toastId, description: message })
      setPendingTx(null)
    }
  }

  const handleRejectClick = (request: InstitutionRegistrationRequest) => {
    if (pendingTx) return // prevent multiple simultaneous tx
    const toastId = `tx-reject-${request.id}`
    toast.loading('Please confirm the rejection in your wallet...', {
      id: toastId,
    })
    setPendingTx({ requestId: request.id, action: 'reject' })
    try {
      writeContract({
        address: CREDENTIAL_REGISTRY_ADDRESS,
        abi: CredentialRegistryABI,
        functionName: 'rejectInstitution',
        args: [request.walletAddress],
      })
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unknown error'
      toast.error('Rejection failed', { id: toastId, description: message })
      setPendingTx(null)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{`Pending ${entityLabel} Requests`}</CardTitle>
        <CardDescription>
          {`Review and approve ${entityLabel.toLowerCase()} registration requests`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{entityLabel}</TableHead>
              <TableHead>Contact Email</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRequests.map((request) => {
              const isRowPending = pendingTx?.requestId === request.id
              return (
                <TableRow key={request.id}>
                  <TableCell className="font-medium">
                    <div>
                      <div>{request.institutionName}</div>
                      <div className="text-sm text-muted-foreground">
                        {request.description && (
                          <div className="mb-1">{request.description}</div>
                        )}
                        <a
                          href={request.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline inline-flex items-center gap-1"
                        >
                          {request.website}
                          <ExternalLinkIcon className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{request.contactEmail}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onViewDetails(request)}
                        disabled={!!pendingTx}
                      >
                        <EyeIcon className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleApproveClick(request)}
                        className="text-green-600 hover:text-green-700 hover:bg-green-50 disabled:opacity-50"
                        disabled={!!pendingTx}
                        aria-busy={isRowPending}
                      >
                        {isRowPending && pendingTx?.action === 'approve' ? (
                          <span className="h-4 w-4 inline-block border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <CheckIcon className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRejectClick(request)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 disabled:opacity-50"
                        disabled={!!pendingTx}
                        aria-busy={isRowPending}
                      >
                        {isRowPending && pendingTx?.action === 'reject' ? (
                          <span className="h-4 w-4 inline-block border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <XIcon className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        {visibleRequests.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            No pending requests found matching your criteria.
          </div>
        )}
      </CardContent>
    </Card>
  )
}
