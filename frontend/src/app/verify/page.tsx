'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { SingleVerificationForm } from '@/components/verify/single-verification-form'
import { BatchVerificationUpload } from '@/components/verify/batch-verification-upload'
import { BatchVerificationTable } from '@/components/verify/batch-verification-table'
import type { BatchVerificationItem } from '@/components/verify/types'

export default function VerifyPage() {
  // Batch verification state
  const [batchItems, setBatchItems] = useState<BatchVerificationItem[]>([])
  const [isBatchVerifying, setIsBatchVerifying] = useState(false)
  const [batchProgress, setBatchProgress] = useState(0)

  const handleBatchVerification = async () => {
    if (batchItems.length === 0) {
      toast.error('No items to verify')
      return
    }

    setIsBatchVerifying(true)
    setBatchProgress(0)

    try {
      const totalItems = batchItems.length
      let verifiedCount = 0
      let failedCount = 0

      for (let i = 0; i < totalItems; i++) {
        // Simulate verification delay
        await new Promise((resolve) => setTimeout(resolve, 1000))

        // 85% success rate simulation
        const isVerified = Math.random() > 0.15

        setBatchItems((prev) =>
          prev.map((item) =>
            item.id === batchItems[i].id
              ? {
                  ...item,
                  status: isVerified ? 'verified' : 'failed',
                  result: isVerified
                    ? 'Valid credential'
                    : 'Verification failed',
                }
              : item
          )
        )

        if (isVerified) {
          verifiedCount++
        } else {
          failedCount++
        }

        setBatchProgress(Math.round(((i + 1) / totalItems) * 100))
      }

      toast.success(`Batch verification complete!`, {
        description: `${verifiedCount} verified, ${failedCount} failed`,
      })
    } catch {
      toast.error('Batch verification failed', {
        description: 'Please try again later',
      })
    } finally {
      setIsBatchVerifying(false)
    }
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Verify Credentials</h1>
        <p className="text-muted-foreground">
          Enter credential information to verify authenticity. No wallet
          connection required.
        </p>
      </div>

      <SingleVerificationForm />

      <BatchVerificationUpload onItemsLoaded={setBatchItems} />

      <BatchVerificationTable
        batchItems={batchItems}
        setBatchItems={setBatchItems}
        isBatchVerifying={isBatchVerifying}
        batchProgress={batchProgress}
        onStartVerification={handleBatchVerification}
      />
    </div>
  )
}
