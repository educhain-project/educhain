// Custom hooks for the Educhain application
export { useWallet } from './use-wallet'
export { useUserRole } from './use-user-role'
export {
  useInstitutionMetadata,
  mapToPendingInstitution,
  mapToApprovedInstitution,
} from './use-institution-metadata'

export { useIssuedCredentials } from '../app/institution/use-issued-credentials'
