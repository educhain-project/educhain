# Frontend Development Plan for Educhain

## Overview
This document outlines the detailed development plan for the Educhain frontend application. The frontend will be built using Next.js 15 with TypeScript, focusing on role-based access and wallet integration.

## Progress Tracking
- [ ] Phase 1: Core Setup & Infrastructure (Tasks 1-3)
- [ ] Phase 2: Core Layout & Wallet Integration (Tasks 4-6)
- [ ] Phase 3: Core Pages Structure (Tasks 7-8)
- [ ] Phase 4A: Admin Dashboard (Tasks 9-11)
- [ ] Phase 4B: Institution Dashboard (Tasks 12-15)
- [ ] Phase 4C: Student Dashboard (Tasks 16-18)
- [ ] Phase 4D: Verification/Employer Page (Tasks 19-21)
- [ ] Phase 5: File Handling & Utilities (Tasks 22-23)
- [ ] Phase 6: UI Components & Integration Prep (Tasks 24-26)
- [ ] Phase 7: Polish & Testing (Tasks 27-29)

---

## Phase 1: Core Setup & Infrastructure

### ✅ Task 1: Initialize Next.js project
- [ ] Create `frontend/` folder
- [ ] Run `npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir`
- [ ] Configure `next.config.js` with path aliases
- [ ] Setup basic folder structure:
  ```
  src/
  ├── components/
  ├── app/
  ├── hooks/
  ├── utils/
  ├── types/
  ├── mock/
  └── styles/
  ```

### ✅ Task 2: Install and configure dependencies
- [ ] Install ShadCN UI: `npx shadcn-ui@latest init`
- [ ] Install wagmi stack: `wagmi`, `viem@2.x`, `@tanstack/react-query`
- [ ] Install ConnectKit: `connectkit`
- [ ] Install utilities: `papa-parse`, `jspdf`
- [ ] Install IPFS: `@pinata/sdk` or `pinata-web3`
- [ ] Install types: `@types/papa-parse`, etc.
- [ ] Configure TailwindCSS and ShadCN components

### ✅ Task 3: Project structure and routing setup
- [ ] Create TypeScript interfaces in `types/`
- [ ] Setup Next.js App Router with route structure
- [ ] Create base layout components
- [ ] Configure path aliases in `tsconfig.json`

---

## Phase 2: Core Layout & Wallet Integration

### ✅ Task 4: ConnectKit wallet integration
- [ ] Configure wagmi with Base Sepolia testnet
- [ ] Setup ConnectKit providers in root layout
- [ ] Create custom wallet connection components
- [ ] Add wallet state management hooks
- [ ] Test MetaMask connection

### ✅ Task 5: Layout components
**Header component:**
- [ ] Logo/title "Educhain"
- [ ] Connect wallet button (when disconnected)
- [ ] Wallet address display (when connected)
- [ ] Navigation menu based on user role

**Footer component:**
- [ ] Copyright info
- [ ] Links (if needed)

**Layout wrapper:**
- [ ] Header/footer integration

### ✅ Task 6: Role-based routing system
- [ ] Create `useUserRole()` hook to determine role from wallet address
- [ ] Create mock role assignments for testing
- [ ] Setup route guards using Next.js middleware
- [ ] Create navigation logic:
  - Admin → Admin dashboard
  - Institution → Institution dashboard
  - Student → Student dashboard
  - Unknown wallet → Verification page
  - No wallet → Home page

---

## Phase 3: Core Pages Structure

### ✅ Task 7: Home page
**Connect Wallet section:**
- [ ] Large CTA button for wallet connection
- [ ] Brief explanation of the system

**Register as Institution button:**
- [ ] Redirect to registration page
- [ ] Visible when no wallet connected

**Use as Guest/Employer button:**
- [ ] Direct access to verification page

**Auto-redirect logic:**
- [ ] If wallet connected, redirect based on role
- [ ] Clean, professional landing design

### ✅ Task 8: Registration page
**Registration form:**
- [ ] Institution name (text input)
- [ ] Contact email (email input with validation)
- [ ] Website URL (URL input with validation)

**Document upload:**
- [ ] PDF upload component
- [ ] File validation (PDF only, size limits)
- [ ] Preview uploaded document name

**Form submission:**
- [ ] Validation before submit
- [ ] Mock submission (prepare for backend integration)
- [ ] Success/error feedback

---

## Phase 4A: Admin Dashboard

