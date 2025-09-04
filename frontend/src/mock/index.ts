// Mock data for development and testing
import type {
  User,
  Institution,
  InstitutionRegistrationRequest,
  Credential,
  Employer,
  StudentApplication,
} from '@/types'

export const mockUsers: User[] = [
  {
    address: '0xb607A500574fE29afb0d0681f1dC3E82f79f4877',
    role: 'admin',
    isConnected: false,
  },
  {
    address: '0x8335c2DE1Bb6d606C183D933C92c69BD363DC794',
    role: 'institution',
    isConnected: false,
  },
  {
    address: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
    role: 'student',
    isConnected: false,
  },
]

// Mock pending institution registration requests
export const mockPendingRequests: InstitutionRegistrationRequest[] = [
  {
    id: '1',
    institutionName: 'Stanford University',
    contactEmail: 'registrar@stanford.edu',
    website: 'https://www.stanford.edu',
    walletAddress: '0x1234567890123456789012345678901234567890',
    submittedDate: new Date('2024-01-15'),
    status: 'pending',
    documentUrl: 'https://example.com/stanford-accreditation.pdf',
    ipfsHash: 'QmStanfordDoc123',
  },
  {
    id: '2',
    institutionName: 'MIT - Massachusetts Institute of Technology',
    contactEmail: 'admin@mit.edu',
    website: 'https://www.mit.edu',
    walletAddress: '0x2345678901234567890123456789012345678901',
    submittedDate: new Date('2024-01-18'),
    status: 'pending',
    documentUrl: 'https://example.com/mit-accreditation.pdf',
    ipfsHash: 'QmMITDoc456',
  },
  {
    id: '3',
    institutionName: 'University of Melbourne',
    contactEmail: 'registrar@unimelb.edu.au',
    website: 'https://www.unimelb.edu.au',
    walletAddress: '0x3456789012345678901234567890123456789012',
    submittedDate: new Date('2024-01-20'),
    status: 'pending',
    documentUrl: 'https://example.com/melbourne-accreditation.pdf',
  },
  {
    id: '4',
    institutionName: 'Harvard Business School',
    contactEmail: 'credentials@hbs.edu',
    website: 'https://www.hbs.edu',
    walletAddress: '0x4567890123456789012345678901234567890123',
    submittedDate: new Date('2024-01-22'),
    status: 'pending',
    documentUrl: 'https://example.com/hbs-accreditation.pdf',
    ipfsHash: 'QmHarvardDoc789',
  },
  {
    id: '5',
    institutionName: 'Oxford University',
    contactEmail: 'registry@ox.ac.uk',
    website: 'https://www.ox.ac.uk',
    walletAddress: '0x5678901234567890123456789012345678901234',
    submittedDate: new Date('2024-01-25'),
    status: 'pending',
    documentUrl: 'https://example.com/oxford-accreditation.pdf',
  },
  {
    id: '6',
    institutionName: 'Berkeley Coding Academy',
    contactEmail: 'info@berkeleycode.edu',
    website: 'https://www.berkeleycode.edu',
    walletAddress: '0x6789012345678901234567890123456789012345',
    submittedDate: new Date('2024-01-28'),
    status: 'pending',
    documentUrl: 'https://example.com/berkeley-accreditation.pdf',
    ipfsHash: 'QmBerkeleyDoc321',
  },
]

