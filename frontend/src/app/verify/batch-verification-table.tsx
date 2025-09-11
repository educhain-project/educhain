import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import type { BatchVerificationItem } from './types'

interface BatchVerificationTableProps {
  batchItems: BatchVerificationItem[]
  setBatchItems: (
    items:
      | BatchVerificationItem[]
      | ((prev: BatchVerificationItem[]) => BatchVerificationItem[])
  ) => void
  isBatchVerifying: boolean
  batchProgress: number
  onStartVerification: () => void
}

export function BatchVerificationTable({
  batchItems,
  setBatchItems,
  isBatchVerifying,
  batchProgress,
  onStartVerification,
}: BatchVerificationTableProps) {
  if (batchItems.length === 0) {
    return null
  }

  const handleBatchVerification = async () => {
    if (batchItems.length === 0) {
      toast.error('No items to verify')
      return
    }

    onStartVerification()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label>Verification Results ({batchItems.length} items)</Label>
        <Button
          onClick={handleBatchVerification}
          disabled={
            isBatchVerifying ||
            (batchItems.length > 0 &&
              batchItems.every(
                (item) => item.status && item.status !== 'pending'
              ))
          }
          size="sm"
        >
          {isBatchVerifying
            ? `Verifying... ${batchProgress}%`
            : batchItems.length > 0 &&
                batchItems.every(
                  (item) => item.status && item.status !== 'pending'
                )
              ? 'Verification Completed'
              : 'Start Verification'}
        </Button>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <div className="max-h-[400px] overflow-auto">
          <div className="min-w-full">
            {/* Header */}
            <div className="bg-gray-50 border-b sticky top-0 z-10">
              <div className="grid grid-cols-12 gap-2 p-3 font-medium text-sm text-gray-700">
                <div className="col-span-3">Student Name</div>
                <div className="col-span-4">Credential Name</div>
                <div className="col-span-3">Status</div>
                <div className="col-span-2">Verify Link</div>
              </div>
            </div>

            {/* Body */}
            <div className="divide-y">
              {batchItems.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 gap-2 p-3 hover:bg-gray-50"
                >
                  <div className="col-span-3 text-sm">{item.studentName}</div>
                  <div className="col-span-4 text-sm">
                    {item.credentialName}
                  </div>
                  <div className="col-span-3">
                    <span
                      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        item.status === 'verified'
                          ? 'bg-green-100 text-green-800'
                          : item.status === 'failed'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {item.status === 'pending'
                        ? 'Pending'
                        : item.status === 'verified'
                          ? 'Verified'
                          : 'Failed'}
                    </span>
                  </div>
                  <div className="col-span-2 text-sm">
                    {item.verificationLink ? (
                      <a
                        href={item.verificationLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-700 underline"
                      >
                        Verify
                      </a>
                    ) : (
                      '-'
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      {isBatchVerifying && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>Verifying credentials...</span>
            <span>{batchProgress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${batchProgress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