### ✅ Task 9: Admin dashboard structure
- [ ] Welcome message for admin
- [ ] Navigation tabs/sections
- [ ] Statistics overview (pending requests count)

### ✅ Task 10: Institution requests management
**Pending requests table:**
- [ ] Institution name, email, website
- [ ] Submitted date
- [ ] Document link/preview
- [ ] Actions: Approve/Reject buttons

**Search and filter:**
- [ ] Search by institution name
- [ ] Filter by status (pending/approved/rejected)

**Bulk actions:**
- [ ] Select multiple requests
- [ ] Bulk approve/reject

### ✅ Task 11: Registered institutions view
**Institutions table:**
- [ ] Institution details
- [ ] Registration date
- [ ] Status (active/inactive)
- [ ] View credentials issued by each institution

**Additional features:**
- [ ] Search functionality
- [ ] Institution details modal/page

---

## Phase 4B: Institution Dashboard

### ✅ Task 12: Institution dashboard structure
- [ ] Dashboard overview (total credentials issued, recent activity)
- [ ] Quick action buttons

### ✅ Task 13: Quick issue credential
**Single credential form:**
- [ ] Student name (text input)
- [ ] Student wallet address (address input with validation)
- [ ] Credential name/title (text input)
- [ ] Credential details (textarea)
- [ ] Issue date (date picker)
- [ ] Form validation and submission
- [ ] Success confirmation with credential preview

### ✅ Task 14: Batch issue credentials
**CSV upload section:**
- [ ] File upload component (CSV only)
- [ ] Template download link
- [ ] Upload instructions

**Data preview table:**
- [ ] Display parsed CSV data
- [ ] Editable cells for corrections
- [ ] Add/remove rows functionality
- [ ] Column validation (name, address, credential)

**Batch issue confirmation:**
- [ ] Review all credentials before issuing
- [ ] Progress indicator during batch processing
- [ ] Results summary (success/failed)

### ✅ Task 15: View issued credentials
**Credentials table:**
- [ ] Student name, credential name, issue date
- [ ] Status (issued/revoked)
- [ ] Actions: View, Download, Revoke

**Advanced search and filters:**
- [ ] Search by student name, credential name
- [ ] Filter by date range, status
- [ ] Sort by various columns

**Credential details modal:**
- [ ] Full credential information
- [ ] PDF preview/download
- [ ] Share link generation

---

## Phase 4C: Student Dashboard

### ✅ Task 16: Student dashboard structure
- [ ] Dashboard overview (total credentials earned, recent credentials)
- [ ] Quick access to share/download

### ✅ Task 17: View credentials
**Credentials grid/table:**
- [ ] Credential name, institution, issue date
- [ ] Credential status
- [ ] Thumbnail/preview image

**Search and filter:**
- [ ] Search by credential name, institution
- [ ] Filter by date, institution, type
- [ ] Sort options

### ✅ Task 18: Credential actions
**View credential details:**
- [ ] Full credential modal
- [ ] PDF preview
- [ ] Institution verification

**Share functionality:**
- [ ] Generate shareable verification links
- [ ] Copy to clipboard
- [ ] QR code generation
- [ ] Social sharing options

**Download functionality:**
- [ ] Download PDF credential
- [ ] Batch download selected credentials

---

## Phase 4D: Verification/Employer Page

### ✅ Task 19: Verification page structure
- [ ] Guest access design (no wallet required)
- [ ] Clear instructions
- [ ] Professional employer-focused UI

### ✅ Task 20: Quick verification
**Single verification form:**
- [ ] Verification link input
- [ ] Manual credential ID input
- [ ] Student wallet address input

**Verification results display:**
- [ ] Credential details
- [ ] Verification status (valid/invalid/expired)
- [ ] Institution information
- [ ] Verification timestamp

### ✅ Task 21: Batch verification
**CSV upload for batch verify:**
- [ ] Upload CSV with candidate info + verification links
- [ ] Template download
- [ ] Data preview table with editing

**Batch verification results:**
- [ ] Results table with verification status
- [ ] Export results to CSV
- [ ] Individual credential details
- [ ] Summary statistics

---

## Phase 5: File Handling & Utilities

### ✅ Task 22: CSV processing system
**Papa Parse integration:**
- [ ] CSV file reader with error handling
- [ ] Data type validation
- [ ] Header detection and mapping

