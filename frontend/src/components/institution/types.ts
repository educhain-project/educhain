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
