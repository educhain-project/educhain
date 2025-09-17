# 🎓 EduChain - Decentralized Educational Credential Management System

**EduChain** is a comprehensive blockchain-based platform for managing educational credentials, institution verification, and student applications. Built on Ethereum with a modern React frontend, it provides a secure, transparent, and decentralized solution for educational credential verification.

## 🌟 Features

### 🏛️ **Institution Management**
- **Institution Registration**: Educational institutions can register and submit verification requests
- **Admin Approval System**: Administrators can approve or reject institution verification requests
- **Role-Based Access Control**: Different permission levels for institutions, employers, students, and admins

### 🎯 **Credential System**
- **Digital Credential Issuance**: Verified institutions can issue blockchain-based credentials
- **IPFS Document Storage**: Credential documents stored on IPFS for decentralized access
- **Batch Operations**: Support for issuing multiple credentials simultaneously
- **Credential Verification**: Public verification system for credential authenticity
- **Revocation System**: Institutions can revoke credentials when necessary

### 💼 **Application Management**
- **Student Applications**: Students can submit applications to employers with their credentials
- **Employer Verification**: Employers can verify and approve/reject applications
- **Application Tracking**: Complete application lifecycle management
- **Credential Validation**: Automatic validation of submitted credentials

### 🔐 **Security & Access Control**
- **Smart Contract Security**: Comprehensive role-based access control
- **Event Logging**: All major actions logged as blockchain events
- **Data Integrity**: Immutable credential records on blockchain
- **Decentralized Storage**: IPFS integration for document storage

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │  Smart Contract │    │      IPFS       │
│   (Next.js)     │◄──►│ CredentialRegistry│◄──►│   Document      │
│   React + Wagmi │    │   (Solidity)    │    │   Storage       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
        ▲                        ▲                        ▲
        │                        │                        │
        ▼                        ▼                        ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Wallet        │    │   Ethereum      │    │   Metadata      │
│ (MetaMask, etc) │    │   Network       │    │   Storage       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🛠️ Technology Stack

### **Backend (Smart Contract)**
- **Solidity ^0.8.0** - Smart contract development
- **Hardhat 3.0.2** - Development framework
- **Viem 2.36.0** - Ethereum interaction library
- **TypeScript 5.8.0** - Type-safe development

### **Frontend**
- **Next.js 15.5.2** - React framework
- **React 19.0.0** - UI library
- **Wagmi 2.14.5** - React hooks for Ethereum
- **Viem 2.36.0** - Ethereum client
- **Tailwind CSS** - Styling framework
- **Radix UI** - Accessible UI components
- **React Hook Form 7.55.3** - Form handling
- **Tanstack Query 5.85.5** - Data fetching
- **ConnectKit 1.9.1** - Wallet connection

### **Storage & Infrastructure**
- **IPFS/Pinata** - Decentralized file storage
- **Ethereum** - Blockchain network
- **MetaMask** - Wallet integration

## 📋 Prerequisites

Before running the project, make sure you have:

- **Node.js** (v18 or higher) - [Download here](https://nodejs.org/)
- **npm** or **yarn** - Package manager
- **Git** - Version control
- **MetaMask** - Browser wallet extension

## 🚀 Quick Start

### 1. **Clone the Repository**
```bash
git clone https://github.com/your-username/educhain.git
cd educhain
```

### 2. **Install Dependencies**

**Install Contract Dependencies:**
```bash
cd contract
npm install
```

**Install Frontend Dependencies:**
```bash
cd ../frontend
npm install
```

### 3. **Start Local Blockchain**

Open a terminal and run:
```bash
cd contract
npx hardhat node
```

**Expected output:**
```
Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/

Accounts
========
Account #0: 0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266 (10000 ETH)
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

Account #1: 0x70997970c51812dc3a010c7d01b50e0d17dc79c8 (10000 ETH)
...
```

### 4. **Deploy Smart Contract**

Open a **new terminal** and run:
```bash
cd contract
npx hardhat ignition deploy ignition/modules/CredentialRegistry.ts --network localhost
```

**Expected output:**
```
✔ Confirm deploy to network localhost (31337)? … yes
Hardhat Ignition 🚀

Deploying [ CredentialRegistry ]

Batch #1
  Executed CredentialRegistry#CredentialRegistry

[ CredentialRegistry ] successfully deployed 🚀

Deployed Addresses

CredentialRegistry#CredentialRegistry - 0x5FbDB2315678afecb367f032d93F642f64180aa3
```

### 5. **Configure Frontend Environment**

Copy the **Contract Address** from the deployment output and create environment file:

```bash
cd ../frontend
cp .env.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
NEXT_PUBLIC_IPFS_GATEWAY=https://gateway.pinata.cloud/ipfs/
PINATA_JWT=your_pinata_jwt_token
```

### 6. **Start Frontend Application**

```bash
cd frontend
npm run dev
```

The application will be available at: **http://localhost:3000**

### 7. **Configure MetaMask**

1. **Add Local Network**:
   - Network Name: `Localhost 8545`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency Symbol: `ETH`

2. **Import Admin Account**:
   - Private Key: `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`
   - This account has admin privileges in the system

## 🧪 Running Tests

### **Run All Tests**
```bash
cd contract
npx hardhat test
```

### **Run Specific Test Files**
```bash
# Institution management tests
npx hardhat test test/institution-lists.ts

# Credential issuance tests  
npx hardhat test test/issue-cred.ts

# Application management tests
npx hardhat test test/get-application.ts

# Comprehensive auth tests
npx hardhat test test/auth.ts

# Verification tests
npx hardhat test test/verify-application.ts

# Credential verification tests
npx hardhat test test/verify-cred.ts

# Student role tests
npx hardhat test test/student-role.ts
```

### **Run Tests with Different Environments**
```bash
# Node.js test runner
npm run test:node

# Solidity test runner  
npm run test:sol

# Default test runner
npm run test
```

### **Test Coverage Summary**

The project has **100% function coverage** across all smart contract functions:

- ✅ **23/23 Functions Covered**
- ✅ **Institution Management** - Registration, approval, rejection
- ✅ **Credential Operations** - Issuance, verification, revocation
- ✅ **Application Workflow** - Submission, verification, tracking
- ✅ **Access Control** - Role-based permissions
- ✅ **View Functions** - Data retrieval and validation

## 📁 Project Structure

```
educhain/
├── contract/                        # Smart contract code
│   ├── contracts/
│   │   └── CredentialRegistry.sol   # Main smart contract
│   ├── test/                        # Comprehensive test suite
│   │   ├── auth.ts                  # Authentication & authorization tests
│   │   ├── get-application.ts       # Application retrieval tests
│   │   ├── institution-lists.ts     # Institution management tests
│   │   ├── issue-cred.ts           # Credential issuance tests
│   │   ├── student-role.ts         # Student role tests
│   │   ├── verify-application.ts   # Application verification tests
│   │   └── verify-cred.ts          # Credential verification tests
│   ├── ignition/
│   │   └── modules/
│   │       └── CredentialRegistry.ts # Deployment script
│   ├── hardhat.config.ts           # Hardhat configuration
│   └── package.json                # Contract dependencies
├── frontend/                        # React frontend application
│   ├── src/
│   │   ├── app/                     # Next.js app directory
│   │   │   ├── admin/              # Admin dashboard
│   │   │   ├── institution/        # Institution portal
│   │   │   ├── register/           # Registration pages
│   │   │   ├── student/            # Student interface
│   │   │   └── verify/             # Verification pages
│   │   ├── components/             # Reusable UI components
│   │   │   ├── layout/             # Layout components
│   │   │   ├── navigation/         # Navigation components
│   │   │   ├── ui/                 # Base UI components
│   │   │   └── wallet/             # Wallet components
│   │   ├── hooks/                  # Custom React hooks
│   │   ├── lib/                    # Utility libraries
│   │   ├── mock/                   # Mock data
│   │   └── types/                  # TypeScript definitions
│   ├── public/                     # Static assets
│   └── package.json                # Frontend dependencies
└── README.md                       # Project documentation
```

## 🎯 Usage Guide

### **For Administrators**
1. Navigate to `/admin`
2. Connect with admin wallet (private key provided above)
3. **Approve/Reject Institutions**: Review pending institution applications
4. **Manage System**: Monitor overall system health

### **For Institutions**
1. Navigate to `/institution`
2. **Register Institution**: Submit verification request with IPFS document
3. **Issue Credentials**: Create blockchain-based credentials for students
4. **Manage Credentials**: View issued credentials and revoke if necessary

### **For Employers**
1. Navigate to `/register` to register as employer
2. **Register as Employer**: Submit registration with company information
3. **Review Applications**: Evaluate student applications with credentials
4. **Verify Credentials**: Validate authenticity of submitted credentials

### **For Students**
1. Navigate to `/student`
2. **View Credentials**: See all issued credentials
3. **Submit Applications**: Apply to employers with credential portfolio
4. **Track Applications**: Monitor application status and responses

## 🔧 Development

### **Smart Contract Development**

**Compile Contracts:**
```bash
cd contract
npx hardhat compile
```

**Deploy to Different Networks:**
```bash
# Local deployment
npx hardhat ignition deploy ignition/modules/CredentialRegistry.ts --network localhost

# Testnet deployment (configure network in hardhat.config.ts)
npx hardhat ignition deploy ignition/modules/CredentialRegistry.ts --network sepolia
```

**Verify Contract:**
```bash
npx hardhat verify --network sepolia DEPLOYED_CONTRACT_ADDRESS
```

### **Frontend Development**

**Development Server:**
```bash
cd frontend
npm run dev
```

**Build for Production:**
```bash
npm run build
npm start
```

**Linting:**
```bash
npm run lint
```

**Formatting:**
```bash
npm run format
```

**Seed Data (Development):**
```bash
npm run seed
```

## 🔍 Smart Contract Functions

### **Institution Management**
- `submitInstitutionForVerification(cid)` - Submit institution for admin approval
- `approveInstitution(address)` - Admin approves pending institution
- `rejectInstitution(address)` - Admin rejects institution
- `getPendingInstitutions()` - Get list of pending institutions
- `getVerifiedInstitutions()` - Get list of approved institutions

### **Credential Operations**
- `issueCredential(recipient, cid)` - Issue single credential
- `batchIssueCredentials(recipients[], cids[])` - Issue multiple credentials
- `revokeCredential(credHash)` - Revoke existing credential
- `verifyCredential(credHash)` - Check credential validity
- `batchVerifyCredentials(credHashes[])` - Verify multiple credentials
- `getCredential(credHash)` - Get credential details

### **Application Management**
- `submitApplication(employer, name, credIds[], cid)` - Submit student application
- `verifyApplication(appId)` - Employer verifies application
- `refuteApplication(appId)` - Employer refutes application
- `getPendingApplications()` - Get employer's pending applications
- `getVerifiedApplications()` - Get employer's approved applications
- `getRefutedApplications()` - Get employer's rejected applications
- `getStudentApplications()` - Get student's applications

### **Utility Functions**
- `registerEmployer(cid)` - Register as employer
- `getRole(address)` - Get user's role
- `getEmployers()` - Get list of registered employers
- `getEmployerInfo(address)` - Get employer information
- `getStudentCredentials()` - Get student's credentials
- `getInstitutionCredentials()` - Get institution's issued credentials

## 🔐 Security Considerations

- **Role-Based Access Control**: Functions restricted by user roles
- **Input Validation**: All inputs validated for security
- **Event Logging**: Important actions logged as events
- **Credential Integrity**: Immutable records on blockchain
- **IPFS Security**: Documents stored on decentralized network
- **Access Modifiers**: Proper function access control with modifiers

## 🐛 Troubleshooting

### **Common Issues**

**MetaMask Connection Issues:**
- Ensure you're on the correct network (localhost:8545)
- Check that the contract address is correct in `.env.local`
- Reset MetaMask account if needed

**Contract Deployment Fails:**
- Make sure Hardhat node is running
- Check that you have sufficient ETH in the deploying account
- Verify network configuration in `hardhat.config.ts`

**Frontend Build Issues:**
- Clear Next.js cache: `rm -rf .next`
- Reinstall dependencies: `rm -rf node_modules && npm install`
- Check environment variables in `.env.local`

**Test Failures:**
- Ensure you're using the correct Node.js version (18+)
- Run `npx hardhat clean` and recompile
- Check for proper test setup and mock data

## 🤝 Contributing

1. **Fork the repository**
2. **Create feature branch**: `git checkout -b feature/amazing-feature`
3. **Commit changes**: `git commit -m 'Add amazing feature'`
4. **Push to branch**: `git push origin feature/amazing-feature`
5. **Open Pull Request**

### **Development Workflow**
- Follow TypeScript and Solidity best practices
- Write comprehensive tests for new features
- Update documentation for any API changes
- Ensure all tests pass before submitting PR

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **OpenZeppelin** - Smart contract security patterns
- **Hardhat** - Development framework
- **Viem & Wagmi** - Ethereum integration
- **Next.js** - React framework
- **IPFS/Pinata** - Decentralized storage
- **Radix UI** - Accessible UI components

**Built with ❤️ by the EduChain Team**

*Empowering education through blockchain technology* 🚀
