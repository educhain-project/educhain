// Debug application statuses
import { createPublicClient, http } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { CredentialRegistryABI } from '../src/constants/abi'
import { config } from 'dotenv'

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

const CREDENTIAL_REGISTRY_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS as `0x${string}`
const EMPLOYER_PRIVATE_KEY = '0xa267530f49f8280200edf313ee7af6b827f2a8bce2897751d06a843f644967b1' as `0x${string}`

const employerAccount = privateKeyToAccount(EMPLOYER_PRIVATE_KEY)

const publicClient = createPublicClient({
  chain: CHAIN,
  transport: http('http://127.0.0.1:8545'),
})

async function debugApplicationStatus() {
  console.log('🔍 Debug: Checking application statuses...')
  console.log(`Employer: ${employerAccount.address}`)
  console.log(`Contract: ${CREDENTIAL_REGISTRY_ADDRESS}`)

  try {
    // Get all applications to check the status codes
    console.log('\n📋 Step 1: Getting all applications...')
    
    // Pending
    const pendingApps = await publicClient.readContract({
      address: CREDENTIAL_REGISTRY_ADDRESS,
      abi: CredentialRegistryABI,
      functionName: 'getPendingApplications',
      account: employerAccount.address,
    }) as any[]
    
    console.log(`Found ${pendingApps.length} pending applications`)
    
    // Verified
    const verifiedApps = await publicClient.readContract({
      address: CREDENTIAL_REGISTRY_ADDRESS,
      abi: CredentialRegistryABI,
      functionName: 'getVerifiedApplications',
      account: employerAccount.address,
    }) as any[]
    
    console.log(`Found ${verifiedApps.length} verified applications`)
    
    // Refuted
    const refutedApps = await publicClient.readContract({
      address: CREDENTIAL_REGISTRY_ADDRESS,
      abi: CredentialRegistryABI,
      functionName: 'getRefutedApplications',
      account: employerAccount.address,
    }) as any[]
    
    console.log(`Found ${refutedApps.length} refuted applications`)

    // Check specific application if exists
    const targetAppId = '0x1f8661b58d8b89f9299f8f17408ce1670af0c14189e9f4c44c4ed0659d2857df'
    
    console.log(`\n🔍 Step 2: Looking for application with ID: ${targetAppId}`)
    
    let foundApp: any = null
    let foundCategory = ''
    
    // Search in pending
    for (const app of pendingApps) {
      if (app.appId === targetAppId) {
        foundApp = app
        foundCategory = 'pending'
        break
      }
    }
    
    // Search in verified
    if (!foundApp) {
      for (const app of verifiedApps) {
        if (app.appId === targetAppId) {
          foundApp = app
          foundCategory = 'verified'
          break
        }
      }
    }
    
    // Search in refuted
    if (!foundApp) {
      for (const app of refutedApps) {
        if (app.appId === targetAppId) {
          foundApp = app
          foundCategory = 'refuted'
          break
        }
      }
    }
    
    if (!foundApp) {
      console.log(`❌ Application with ID ${targetAppId} not found in any category`)
    } else {
      console.log(`✅ Found application in ${foundCategory} category`)
      console.log(`\n🔎 Application details:`)
      console.log(`- Application ID: ${foundApp.appId}`)
      console.log(`- Applicant: ${foundApp.applicant}`)
      console.log(`- Name: ${foundApp.name}`)
      console.log(`- Status: ${foundApp.status} (undefined is normal for struct array returns)`)
      console.log(`- Application Status: ${foundApp.applicationStatus} (0=pending, 1=verified, 2=refuted)`)
      
      // Check if status is undefined but applicationStatus is defined
      if (foundApp.status === undefined && foundApp.applicationStatus !== undefined) {
        console.log(`\n⚠️ Status field is undefined but applicationStatus is ${foundApp.applicationStatus}`)
        console.log(`This indicates the contract returns status as applicationStatus`)
      }
      
      // Raw object inspection
      console.log(`\n🔬 Raw application object:`)
      // Handle BigInt serialization
      const safeStringify = (obj: any) => {
        return JSON.stringify(obj, (key, value) => 
          typeof value === 'bigint' ? value.toString() : value
        , 2)
      }
      console.log(safeStringify(foundApp))

      // Check credentials
      console.log(`\n🎓 Checking attached credentials...`)
      const credHashes = foundApp.creds || []
      console.log(`Found ${credHashes.length} attached credentials`)
      
      for (let i = 0; i < credHashes.length; i++) {
        const credHash = credHashes[i]
        console.log(`\nCredential ${i + 1}: ${credHash}`)
        
        try {
          // Check individual credential
          const isValid = await publicClient.readContract({
            address: CREDENTIAL_REGISTRY_ADDRESS,
            abi: CredentialRegistryABI,
            functionName: 'verifyCredential',
            args: [credHash],
          })
          console.log(`  - Individual verification: ${isValid}`)
          
          // Get credential details
          const credDetails = await publicClient.readContract({
            address: CREDENTIAL_REGISTRY_ADDRESS,
            abi: CredentialRegistryABI,
            functionName: 'getCredential',
            args: [credHash],
          }) as any
          
          console.log(`  - Issuer: ${credDetails.issuer}`)
          console.log(`  - Recipient: ${credDetails.recipient}`)
          console.log(`  - CID: ${credDetails.cid}`)
          console.log(`  - Is valid: ${credDetails.isValid}`)
          
          // Check if recipient matches application's applicant
          if (credDetails.recipient !== foundApp.applicant) {
            console.log(`  - ⚠️ WARNING: Credential recipient (${credDetails.recipient}) doesn't match applicant (${foundApp.applicant})`)
          }
        } catch (error) {
          console.log(`  - ❌ Error checking credential: ${error}`)
        }
      }
      
      // Test batch verification
      if (credHashes.length > 0) {
        console.log(`\n🔍 Testing batch verification...`)
        try {
          const batchResults = await publicClient.readContract({
            address: CREDENTIAL_REGISTRY_ADDRESS,
            abi: CredentialRegistryABI,
            functionName: 'batchVerifyCredentials',
            args: [credHashes],
          }) as boolean[]
          
          console.log(`Batch verification results: [${batchResults.join(', ')}]`)
          
          const hasInvalidCreds = batchResults.some(result => !result)
          console.log(`Has invalid credentials: ${hasInvalidCreds}`)
          
          if (hasInvalidCreds) {
            console.log('⚠️ This explains why approve becomes reject!')
            console.log('The smart contract automatically rejects if ANY credential is invalid.')
            
            // Find which credentials are invalid
            batchResults.forEach((result, index) => {
              if (!result) {
                console.log(`  - Credential ${index + 1} (${credHashes[index]}) is INVALID`)
              }
            })
          } else {
            console.log('✅ All credentials are valid - approval should work')
          }
        } catch (error) {
          console.log(`❌ Error in batch verification: ${error}`)
        }
      }
    }
    
    // Check all pending applications
    console.log(`\n📋 Step 3: Analyzing all pending applications...`)
    for (let i = 0; i < pendingApps.length; i++) {
      const app = pendingApps[i]
      console.log(`\nPending application ${i + 1}:`)
      console.log(`- ID: ${app.appId}`)
      console.log(`- Name: ${app.name}`)
      console.log(`- Status: ${app.status}`)
      console.log(`- Application Status: ${app.applicationStatus}`)
    }

  } catch (error) {
    console.error('❌ Debug failed:', error)
  }
}

debugApplicationStatus()
