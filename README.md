# EduChain - Blockchain-Based Educational Credential Verification System

EduChain is a decentralized platform that enables educational institutions to issue verifiable credentials, students to manage their academic records, and employers to verify applicant credentials through blockchain technology.

## 🚀 Features

- **Institution Management**: Admin approval system for educational institutions
- **Credential Issuance**: Institutions can issue and revoke digital credentials
- **Student Portal**: Students can view their credentials and apply to employers
- **Employer Verification**: Employers can verify student applications and credentials
- **IPFS Integration**: Decentralized storage for credential metadata
- **Web3 Wallet Integration**: ConnectKit integration for seamless wallet connections

## 🏗️ Architecture

```
educhain/
├── contract/          # Smart contracts (Hardhat 3)
│   ├── contracts/     # Solidity contracts
│   ├── test/         # Contract tests
│   ├── scripts/      # Deployment scripts
│   └── ignition/     # Hardhat Ignition modules
└── frontend/         # Next.js frontend application
    ├── src/app/      # App router pages
    ├── src/components/ # React components
    ├── src/hooks/    # Custom React hooks
    └── src/lib/      # Utility libraries
```

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **npm** or **pnpm**
- **Git**
- **MetaMask** or another Web3 wallet

### For Base Sepolia Deployment (Optional)

- ETH on Base Sepolia testnet
- Pinata account for IPFS (optional)
- Alchemy or Infura RPC URL

## 🛠️ Local Development Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd educhain
```

### 2. Install Dependencies

Install dependencies for both contract and frontend:

```bash
# Install contract dependencies
cd contract
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Environment Configuration

#### Contract Environment Variables

Create a `.env` file in the `contract/` directory:

```bash
# contract/.env

# For Local Development (Optional)
LOCAL_PRIVATE_KEY=your_local_private_key_here

# For Base Sepolia Deployment
SEPOLIA_PRIVATE_KEY=your_sepolia_private_key_here
SEPOLIA_RPC_URL=https://sepolia.base.org

# Admin addresses (comma-separated)
ADMIN_ADDRESSES=0xYourAdminAddress1,0xYourAdminAddress2
```

#### Frontend Environment Variables

Create a `.env.local` file in the `frontend/` directory:

```bash
# frontend/.env.local

# WalletConnect Project ID (get from https://cloud.walletconnect.com/)
NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID=your_wallet_connect_project_id

# Base Sepolia RPC URL
NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL=https://sepolia.base.org

# Pinata for IPFS
NEXT_PUBLIC_PINATA_JWT=your_pinata_jwt_token
NEXT_PUBLIC_PINATA_GATEWAY_URL=your_pinata_gateway_url
```

### 4. Start Local Blockchain (for Local Development)

In a new terminal, start the Hardhat local node:

```bash
cd contract
npx hardhat node
```

This will:

- Start a local blockchain on `http://127.0.0.1:8545`
- Create 20 test accounts with 10,000 ETH each
- Display the account addresses and private keys

### 5. Deploy Smart Contracts

#### For Local Development:

```bash
cd contract

# Compile contracts
npx hardhat compile

# Deploy to local network
npx hardhat ignition deploy ignition/modules/CredentialRegistry.ts --network localhost
```

**⚠️ Important for Local Development**: When using the local Hardhat node, remember to import one of the generated private keys into your wallet (MetaMask) to interact with the deployed contracts. The Hardhat node will display 20 test accounts with their private keys when it starts.

#### For Base Sepolia:

```bash
cd contract

# Set your private key (using hardhat-keystore)
npx hardhat keystore set SEPOLIA_PRIVATE_KEY

# Deploy to Base Sepolia
npx hardhat ignition deploy ignition/modules/CredentialRegistry.ts --network sepolia
```

Save the deployed contract address from the output!

### 6. Update Frontend Configuration

Update the contract address in your frontend configuration:

```typescript
// frontend/src/constants/index.ts
export const CONTRACT_ADDRESS = "0xYourDeployedContractAddress";
```

