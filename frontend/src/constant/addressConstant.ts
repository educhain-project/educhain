// Contract addresses for different networks
export const CONTRACT_ADDRESSES = {
  // Local development (Hardhat)
  CREDENTIAL_REGISTRY: '0x73511669fd4dE447feD18BB79bAFeAC93aB7F31f',
  
  // Add other contract addresses here as needed

} as const

export const CREDENTIAL_REGISTRY_ADDRESS = 
  (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS as `0x${string}` | undefined) 
  ?? (CONTRACT_ADDRESSES.CREDENTIAL_REGISTRY as `0x${string}`);


// Network configuration
export const SUPPORTED_CHAIN_IDS = [1337, 31337] as const // Local development chains

export default CONTRACT_ADDRESSES