**Editable data table:**
- [ ] In-line editing for all cells
- [ ] Add/remove rows
- [ ] Column validation
- [ ] Undo/redo functionality

**Data export:**
- [ ] Export modified data back to CSV
- [ ] Data formatting for smart contracts

### ✅ Task 23: PDF generation system
**Credential templates:**
- [ ] Professional certificate design
- [ ] Institution branding area
- [ ] QR code for verification
- [ ] Watermarks and security features

**PDF generation with jsPDF:**
- [ ] Generate from credential data
- [ ] Include verification QR codes
- [ ] Proper formatting and fonts

**Preview and download:**
- [ ] PDF preview in browser
- [ ] Download functionality
- [ ] Print-friendly formatting

---

## Phase 6: UI Components & Integration Prep

### ✅ Task 24: Reusable components
**Data tables with search/filter:**
- [ ] Generic table component
- [ ] Built-in search functionality
- [ ] Column sorting
- [ ] Pagination

**File upload components:**
- [ ] Drag-and-drop interface
- [ ] Progress indicators
- [ ] File validation
- [ ] Multiple file types support

**Modal dialogs and confirmations:**
- [ ] Confirmation dialogs
- [ ] Loading modals
- [ ] Error/success notifications

### ✅ Task 25: Smart contract integration preparation
**Contract interaction hooks:**
- [ ] `useCredentialRegistry()`
- [ ] `useInstitutionRegistry()`
- [ ] `useUserRegistry()`

**Transaction handling:**
- [ ] Transaction status tracking
- [ ] Error handling
- [ ] Gas estimation

**ABI interfaces and types:**
- [ ] TypeScript interfaces for contract calls
- [ ] Event listening setup

### ✅ Task 26: IPFS integration and utilities
**Pinata IPFS client setup:**
- [ ] Install Pinata SDK for client-side uploads
- [ ] Configure environment variables (NEXT_PUBLIC_PINATA_JWT)
- [ ] Create IPFS upload utility functions

**IPFS upload functions:**
- [ ] Direct client-side file upload to Pinata
- [ ] Progress tracking for uploads
- [ ] Error handling and retry logic
- [ ] IPFS hash generation and storage

**File handling utilities:**
- [ ] File validation and preprocessing
- [ ] Image/document optimization before upload
- [ ] IPFS URL generation and retrieval

---

## Phase 7: Polish & Testing

### ✅ Task 27: Form validations and error handling
**Comprehensive form validation:**
- [ ] Real-time validation
- [ ] Custom validation rules
- [ ] Error message display

**Global error handling:**
- [ ] Error boundaries
- [ ] Centralized error logging
- [ ] User-friendly error messages

**Loading states:**
- [ ] Skeleton loaders
- [ ] Progress indicators
- [ ] Async operation feedback

### ✅ Task 28: Responsive design
**Mobile-first approach:**
- [ ] Touch-friendly interfaces
- [ ] Responsive tables
- [ ] Mobile navigation

**Tablet and desktop optimization:**
- [ ] Multi-column layouts
- [ ] Sidebar navigation
- [ ] Keyboard shortcuts

**Cross-browser testing:**
- [ ] Chrome, Firefox, Safari, Edge
- [ ] Mobile browsers
- [ ] Wallet compatibility testing

### ✅ Task 29: Testing and refinements
**User flow testing:**
- [ ] Complete end-to-end testing
- [ ] Role switching scenarios
- [ ] Edge cases and error scenarios

**Performance optimization:**
- [ ] Bundle size optimization
- [ ] Lazy loading implementation
- [ ] Image optimization

**Final polish:**
- [ ] UI/UX improvements
- [ ] Animation and transitions
- [ ] Accessibility improvements

---

## Mock Data Strategy

For each phase, comprehensive mock data will be created:

- **Mock user roles**: Admin, Institution, Student addresses
- **Mock credentials**: Sample academic credentials
- **Mock institutions**: Universities and schools
- **Mock verification links**: Shareable verification URLs
- **Mock IPFS hashes**: Simulated document storage links
- **Contract response mocks**: Simulate smart contract responses

This allows complete frontend development and testing before integration with actual smart contracts and IPFS storage.

---

## Development Notes

- Use ShadCN default components and styling
- Focus on core functionality first
- Ensure responsive design from the start
- Test wallet integration thoroughly
- Keep components reusable and modular
- Implement proper error handling throughout
- Document any deviations from this plan