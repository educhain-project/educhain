// Essential types for the Educhain application

export type UserRole =
  | 'admin'
  | 'institution'
  | 'employer'
  | 'student'
  | 'guest'
  | 'pending'

export type WalletAddress = `0x${string}`

export interface User {
  address: WalletAddress
  role: UserRole
  isConnected: boolean
}

export type InstitutionStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'suspended'

export interface Institution {
  id: string
  name: string
  email: string
  website: string
  walletAddress: WalletAddress
  status: InstitutionStatus
  submittedDate: Date
  approvedDate?: Date
  documentUrl?: string
  description?: string
}
export interface Employer {
  id: string
  name: string
  email: string
  website: string
  walletAddress: WalletAddress
  description?: string
  approvedDate?: Date
}

export type CredentialStatus = 'issued' | 'revoked' | 'expired'

export interface Credential {
  id: string
  studentName: string
  studentAddress: WalletAddress
  credentialName: string
  credentialDetails: string
  credentialType: string
  institutionId: string
  institutionName: string
  issueDate: Date
  expiryDate?: Date
  status: CredentialStatus
  documentUrl?: string
  ipfsHash?: string
  verificationUrl?: string
  grade?: string
  credits?: number
}
export interface StudentApplication {
  id: string
  studentAddress: WalletAddress
  employerId: string
  employerName: string
  dateSent: Date
  attachedCredentialIds: string[]
  attachedCredentialNames: string[]
  resumeFileName: string
  resumeUrl?: string
  status: 'pending' | 'verified' | 'refuted'
}

export interface BatchCredential {
  id: string
  studentName: string
  studentAddress: string
  credentialName: string
  errors: {
    studentName: string
    studentAddress: string
    credentialName: string
  }
}

export interface InstitutionRegistrationData {
  institutionName: string
  contactEmail: string
  website: string
  document?: File
  walletAddress: WalletAddress
}

export type RegistrationRole = 'institution' | 'employer'

export interface RegistrationData extends InstitutionRegistrationData {
  role: RegistrationRole
}

export interface InstitutionRegistrationRequest
  extends InstitutionRegistrationData {
  id: string
  submittedDate: Date
  status: InstitutionStatus
  documentUrl?: string
  ipfsHash?: string
  description?: string
  role: RegistrationRole
}
