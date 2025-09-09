'use client'
import { useState, useRef, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { useUserRole } from '@/hooks/use-user-role'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { setUserRoleForAddress } from '@/mock'
import { CredentialRegistryABI } from '@/abis/CredentialRegistry';
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { uploadFileToIPFS } from '@/lib/ipfs'
import { parseEventLogs } from 'viem/utils'

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
const ACCEPTED_FILE_TYPES = ['application/pdf']
// Default hardhat deployed contract address 
const contractAddress = '0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9';

const registrationSchema = z.object({
  institutionName: z
    .string()
    .min(2, 'Institution name must be at least 2 characters')
    .max(100, 'Institution name must be less than 100 characters'),
  contactEmail: z
    .string()
    .email('Please enter a valid email address')
    .max(100, 'Email must be less than 100 characters'),
  website: z
    .string()
    .url('Please enter a valid website URL')
    .max(200, 'Website URL must be less than 200 characters'),
})

type RegistrationFormData = z.infer<typeof registrationSchema>

export default function RegisterPage() {
  const { isConnected, address } = useUserRole()
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  const form = useForm<RegistrationFormData>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      institutionName: '',
      contactEmail: '',
      website: '',
    },
  })

  // --- Hooks for the TWO-STEP transaction process ---

  // 1. Create Registration Request
  const {
    writeContract: createRequest,
    data: createRequestHash,
    error: createRequestError,
  } = useWriteContract()

  const {
    data: createRequestReceipt,
    isSuccess: isRequestConfirmed,
  } = useWaitForTransactionReceipt({
    hash: createRequestHash,
  })

  // 2. Fulfill Registration with CID
  const {
    writeContract: fulfillRequest,
    data: fulfillRequestHash,
    error: fulfillRequestError,
  } = useWriteContract()

  const { isSuccess: isFulfillConfirmed } = useWaitForTransactionReceipt({
    hash: fulfillRequestHash,
  })


  // --- Step 1: Handle the initial submission to create a request ---
  const handleInitialSubmit = async () => {
    if (!isFormValid()) return

    if (!selectedFile) {
      setFileError('Please upload a PDF document')
      return
    }

    setIsSubmitting(true)
    toast.loading('Please confirm the request in your wallet...', { id: 'tx-request' })

    // Call the first contract function to create a request
    createRequest({
      address: contractAddress,
      abi: CredentialRegistryABI,
      functionName: 'createRegistrationRequest',
      args: [],
    })
  }

  // --- Step 2: Triggered after the first transaction is confirmed ---
  useEffect(() => {
    const processRequestConfirmation = async () => {
      if (isRequestConfirmed && createRequestReceipt && selectedFile) {
        toast.success('Registration request confirmed!', { id: 'tx-request' })

        try {
          // Upload the PDF first to get its CID
          toast.loading('Uploading document to IPFS...', { id: 'upload' })
          const documentCid = await uploadFileToIPFS(selectedFile)
          toast.success('Document uploaded successfully!', { id: 'upload' })

          // Create a JSON object with all the form data
          const metadata = {
            institutionName: form.getValues('institutionName'),
            contactEmail: form.getValues('contactEmail'),
            website: form.getValues('website'),
            documentCid: documentCid, // Link to the PDF
          };
          // Upload the JSON object as a file to IPFS
          toast.loading('Uploading metadata to IPFS...', { id: 'upload-json' });
          const metadataFile = new File([JSON.stringify(metadata)], 'metadata.json', { type: 'application/json' });
          const metadataCid = await uploadFileToIPFS(metadataFile);
          toast.success('Metadata uploaded!', { id: 'upload-json' });

          // Parse logs to get the requestId
          const logs = parseEventLogs({
            abi: CredentialRegistryABI,
            logs: createRequestReceipt.logs,
            eventName: 'RegistrationRequestCreated'
          })

          const requestId = logs[0]?.args?.requestId;

          if (!requestId) {
            throw new Error("Could not find requestId in transaction logs.")
          }

          // Trigger the second transaction with both arguments
          toast.loading('Please confirm the final transaction...', { id: 'tx-fulfill' })
          // Fulfill the registration with the CID of the METADATA file
          fulfillRequest({
            address: contractAddress,
            abi: CredentialRegistryABI,
            functionName: 'fulfillRegistration',
            args: [requestId, metadataCid],
          })

        } catch (error) {
          toast.error('Failed to process registration', {
            description: error instanceof Error ? error.message : 'Please try again later',
            id: 'upload'
          })
          setIsSubmitting(false)
        }
      }
    }

    processRequestConfirmation()
  }, [isRequestConfirmed, createRequestReceipt, selectedFile, fulfillRequest, form])


  // --- Step 3: Handle the final confirmation of the second transaction ---
  useEffect(() => {
    if (isFulfillConfirmed) {
      toast.success('Registration submitted!', {
        description: 'Your application will be reviewed by administrators.',
        id: 'tx-fulfill'
      })

      setUserRoleForAddress(address!, 'guest')
      form.reset()
      setSelectedFile(null)
      setFileError('')
      router.replace('/')
      setIsSubmitting(false)
    }
  }, [isFulfillConfirmed, address, form, router])


  // --- Error Handling for both transactions ---
  useEffect(() => {
    if (createRequestError) {
      // Check if it's a user rejection
      const isUserRejection = createRequestError.message.toLowerCase().includes('user rejected') ||
        createRequestError.message.toLowerCase().includes('user denied') ||
        createRequestError.message.toLowerCase().includes('rejected');

      if (isUserRejection) {
        toast.error('Transaction cancelled', {
          description: 'You cancelled the transaction in your wallet.',
          id: 'tx-request'
        });
      } else {
        toast.error('Request failed', {
          description: createRequestError.message,
          id: 'tx-request'
        });
      }
      setIsSubmitting(false);
    }
    if (fulfillRequestError) {
      const isUserRejection = fulfillRequestError.message.toLowerCase().includes('user rejected') ||
        fulfillRequestError.message.toLowerCase().includes('user denied') ||
        fulfillRequestError.message.toLowerCase().includes('rejected');

      if (isUserRejection) {
        toast.error('Transaction cancelled', {
          description: 'You cancelled the transaction in your wallet.',
          id: 'tx-fulfill'
        });
      } else {
        toast.error('Fulfillment failed', {
          description: fulfillRequestError.message,
          id: 'tx-fulfill'
        });
      }
      setIsSubmitting(false);
    }
  }, [createRequestError, fulfillRequestError])

  const validateFile = (file: File): string | null => {
    if (!ACCEPTED_FILE_TYPES.includes(file.type)) {
      return 'Only PDF files are allowed'
    }
    if (file.size > MAX_FILE_SIZE) {
      return 'File size must be less than 10MB'
    }
    return null
  }

  const handleFileSelect = (file: File) => {
    const error = validateFile(file)
    if (error) {
      setFileError(error)
      setSelectedFile(null)
      return
    }
    setFileError('')
    setSelectedFile(file)
    toast.success('File selected successfully')
  }

  const handleFileInputChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0]
    if (file) {
      handleFileSelect(file)
    }
  }

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = (event: React.DragEvent) => {
    event.preventDefault()
    setIsDragOver(false)
  }

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault()
    setIsDragOver(false)
    const file = event.dataTransfer.files[0]
    if (file) {
      handleFileSelect(file)
    }
  }

  const removeFile = () => {
    setSelectedFile(null)
    setFileError('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const isFormValid = () => {
    const formValid = form.formState.isValid
    const hasFile = selectedFile !== null
    const hasFileError = fileError !== ''
    return formValid && hasFile && !hasFileError && isConnected
  }


  return (
    <div className="container mx-auto py-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">
          Register as Institution
        </h1>
        <p className="text-gray-600 mb-8">
          Join Educhain to issue verified academic credentials on the
          blockchain.
        </p>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleInitialSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="institutionName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter your institution name"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="contactEmail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="admin@institution.edu"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                    <p className="text-sm text-gray-500">
                      This email will be used for official communications
                    </p>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Official Website</FormLabel>
                    <FormControl>
                      <Input
                        type="url"
                        placeholder="https://www.institution.edu"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-2">
                <Label>Official Document</Label>
                <div
                  className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${fileError
                      ? 'border-red-300 bg-red-50'
                      : isDragOver
                        ? 'border-blue-400 bg-blue-50'
                        : selectedFile
                          ? 'border-green-300 bg-green-50'
                          : 'border-gray-300'
                    }`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf"
                    onChange={handleFileInputChange}
                    className="hidden"
                  />

                  {selectedFile ? (
                    <div className="space-y-2">
                      <svg
                        className="mx-auto h-12 w-12 text-green-500"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <p className="text-sm font-medium text-green-700">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={removeFile}
                        className="mt-2"
                      >
                        Remove file
                      </Button>
                    </div>
                  ) : (
                    <div>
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
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="font-medium text-blue-600 hover:text-blue-500"
                        >
                          Click to upload
                        </button>{' '}
                        or drag and drop
                      </p>
                      <p className="text-xs text-gray-500">PDF up to 10MB</p>
                    </div>
                  )}
                </div>
                {fileError && (
                  <p className="text-sm text-red-600">{fileError}</p>
                )}
                <p className="text-sm text-gray-500">
                  Upload official accreditation documents or institution
                  certificates
                </p>
              </div>

              {!isConnected && (
                <div className="bg-red-50 border border-red-200 rounded-md p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg
                        className="h-5 w-5 text-red-400"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-red-800">
                        Wallet Connection Required
                      </h3>
                      <div className="mt-2 text-sm text-red-700">
                        <p>
                          Please connect your wallet to submit this
                          registration.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <div className="flex gap-4">
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={!isFormValid() || isSubmitting}
                >
                  {isSubmitting ? 'Processing...' : 'Submit Registration'}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </div>
    </div>
  )
}