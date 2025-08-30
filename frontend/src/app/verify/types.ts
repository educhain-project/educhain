export interface BatchVerificationItem {
  id: string
  studentName: string
  credentialName: string
  verificationLink: string
  status?: 'pending' | 'verified' | 'failed'
  result?: string
}
