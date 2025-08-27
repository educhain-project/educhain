import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Institution Dashboard - Educhain',
  description: 'Issue and manage academic credentials',
}

export default function InstitutionPage() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Institution Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold mb-2">Credentials Issued</h3>
          <p className="text-2xl font-bold text-blue-600">156</p>
          <p className="text-sm text-gray-600">Total issued</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold mb-2">Active Credentials</h3>
          <p className="text-2xl font-bold text-green-600">148</p>
          <p className="text-sm text-gray-600">Currently valid</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold mb-2">This Month</h3>
          <p className="text-2xl font-bold text-purple-600">23</p>
          <p className="text-sm text-gray-600">Recently issued</p>
        </div>
      </div>
      <div className="mt-8 space-y-4">
        <h2 className="text-xl font-semibold">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 border rounded-lg hover:shadow-sm transition-shadow">
            <h3 className="font-medium mb-2">Issue Single Credential</h3>
            <p className="text-sm text-gray-600 mb-3">
              Create a credential for an individual student
            </p>
            <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
              Start Issuing →
            </button>
          </div>
          <div className="p-4 border rounded-lg hover:shadow-sm transition-shadow">
            <h3 className="font-medium mb-2">Batch Issue Credentials</h3>
            <p className="text-sm text-gray-600 mb-3">
              Upload CSV to issue multiple credentials
            </p>
            <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
              Upload CSV →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
