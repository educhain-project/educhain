// scripts/seedApplicationsSimple.ts
import { config } from 'dotenv'
import { CredentialRegistryABI } from '../src/constants/abi'
import { createPublicClient, createWalletClient, http } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'

// Load environment variables from .env.local
config({ path: '.env.local' })

// Configuration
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

if (!CREDENTIAL_REGISTRY_ADDRESS) {
  console.error('❌ NEXT_PUBLIC_CONTRACT_ADDRESS not found in environment variables')
  process.exit(1)
}

// Use Hardhat's default accounts (these should match your deployed contract)
const ADMIN_PRIVATE_KEY = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80' as `0x${string}`
const INSTITUTION_PRIVATE_KEY = '0xdbda1821b80551c9d65939329250298aa3472ba22feea921c0cf5d620ea67b97' as `0x${string}`
const EMPLOYER_PRIVATE_KEY = '0xa267530f49f8280200edf313ee7af6b827f2a8bce2897751d06a843f644967b1' as `0x${string}`

// Student accounts (from Hardhat default accounts)
const STUDENT_PRIVATE_KEYS = [
  '0x689af8efa8c651a91ad287602527f3af2fe9f6501a7ac4b061667b5a93e037fd',
  '0xea6c44ac03bff858b476bba40716402b03e41b8e97e276d1baec7c37d42484a0',
  '0x8166f546bab6da521a8369cab06c5d2b9e46670292d85c875ee9ec20e84ffb61',
  '0xc526ee95bf44d8fc405a158bb884d9d1238d99f0612e9f33d006bb0789009aaa'
] as `0x${string}`[]

// Create accounts
const adminAccount = privateKeyToAccount(ADMIN_PRIVATE_KEY)
const institutionAccount = privateKeyToAccount(INSTITUTION_PRIVATE_KEY)
const employerAccount = privateKeyToAccount(EMPLOYER_PRIVATE_KEY)
const studentAccounts = STUDENT_PRIVATE_KEYS.map(pk => privateKeyToAccount(pk))

console.log('📋 Accounts being used:')
console.log(`Admin: ${adminAccount.address}`)
console.log(`Institution: ${institutionAccount.address}`) 
console.log(`Employer: ${employerAccount.address}`)
console.log(`Students: ${studentAccounts.map(s => s.address)}`)

// Create clients
const publicClient = createPublicClient({
  chain: CHAIN,
  transport: http(RPC_URL),
})

const createWalletClientForAccount = (account: any) => createWalletClient({
  account,
  chain: CHAIN,
  transport: http(RPC_URL),
})