// Mock approved institutions
export const mockInstitutions: Institution[] = [
  {
    id: 'inst-1',
    name: 'University of California, Berkeley',
    email: 'registrar@berkeley.edu',
    website: 'https://www.berkeley.edu',
    walletAddress: '0x7890123456789012345678901234567890123456',
    status: 'approved',
    submittedDate: new Date('2023-12-01'),
    approvedDate: new Date('2023-12-15'),
    documentUrl: 'https://example.com/ucb-accreditation.pdf',
    description:
      'Public research university and flagship institution of UC system',
  },
  {
    id: 'inst-2',
    name: 'New York University',
    email: 'registrar@nyu.edu',
    website: 'https://www.nyu.edu',
    walletAddress: '0x8901234567890123456789012345678901234567',
    status: 'approved',
    submittedDate: new Date('2023-11-15'),
    approvedDate: new Date('2023-12-01'),
    documentUrl: 'https://example.com/nyu-accreditation.pdf',
    description: 'Private research university with global presence',
  },
  {
    id: 'inst-3',
    name: 'Georgia Institute of Technology',
    email: 'registrar@gatech.edu',
    website: 'https://www.gatech.edu',
    walletAddress: '0x9012345678901234567890123456789012345678',
    status: 'approved',
    submittedDate: new Date('2023-11-20'),
    approvedDate: new Date('2023-12-10'),
    documentUrl: 'https://example.com/gatech-accreditation.pdf',
    description: 'Public research university specializing in technology',
  },
  {
    id: 'inst-4',
    name: 'Carnegie Mellon University',
    email: 'registrar@cmu.edu',
    website: 'https://www.cmu.edu',
    walletAddress: '0x0123456789012345678901234567890123456789',
    status: 'approved',
    submittedDate: new Date('2023-10-30'),
    approvedDate: new Date('2023-11-20'),
    documentUrl: 'https://example.com/cmu-accreditation.pdf',
    description:
      'Private research university known for computer science and engineering',
  },
  {
    id: 'inst-5',
    name: 'University of Toronto',
    email: 'registrar@utoronto.ca',
    website: 'https://www.utoronto.ca',
    walletAddress: '0x1357924680135792468013579246801357924680',
    status: 'approved',
    submittedDate: new Date('2023-10-15'),
    approvedDate: new Date('2023-11-05'),
    documentUrl: 'https://example.com/uoft-accreditation.pdf',
    description: 'Public research university in Toronto, Ontario',
  },
]

// Mock credentials for demonstration
export const mockCredentials: Credential[] = [
  {
    id: 'cred-1',
    studentName: 'Alice Johnson',
    studentAddress: '0xstudent1234567890123456789012345678901234',
    credentialName: 'Bachelor of Science in Computer Science',
    credentialDetails: 'Graduated with honors, GPA 3.8/4.0',
    credentialType: 'Degree',
    institutionId: 'inst-1',
    institutionName: 'University of California, Berkeley',
    issueDate: new Date('2023-12-15'),
    status: 'issued',
    grade: 'A',
    credits: 120,
  },
  {
    id: 'cred-2',
    studentName: 'Alice Johnson',
    studentAddress: '0xstudent1234567890123456789012345678901234',
    credentialName: 'Master of Business Administration',
    credentialDetails: 'Specialization in Technology Management',
    credentialType: 'Degree',
    institutionId: 'inst-2',
    institutionName: 'New York University',
    issueDate: new Date('2024-01-10'),
    status: 'issued',
    grade: 'A-',
    credits: 60,
  },
  {
    id: 'cred-3',
    studentName: 'Alice Johnson',
    studentAddress: '0xstudent1234567890123456789012345678901234',
    credentialName: 'Certificate in Machine Learning',
    credentialDetails: 'Completed advanced coursework in AI and ML',
    credentialType: 'Certificate',
    institutionId: 'inst-3',
    institutionName: 'Georgia Institute of Technology',
    issueDate: new Date('2024-01-05'),
    status: 'issued',
    grade: 'A+',
    credits: 12,
  },
]


