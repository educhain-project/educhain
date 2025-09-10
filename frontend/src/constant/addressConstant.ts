// Contract addresses for different networks
export const CONTRACT_ADDRESSES = {
  // Local development (Hardhat)
  CREDENTIAL_REGISTRY: '0x73511669fd4de447fed18bb79bafeac93ab7f31f',
  
  // Add other contract addresses here as needed

} as const

// Default contract address (can be overridden by environment variables)
export const CREDENTIAL_REGISTRY_ADDRESS = 
  process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || CONTRACT_ADDRESSES.CREDENTIAL_REGISTRY

// Network configuration
export const SUPPORTED_CHAIN_IDS = [1337, 31337] as const // Local development chains

export default CONTRACT_ADDRESSES
