import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PlusIcon, TrashIcon } from 'lucide-react'
import type { BatchCredential } from './types'

interface BatchCredentialsTableProps {
  batchCredentials: BatchCredential[]
  onUpdateCredential: (
    id: string,
    field: keyof Omit<BatchCredential, 'id' | 'errors'>,
    value: string
  ) => void
  onAddCredential: () => void
  onRemoveCredential: (id: string) => void
  onClearAll: () => void
  isSubmitting: boolean
}

export function BatchCredentialsTable({
  batchCredentials,
  onUpdateCredential,
  onAddCredential,
  onRemoveCredential,
  onClearAll,
  isSubmitting,
}: BatchCredentialsTableProps) {
  if (batchCredentials.length === 0) {
    return (
      <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
        <div className="space-y-4">
          <div>
            <PlusIcon className="mx-auto h-8 w-8 text-gray-400" />
            <p className="mt-2 text-sm text-gray-600">
              No credentials to display
            </p>
            <p className="text-xs text-gray-500">
              Upload a CSV file or add credentials manually
            </p>
          </div>
          <Button variant="outline" onClick={onAddCredential}>
            <PlusIcon className="h-4 w-4 mr-2" />
            Add First Credential
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label>
          Credential Data ({batchCredentials.length} credentials)
        </Label>
        <Button
          variant="outline"
          size="sm"
          onClick={onAddCredential}
        >
          <PlusIcon className="h-4 w-4 mr-2" />
          Add Row
        </Button>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <div className="max-h-[500px] overflow-auto">
          <div className="min-w-full">
            {/* Header */}
            <div className="bg-gray-50 border-b sticky top-0 z-10">
              <div className="grid grid-cols-12 gap-2 p-3 font-medium text-sm text-gray-700">
                <div className="col-span-3">Student Name</div>
                <div className="col-span-4">Wallet Address</div>
                <div className="col-span-4">Credential Name</div>
                <div className="col-span-1 text-center">
                  Action
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="divide-y">
              {batchCredentials.map((credential, index) => (
                <div
                  key={credential.id}
                  className="grid grid-cols-12 gap-2 p-3 hover:bg-gray-50"
                >
                  {/* Student Name */}
                  <div className="col-span-3">
                    <div className="space-y-1">
                      <Input
                        value={credential.studentName}
                        onChange={(e) =>
                          onUpdateCredential(
                            credential.id,
                            'studentName',
                            e.target.value
                          )
                        }
                        placeholder="Enter full name"
                        className={`text-sm ${credential.errors.studentName ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                        disabled={isSubmitting}
                      />
                      {credential.errors.studentName && (
                        <p className="text-xs text-red-600 leading-tight">
                          {credential.errors.studentName}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Wallet Address */}
                  <div className="col-span-4">
                    <div className="space-y-1">
                      <Input
                        value={credential.studentAddress}
                        onChange={(e) =>
                          onUpdateCredential(
                            credential.id,
                            'studentAddress',
                            e.target.value
                          )
                        }
                        placeholder="0x1234567890123456789012345678901234567890"
                        className={`text-sm font-mono ${credential.errors.studentAddress ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                        disabled={isSubmitting}
                      />
                      {credential.errors.studentAddress && (
                        <p className="text-xs text-red-600 leading-tight">
                          {credential.errors.studentAddress}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Credential Name */}
                  <div className="col-span-4">
                    <div className="space-y-1">
                      <Input
                        value={credential.credentialName}
                        onChange={(e) =>
                          onUpdateCredential(
                            credential.id,
                            'credentialName',
                            e.target.value
                          )
                        }
                        placeholder="e.g. Bachelor of Science in Computer Science"
                        className={`text-sm ${credential.errors.credentialName ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                        disabled={isSubmitting}
                      />
                      {credential.errors.credentialName && (
                        <p className="text-xs text-red-600 leading-tight">
                          {credential.errors.credentialName}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="col-span-1 flex items-start justify-center pt-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        onRemoveCredential(credential.id)
                      }
                      disabled={isSubmitting}
                      className="h-8 w-8 p-0 hover:bg-red-50"
                      title={`Remove credential ${index + 1}`}
                    >
                      <TrashIcon className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
        <div className="flex items-center justify-between">
          <span>
            Total: {batchCredentials.length} credentials
            {batchCredentials.length > 0 && (
              <>
                {' • '}
                Valid:{' '}
                {
                  batchCredentials.filter(
                    (c) =>
                      !c.errors.studentName &&
                      !c.errors.studentAddress &&
                      !c.errors.credentialName &&
                      c.studentName.trim() &&
                      c.studentAddress.trim() &&
                      c.credentialName.trim()
                  ).length
                }
                {' • '}
                Errors:{' '}
                {
                  batchCredentials.filter(
                    (c) =>
                      c.errors.studentName ||
                      c.errors.studentAddress ||
                      c.errors.credentialName ||
                      !c.studentName.trim() ||
                      !c.studentAddress.trim() ||
                      !c.credentialName.trim()
                  ).length
                }
              </>
            )}
          </span>
          {batchCredentials.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={onClearAll}
              disabled={isSubmitting}
            >
              Clear All
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}