import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Student Dashboard - Educhain',
  description: 'View and manage your academic credentials',
}

export default function StudentPage() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Student Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold mb-2">Total Credentials</h3>
          <p className="text-2xl font-bold text-blue-600">4</p>
          <p className="text-sm text-gray-600">Academic credentials</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold mb-2">Institutions</h3>
          <p className="text-2xl font-bold text-green-600">2</p>
          <p className="text-sm text-gray-600">Credential sources</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold mb-2">Recent</h3>
          <p className="text-2xl font-bold text-purple-600">1</p>
          <p className="text-sm text-gray-600">This month</p>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-4">Your Credentials</h2>
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-lg">
                  Bachelor of Computer Science
                </h3>
                <p className="text-gray-600">RMIT University</p>
                <p className="text-sm text-gray-500 mt-1">
                  Issued: June 15, 2024
                </p>
              </div>
              <div className="flex space-x-2">
                <button className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200">
                  View
                </button>
                <button className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200">
                  Share
                </button>
                <button className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200">
                  Download
                </button>
              </div>
            </div>
            <div className="mt-3 flex items-center space-x-4">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                Valid
              </span>
              <span className="text-sm text-gray-500">Grade: Distinction</span>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-lg">
                  Certificate in Web Development
                </h3>
                <p className="text-gray-600">Tech Academy</p>
                <p className="text-sm text-gray-500 mt-1">
                  Issued: March 10, 2024
                </p>
              </div>
              <div className="flex space-x-2">
                <button className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200">
                  View
                </button>
                <button className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200">
                  Share
                </button>
                <button className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200">
                  Download
                </button>
              </div>
            </div>
            <div className="mt-3 flex items-center space-x-4">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                Valid
              </span>
              <span className="text-sm text-gray-500">
                Grade: High Distinction
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