async function seedApplicationsSimple() {
  console.log('🌱 Starting simplified application seeding...')
  console.log(`📍 Contract Address: ${CREDENTIAL_REGISTRY_ADDRESS}`)
  
  try {
    // Check if contract exists
    const bytecode = await publicClient.getBytecode({ address: CREDENTIAL_REGISTRY_ADDRESS })
    if (!bytecode) {
      console.error('❌ Contract not found at address. Please redeploy the contract.')
      return
    }

    
    const adminClient = createWalletClientForAccount(adminAccount)
    const institutionClient = createWalletClientForAccount(institutionAccount)
    const employerClient = createWalletClientForAccount(employerAccount)
    
    // Step 1: Check if institution is already approved

    try {
      const institutionRole = await publicClient.readContract({
        address: CREDENTIAL_REGISTRY_ADDRESS,
        abi: CredentialRegistryABI,
        functionName: 'getRole',
        args: [institutionAccount.address],
      })
      
      if (institutionRole !== 1) { // 1 = Institution role
        console.log('Setting up institution...')
        
        // Submit institution for verification
        const submitTx = await institutionClient.writeContract({
          address: CREDENTIAL_REGISTRY_ADDRESS,
          abi: CredentialRegistryABI,
          functionName: 'submitInstitutionForVerification',
          args: ['QmInstitutionData123'],
          account: institutionAccount,
        })
        await publicClient.waitForTransactionReceipt({ hash: submitTx })
        
        // Approve institution
        const approveTx = await adminClient.writeContract({
          address: CREDENTIAL_REGISTRY_ADDRESS,
          abi: CredentialRegistryABI,
          functionName: 'approveInstitution',
          args: [institutionAccount.address],
          account: adminAccount,
        })
        await publicClient.waitForTransactionReceipt({ hash: approveTx })
      }
    } catch (error) {
      console.log('Institution setup failed, continuing anyway...', error)
    }

    // Step 2: Register Employer

    try {
      const employerRole = await publicClient.readContract({
        address: CREDENTIAL_REGISTRY_ADDRESS,
        abi: CredentialRegistryABI,
        functionName: 'getRole',
        args: [employerAccount.address],
      })
      
      if (employerRole !== 4) { // 4 = Employer role
        const employerTx = await employerClient.writeContract({
          address: CREDENTIAL_REGISTRY_ADDRESS,
          abi: CredentialRegistryABI,
          functionName: 'registerEmployer',
          args: ['QmEmployerData123'],
          account: employerAccount,
        })
        await publicClient.waitForTransactionReceipt({ hash: employerTx })
        console.log('✅ Employer registered')
      } else {
        console.log('✅ Employer already registered')
      }
    } catch (error) {
      console.log('Employer registration failed:', error)
      return
    }

    // Step 3: Issue some simple credentials

    const credentialHashes: `0x${string}`[] = []
    
    const sampleCredentials = [
      { recipient: studentAccounts[0].address, cid: 'QmComputerScienceDegree', name: 'Computer Science Degree' },
      { recipient: studentAccounts[0].address, cid: 'QmWebDevCertificate', name: 'Web Development Certificate' },
      { recipient: studentAccounts[1].address, cid: 'QmDataScienceDegree', name: 'Data Science Degree' },
      { recipient: studentAccounts[1].address, cid: 'QmPythonCertificate', name: 'Python Certificate' },
      { recipient: studentAccounts[2].address, cid: 'QmBusinessDegree', name: 'Business Degree' },
      { recipient: studentAccounts[3].address, cid: 'QmEngineeringDegree', name: 'Engineering Degree' },
    ]
    
    for (let i = 0; i < sampleCredentials.length; i++) {
      const cred = sampleCredentials[i]
    
      try {
        const credTx = await institutionClient.writeContract({
          address: CREDENTIAL_REGISTRY_ADDRESS,
          abi: CredentialRegistryABI,
          functionName: 'issueCredential',
          args: [cred.recipient, cred.cid],
          account: institutionAccount,
        })
        

        const receipt = await publicClient.waitForTransactionReceipt({ hash: credTx })

        
        // Extract credential hash from logs with detailed logging
        let credHashFound = false
        for (let logIndex = 0; logIndex < receipt.logs.length; logIndex++) {
          const log = receipt.logs[logIndex]

          if (log.topics.length > 1) {
            const credHash = log.topics[1] as `0x${string}`
            credentialHashes.push(credHash)

            credHashFound = true
            break
          }
        }
        

        

        await new Promise(resolve => setTimeout(resolve, 1000))
      } catch (error) {

        console.error(error)

      }
    }
    const applications = [
      { 
        student: studentAccounts[0], 
        name: 'John Doe - Senior Developer',
        cid: 'QmJohnDoeResume123',
        credHashes: credentialHashes.slice(0, 2), // Should be John's 2 credentials
        expectedCredentials: ['Computer Science Degree', 'Web Development Certificate']
      },
      { 
        student: studentAccounts[1], 
        name: 'Jane Smith - Data Analyst',
        cid: 'QmJaneSmithResume456',
        credHashes: credentialHashes.slice(2, 4), // Should be Jane's 2 credentials
        expectedCredentials: ['Data Science Degree', 'Python Certificate']
      },
      { 
        student: studentAccounts[2], 
        name: 'Mike Johnson - Business Analyst',
        cid: 'QmMikeJohnsonResume789',
        credHashes: credentialHashes.slice(4, 5), // Should be Mike's 1 credential
        expectedCredentials: ['Business Degree']
      },
      { 
        student: studentAccounts[3], 
        name: 'Sarah Wilson - Frontend Developer',
        cid: 'QmSarahWilsonResumeABC',
        credHashes: credentialHashes.slice(5, 6), // Should be Sarah's 1 credential
        expectedCredentials: ['Engineering Degree']
      },
    ]

  

    const applicationIds: `0x${string}`[] = []
    
    for (let i = 0; i < applications.length; i++) {
      const app = applications[i]
      console.log(`\n📤 Submitting application ${i + 1}/${applications.length}: ${app.name}`)
      
      if (app.credHashes.length === 0) {
        console.log(`   - ⏭️ Skipping - no credentials assigned`)
        continue
      }
      
      try {
        const studentClient = createWalletClientForAccount(app.student)
        
        const appTx = await studentClient.writeContract({
          address: CREDENTIAL_REGISTRY_ADDRESS,
          abi: CredentialRegistryABI,
          functionName: 'submitApplication',
          args: [employerAccount.address, app.name, app.cid, app.credHashes],
          account: app.student,
        })
        

        const receipt = await publicClient.waitForTransactionReceipt({ hash: appTx })

        // Extract application ID from logs with detailed logging
        for (let logIndex = 0; logIndex < receipt.logs.length; logIndex++) {
          const log = receipt.logs[logIndex]

          
          // Since appId is not indexed, it's in the data field, not topics
          // We need to decode the data field to get the appId
          if (log.topics.length === 3 && log.data && log.data !== '0x') {
            try {
              // The data contains appId (bytes32) + status (uint8)
              // appId is the first 32 bytes (64 hex chars) after 0x
              const appId = ('0x' + log.data.slice(2, 66)) as `0x${string}`
              applicationIds.push(appId)

              break
            } catch (error) {
              console.log(`   - ❌ Failed to extract appId from data: ${error}`)
            }
          }
        }

        console.log(`✅ Application submitted successfully: ${app.name}`)
        await new Promise(resolve => setTimeout(resolve, 1000))
      } catch (error) {
        console.log(`❌ Failed to submit application for ${app.name}:`)
        console.error(error)
      }
    }
    

  } catch (error) {
    console.error('❌ Error during seeding:', error)
    throw error
  }
}

// Run the seeding
if (require.main === module) {
  seedApplicationsSimple()
    .then(() => {
      console.log('✅ Seeding process completed')
      process.exit(0)
    })
    .catch((error) => {
      console.error('❌ Seeding failed:', error)
      process.exit(1)
    })
}

export { seedApplicationsSimple }
