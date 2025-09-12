import type { Address } from 'viem'

export const CREDENTIAL_REGISTRY_ADDRESS = process.env
  .NEXT_PUBLIC_CONTRACT_ADDRESS! as Address

export const IPFS_GATEWAY = 'https://gateway.pinata.cloud/ipfs/'