### 7. Start the Frontend

```bash
cd frontend
npm run dev
```

The application will be available at `http://localhost:3000`.

## 🧪 Testing

### Smart Contract Tests

```bash
cd contract

# Run all tests
npm test

# Run specific test suites
npx hardhat test nodejs  # Node.js tests
npx hardhat test sol     # Solidity tests
```

### Frontend Development

```bash
cd frontend

# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Lint code
npm run lint
```

## 🌐 Network Configuration

### Local Development

- **Network**: Hardhat Local Node
- **RPC URL**: `http://127.0.0.1:8545`
- **Chain ID**: `31337`

### Base Sepolia Testnet

- **Network**: Base Sepolia
- **RPC URL**: `https://sepolia.base.org`
- **Chain ID**: `84532`
- **Block Explorer**: `https://sepolia.basescan.org`

## 📖 User Roles & Workflows

### Admin Workflow

1. Connect wallet with admin privileges
2. Review pending institution applications
3. Approve or reject institutions
4. Monitor system activity

### Institution Workflow

1. Submit application for verification with metadata
2. Wait for admin approval
3. Once approved, issue credentials to students
4. Manage issued credentials (view/revoke)

### Student Workflow

1. Receive credentials from institutions
2. View credential portfolio
3. Apply to employers with selected credentials
4. Track application status

### Employer Workflow

1. Register as an employer
2. Receive applications from students
3. Verify credentials authentically
4. Accept or reject applications

## 🔧 Advanced Configuration

### Custom RPC Endpoints

To use custom RPC endpoints, update the configuration files:

**Hardhat Config** (`contract/hardhat.config.ts`):

```typescript
networks: {
  sepolia: {
    url: "https://your-custom-rpc-url",
    accounts: [configVariable("SEPOLIA_PRIVATE_KEY")],
  },
}
```

**Frontend Config** (`frontend/src/lib/wagmi.ts`):

```typescript
transports: {
  [baseSepolia.id]: http('https://your-custom-rpc-url'),
}
```

### IPFS Configuration

The application uses Pinata for IPFS storage. To configure:

1. Create a Pinata account at https://pinata.cloud
2. Generate API keys
3. Update environment variables
4. Update the Pinata configuration in `frontend/src/lib/pinata.ts`

## 🚨 Troubleshooting

### Common Issues

**1. Contract deployment fails:**

- Ensure you have sufficient ETH for gas fees
- Verify RPC URL is correct
- Check private key format

**2. Frontend can't connect to contracts:**

- Verify contract address is correct
- Ensure you're connected to the right network
- Check if MetaMask is connected

**3. IPFS uploads fail:**

- Verify Pinata JWT token
- Check network connectivity
- Ensure file size limits

**4. Wallet connection issues:**

- Verify WalletConnect Project ID
- Clear browser cache
- Try different wallet providers

### Reset Local Environment

To completely reset your local development environment:

```bash
# Stop all running processes
# Clear Hardhat cache
cd contract
rm -rf cache artifacts

# Restart local node
npx hardhat node

# Redeploy contracts
npx hardhat ignition deploy ignition/modules/CredentialRegistry.ts --network localhost
```

## 📝 Scripts & Commands

### Contract Scripts

```bash
# Compile contracts
npm run compile

# Run tests
npm run test

# Run specific test types
npm run test:node  # Node.js tests
npm run test:sol   # Solidity tests
```

### Frontend Scripts

```bash
# Development
npm run dev

# Production build
npm run build
npm run start

# Code quality
npm run lint
npm run format
```

## 🔗 Resources

- [Hardhat Documentation](https://hardhat.org/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [Wagmi Documentation](https://wagmi.sh)
- [ConnectKit Documentation](https://docs.family.co/connectkit)
- [Base Network Documentation](https://docs.base.org)
- [Pinata IPFS Documentation](https://docs.pinata.cloud)

---

**Happy Building! 🚀**
