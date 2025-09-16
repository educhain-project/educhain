// scripts/debug-credentials.ts
import { config } from 'dotenv'
import { CredentialRegistryABI } from '../src/constants/abi'
import { createPublicClient, http } from 'viem'

// Load environment variables from .env.local
config({ path: '.env.local' })

const CHAIN = {
  id: 31337,
  name: 'Hardhat Network',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['http://127.0.0.1:8545'],
    },
    public: {
      http: ['http://127.0.0.1:8545'],
    },
  },
}

const RPC_URL = process.env.RPC_URL || 'http://127.0.0.1:8545'
const CREDENTIAL_REGISTRY_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS as `0x${string}`
const EMPLOYER_ADDRESS = '0xFABB0ac9d68B0B445fB7357272Ff202C5651694a' as `0x${string}`

const publicClient = createPublicClient({
  chain: CHAIN,
  transport: http(RPC_URL),
})

async function debugCredentials() {
  console.log('🔍 Debugging credential verification...')
  console.log(`📍 Contract: ${CREDENTIAL_REGISTRY_ADDRESS}`)
  console.log(`🏢 Employer: ${EMPLOYER_ADDRESS}`)
  
  try {
    // 1. Get pending applications for the employer
    console.log('\n📋 Fetching pending applications...')
    const pendingApps = await publicClient.readContract({
      address: CREDENTIAL_REGISTRY_ADDRESS,
      abi: CredentialRegistryABI,
      functionName: 'getPendingApplications',
      account: EMPLOYER_ADDRESS,
    }) as any[]

    console.log(`Found ${pendingApps.length} pending applications`)

    // 2. Check each application's credentials
    for (let i = 0; i < pendingApps.length; i++) {
      const app = pendingApps[i]
      console.log(`\n📄 Application ${i + 1}:`)
      console.log(`   - ID: ${app.appId}`)
      console.log(`   - Student: ${app.applicant}`)
      console.log(`   - Name: ${app.name}`)
      console.log(`   - Status: ${app.applicationStatus}`)
      console.log(`   - Credentials (${app.creds.length}):`)
      
      // Check each credential individually
      for (let j = 0; j < app.creds.length; j++) {
        const credHash = app.creds[j]
        console.log(`\n     🎓 Credential ${j + 1}: ${credHash}`)
        
        try {
          // Check if credential exists
          const credExists = await publicClient.readContract({
            address: CREDENTIAL_REGISTRY_ADDRESS,
            abi: CredentialRegistryABI,
            functionName: 'verifyCredential',
            args: [credHash],
          })
          
          // Get full credential details
          const credDetails = await publicClient.readContract({
            address: CREDENTIAL_REGISTRY_ADDRESS,
            abi: CredentialRegistryABI,
            functionName: 'getCredential',
            args: [credHash],
          }) as any
          
          console.log(`        - Exists: ${credExists ? '✅ YES' : '❌ NO'}`)
          console.log(`        - Issuer: ${credDetails.issuer}`)
          console.log(`        - Recipient: ${credDetails.recipient}`)
          console.log(`        - CID: ${credDetails.cid}`)
          console.log(`        - IssuedAt: ${credDetails.issuedAt}`)
          console.log(`        - IsValid: ${credDetails.isValid}`)
          
        } catch (error) {
          console.log(`        - ❌ ERROR: ${error}`)
        }
      }
      
      // Test batch verification on this application
      if (app.creds.length > 0) {
        console.log(`\n     🔍 Testing batch verification...`)
        try {
          const batchResults = await publicClient.readContract({
            address: CREDENTIAL_REGISTRY_ADDRESS,
            abi: CredentialRegistryABI,
            functionName: 'batchVerifyCredentials',
            args: [app.creds],
          }) as boolean[]
          
          console.log(`        - Batch results (${batchResults.length}):`)
          batchResults.forEach((result, idx) => {
            console.log(`          ${idx + 1}. ${result ? '✅ VALID' : '❌ INVALID'}`)
          })
          
          const allValid = batchResults.every(result => result === true)
          console.log(`        - Overall: ${allValid ? '✅ ALL VALID' : '❌ SOME INVALID'}`)
          
        } catch (error) {
          console.log(`        - ❌ Batch verification error: ${error}`)
        }
      }
    }
    
    // 3. Also check verified/rejected applications
    console.log('\n📋 Checking verified applications...')
    try {
      const verifiedApps = await publicClient.readContract({
        address: CREDENTIAL_REGISTRY_ADDRESS,
        abi: CredentialRegistryABI,
        functionName: 'getVerifiedApplications',
        account: EMPLOYER_ADDRESS,
      }) as any[]
      console.log(`Found ${verifiedApps.length} verified applications`)
      
      verifiedApps.forEach((app, i) => {
        console.log(`   ${i + 1}. ${app.name} (${app.applicant}) - Status: ${app.applicationStatus}`)
      })
    } catch (error) {
      console.log(`❌ Error fetching verified apps: ${error}`)
    }

    console.log('\n📋 Checking rejected applications...')
    try {
      const rejectedApps = await publicClient.readContract({
        address: CREDENTIAL_REGISTRY_ADDRESS,
        abi: CredentialRegistryABI,
        functionName: 'getRefutedApplications',
        account: EMPLOYER_ADDRESS,
      }) as any[]
      console.log(`Found ${rejectedApps.length} rejected applications`)
      
      rejectedApps.forEach((app, i) => {
        console.log(`   ${i + 1}. ${app.name} (${app.applicant}) - Status: ${app.applicationStatus}`)
      })
    } catch (error) {
      console.log(`❌ Error fetching rejected apps: ${error}`)
    }

  } catch (error) {
    console.error('❌ Debug failed:', error)
  }
}

// Run the debugging
if (require.main === module) {
  debugCredentials()
    .then(() => {
      console.log('\n✅ Debug completed')
      process.exit(0)
    })
    .catch((error) => {
      console.error('❌ Debug failed:', error)
      process.exit(1)
    })
}

export { debugCredentials }
