import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Admin Dashboard - Educhain',
  description: 'Manage institution registrations and system oversight',
}

export default function AdminPage() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Admin Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold mb-2">Pending Institutions</h3>
          <p className="text-2xl font-bold text-orange-600">5</p>
          <p className="text-sm text-gray-600">Awaiting approval</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold mb-2">Total Institutions</h3>
          <p className="text-2xl font-bold text-blue-600">12</p>
          <p className="text-sm text-gray-600">Approved institutions</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold mb-2">Total Credentials</h3>
          <p className="text-2xl font-bold text-green-600">1,234</p>
          <p className="text-sm text-gray-600">Credentials issued</p>
        </div>
      </div>
      <div className="mt-8">
        <p className="text-gray-600">
          Admin dashboard functionality coming soon...
        </p>
      </div>
    </div>
  )
}
