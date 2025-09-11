'use client'

import { useUserRole } from '@/hooks/use-user-role'
import { Clock } from 'lucide-react'

export default function PendingPage() {
  const { isLoadingRole } = useUserRole()

  if (isLoadingRole) {
    return (
      <div className="container mx-auto py-12 px-4">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex items-center gap-3">
            <div className="h-6 w-6 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
            <span className="text-gray-600">
              Checking application status...
            </span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-12 px-4 max-w-4xl">
      <div className="text-center mb-8">
        <div className="flex items-center justify-center mb-4">
          <Clock className="h-12 w-12 text-amber-500" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Application Under Review
        </h1>
        <p className="text-lg text-gray-600">
          Your institution registration is being reviewed by admin team
        </p>
      </div>
    </div>
  )
}