// Mock employers for application submissions
export const mockEmployers: Employer[] = [
  {
    id: 'emp-1',
    name: 'Google',
    email: 'careers@google.com',
    website: 'https://careers.google.com',
    walletAddress: '0x1111111111111111111111111111111111111111',
  },
  {
    id: 'emp-2',
    name: 'Microsoft',
    email: 'careers@microsoft.com',
    website: 'https://careers.microsoft.com',
    walletAddress: '0x2222222222222222222222222222222222222222',
  },
  {
    id: 'emp-3',
    name: 'Amazon Web Services',
    email: 'careers@amazon.com',
    website: 'https://aws.amazon.com/careers/',
    walletAddress: '0x3333333333333333333333333333333333333333',
  },
  {
    id: 'emp-4',
    name: 'Meta',
    email: 'careers@fb.com',
    website: 'https://www.metacareers.com',
    walletAddress: '0x4444444444444444444444444444444444444444',
  },
  {
    id: 'emp-5',
    name: 'OpenAI',
    email: 'careers@openai.com',
    website: 'https://openai.com/careers',
    walletAddress: '0x5555555555555555555555555555555555555555',
  },
]


// Mock student applications (submitted job applications by students)
export const mockStudentApplications: StudentApplication[] = [
  {
    id: 'app-1',
    studentAddress: '0xstudent1234567890123456789012345678901234',
    employerId: 'emp-1',
    employerName: 'Google',
    dateSent: new Date('2024-02-01'),
    attachedCredentialIds: ['cred-1', 'cred-3'],
    attachedCredentialNames: [
      'Bachelor of Science in Computer Science',
      'Certificate in Machine Learning',
    ],
    resumeFileName: 'Alice_Johnson_Resume.pdf',
    resumeUrl:
      'data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PAovVHlwZSAvQ2F0YWxvZwovUGFnZXMgMiAwIFIKPj4KZW5kb2JqCjIgMCBvYmoKPDwKL1R5cGUgL1BhZ2VzCi9LaWRzIFszIDAgUl0KL0NvdW50IDEKPD4KZW5kb2JqCjMgMCBvYmoKPDwKL1R5cGUgL1BhZ2UKL1BhcmVudCAyIDAgUgovUmVzb3VyY2VzIDw8Ci9Gb250IDw8Ci9GMSA0IDAgUgo+Pgo+PgovTWVkaWFCb3ggWzAgMCA2MTIgNzkyXQovQ29udGVudHMgNSAwIFIKPj4KZW5kb2JqCjQgMCBvYmoKPDwKL1R5cGUgL0ZvbnQKL1N1YnR5cGUgL1R5cGUxCi9CYXNlRm9udCAvSGVsdmV0aWNhCj4+CmVuZG9iago1IDAgb2JqCjw8Ci9MZW5ndGggNDQKPj4Kc3RyZWFtCkJUCi9GMSAyNCBUZgo1MCA3MDAgVGQKKENyZWRlbnRpYWwgUERGKSBUagpFVApzdHJlYW0KZW5kb2JqCnhyZWYKMCA2CjAwMDAwMDAwMDAgNjU1MzUgZgowMDAwMDAwMDE1IDAwMDAwIG4KMDAwMDAwMDA2NiAwMDAwMCBuCjAwMDAwMDAxMjUgMDAwMDAgbgowMDAwMDAwMjc5IDAwMDAwIG4KMDAwMDAwMDM3NiAwMDAwMCBuCnRyYWlsZXIKPDwKL1NpemUgNgovUm9vdCAxIDAgUgo+PgpzdGFydHhyZWYKNDcwCiUlRU9G',
  },
  {
    id: 'app-2',
    studentAddress: '0xstudent1234567890123456789012345678901234',
    employerId: 'emp-2',
    employerName: 'Microsoft',
    dateSent: new Date('2024-03-12'),
    attachedCredentialIds: ['cred-2'],
    attachedCredentialNames: ['Master of Business Administration'],
    resumeFileName: 'Alice_Johnson_Resume_v2.pdf',
    resumeUrl:
      'data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PAovVHlwZSAvQ2F0YWxvZwovUGFnZXMgMiAwIFIKPj4KZW5kb2JqCjIgMCBvYmoKPDwKL1R5cGUgL1BhZ2VzCi9LaWRzIFszIDAgUl0KL0NvdW50IDEKPD4KZW5kb2JqCjMgMCBvYmoKPDwKL1R5cGUgL1BhZ2UKL1BhcmVudCAyIDAgUgovUmVzb3VyY2VzIDw8Ci9Gb250IDw8Ci9GMSA0IDAgUgo+Pgo+PgovTWVkaWFCb3ggWzAgMCA2MTIgNzkyXQovQ29udGVudHMgNSAwIFIKPj4KZW5kb2JqCjQgMCBvYmoKPDwKL1R5cGUgL0ZvbnQKL1N1YnR5cGUgL1R5cGUxCi9CYXNlRm9udCAvSGVsdmV0aWNhCj4+CmVuZG9iago1IDAgb2JqCjw8Ci9MZW5ndGggNDQKPj4Kc3RyZWFtCkJUCi9GMSAyNCBUZgo1MCA3MDAgVGQKKENWIFBERiAtIFZlcnNpb24gMikgVGoKRVQKc3RyZWFtCmVuZG9iagp4cmVmCjAgNgowMDAwMDAwMDAwIDY1NTM1IGYKMDAwMDAwMDAxNSAwMDAwMCBuCjAwMDAwMDAwNjYgMDAwMDAgbgowMDAwMDAwMTI1IDAwMDAwIG4KMDAwMDAwMDI3OSAwMDAwMCBuCjAwMDAwMDAzNzYgMDAwMDAgbgp0cmFpbGVyCjw8Ci9TaXplIDYKL1Jvb3QgMSAwIFIKPj4Kc3RhcnR4cmVmCjQ3MAolJUVPRg==',
  },
  {
    id: 'app-3',
    studentAddress: '0xstudent1234567890123456789012345678901234',
    employerId: 'emp-5',
    employerName: 'OpenAI',
    dateSent: new Date('2024-05-25'),
    attachedCredentialIds: ['cred-1', 'cred-2', 'cred-3'],
    attachedCredentialNames: [
      'Bachelor of Science in Computer Science',
      'Master of Business Administration',
      'Certificate in Machine Learning',
    ],
    resumeFileName: 'Alice_Johnson_Resume_OpenAI.pdf',
    resumeUrl:
      'data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PAovVHlwZSAvQ2F0YWxvZwovUGFnZXMgMiAwIFIKPj4KZW5kb2JqCjIgMCBvYmoKPDwKL1R5cGUgL1BhZ2VzCi9LaWRzIFszIDAgUl0KL0NvdW50IDEKPD4KZW5kb2JqCjMgMCBvYmoKPDwKL1R5cGUgL1BhZ2UKL1BhcmVudCAyIDAgUgovUmVzb3VyY2VzIDw8Ci9Gb250IDw8Ci9GMSA0IDAgUgo+Pgo+PgovTWVkaWFCb3ggWzAgMCA2MTIgNzkyXQovQ29udGVudHMgNSAwIFIKPj4KZW5kb2JqCjQgMCBvYmoKPDwKL1R5cGUgL0ZvbnQKL1N1YnR5cGUgL1R5cGUxCi9CYXNlRm9udCAvSGVsdmV0aWNhCj4+CmVuZG9iago1IDAgb2JqCjw8Ci9MZW5ndGggNDQKPj4Kc3RyZWFtCkJUCi9GMSAyNCBUZgo1MCA3MDAgVGQKKENWIFBERiAtIE9wZW5BSSkuIFRhZwpFVApzdHJlYW0KZW5kb2JqCnhyZWYKMCA2CjAwMDAwMDAwMDAgNjU1MzUgZgowMDAwMDAwMDE1IDAwMDAwIG4KMDAwMDAwMDA2NiAwMDAwMCBuCjAwMDAwMDAxMjUgMDAwMDAgbgowMDAwMDAwMjc5IDAwMDAwIG4KMDAwMDAwMDM3NiAwMDAwMCBuCnRyYWlsZXIKPDwKL1NpemUgNgovUm9vdCAxIDAgUgo+PgpzdGFydHhyZWYKNDcwCiUlRU9G',
  },
]
