'use client'

import { useAccount } from 'wagmi'
import { useUserRole } from '@/hooks/use-user-role'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CheckCircle, Clock, Mail, ExternalLink, Wallet, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

export default function PendingPage() {
  const { address: connectedAddress } = useAccount()
  const { userRole, isLoadingRole } = useUserRole()

  const handleRefreshStatus = () => {
    // This will trigger a re-fetch of the user role from the contract
    window.location.reload()
    toast.info('Refreshing your application status...')
  }

  const handleCopyAddress = async () => {
    if (connectedAddress) {
      try {
        await navigator.clipboard.writeText(connectedAddress)
        toast.success('Wallet address copied to clipboard!')
      } catch {
        toast.error('Failed to copy address')
      }
    }
  }

  const handleContactSupport = () => {
    // You can replace this with your actual support email or contact method
    window.open('mailto:support@educhain.example.com?subject=Institution Application Support&body=My wallet address: ' + connectedAddress, '_blank')
  }

  if (isLoadingRole) {
    return (
      <div className="container mx-auto py-12 px-4">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex items-center gap-3">
            <div className="h-6 w-6 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
            <span className="text-gray-600">Checking application status...</span>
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
          Your institution registration is being reviewed by our admin team
        </p>
      </div>

      <div className="grid gap-6 md:gap-8">
        {/* Status Card */}
        <Card className="border-amber-200 bg-amber-50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Clock className="h-6 w-6 text-amber-600" />
                <CardTitle className="text-xl">Application Status</CardTitle>
              </div>
              <Badge variant="secondary" className="bg-amber-100 text-amber-800 border-amber-300">
                Pending Review
              </Badge>
            </div>
            <CardDescription>
              Your institution registration has been submitted and is currently being reviewed by our admin team.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span className="text-sm">Application submitted successfully</span>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 text-amber-500" />
                <span className="text-sm">Waiting for admin approval</span>
              </div>
              <div className="flex items-center gap-3 text-gray-400">
                <CheckCircle className="h-5 w-5" />
                <span className="text-sm">Access to institution dashboard (pending)</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Account Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5" />
              Account Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Wallet Address</label>
                <div className="flex items-center gap-2 mt-1">
                  <code className="flex-1 p-2 bg-gray-100 rounded text-sm font-mono break-all">
                    {connectedAddress}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyAddress}
                    className="shrink-0"
                  >
                    Copy
                  </Button>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Current Role</label>
                <div className="mt-1">
                  <Badge variant="outline" className="text-amber-700 border-amber-300">
                    {userRole}
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* What's Next */}
        <Card>
          <CardHeader>
            <CardTitle>What happens next?</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <h4 className="font-medium flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-sm font-bold">1</span>
                    Admin Review
                  </h4>
                  <p className="text-sm text-gray-600 ml-8">
                    Our admin team will review your institution documents and verify your credentials.
                  </p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-sm font-bold">2</span>
                    Approval Notification
                  </h4>
                  <p className="text-sm text-gray-600 ml-8">
                    Once approved, your account will be upgraded and you&apos;ll have access to the institution dashboard.
                  </p>
                </div>
              </div>
              
              <div className="pt-4 border-t">
                <h4 className="font-medium mb-2">Expected Timeline</h4>
                <p className="text-sm text-gray-600">
                  Application reviews typically take 1-3 business days. We&apos;ll update your account status automatically once approved.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            onClick={handleRefreshStatus}
            variant="outline"
            className="flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh Status
          </Button>
          <Button
            onClick={handleContactSupport}
            className="flex items-center gap-2"
          >
            <Mail className="h-4 w-4" />
            Contact Support
          </Button>
        </div>

        {/* Help Section */}
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-blue-900">Need Help?</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <p className="text-blue-800">
                If you have questions about your application or need to update your information:
              </p>
              <ul className="list-disc list-inside space-y-1 text-blue-700 ml-4">
                <li>Check that your wallet is connected with the same address used for registration</li>
                <li>Ensure all required documents were submitted during registration</li>
                <li>Contact our support team if you haven&apos;t heard back within 3 business days</li>
              </ul>
              <div className="pt-2">
                <Button
                  variant="link"
                  onClick={handleContactSupport}
                  className="p-0 h-auto text-blue-700 hover:text-blue-900"
                >
                  <ExternalLink className="h-4 w-4 mr-1" />
                  Get Support
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
