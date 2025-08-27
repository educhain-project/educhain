import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Verify Credentials - Educhain',
  description: 'Verify academic credentials for employers and institutions',
}

export default function VerifyPage() {
  return (
    <div className="container mx-auto py-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">Verify Credentials</h1>
        <p className="text-gray-600 mb-8">
          Enter credential information to verify authenticity. No wallet
          connection required.
        </p>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h2 className="text-lg font-semibold mb-4">Verification Methods</h2>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Verification Link
              </label>
              <input
                type="url"
                placeholder="https://educhain.app/verify/..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="text-sm text-gray-500 mt-1">
                Paste the verification link shared by the credential holder
              </p>
            </div>

            <button className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors">
              Verify Credential
            </button>
          </div>
        </div>

        <div className="mt-8">
          <h3 className="text-lg font-semibold mb-4">Batch Verification</h3>
          <div className="bg-gray-50 p-6 rounded-lg border">
            <p className="text-gray-700 mb-4">
              Need to verify multiple credentials? Upload a CSV file with
              candidate information.
            </p>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                stroke="currentColor"
                fill="none"
                viewBox="0 0 48 48"
              >
                <path
                  d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <p className="mt-2 text-sm text-gray-600">
                <button className="font-medium text-blue-600 hover:text-blue-500">
                  Click to upload
                </button>{' '}
                or drag and drop your CSV file here
              </p>
              <p className="text-xs text-gray-500">CSV up to 10MB</p>
            </div>
            <div className="mt-4">
              <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                Download CSV Template →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
