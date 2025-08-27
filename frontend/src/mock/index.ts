// Mock data for development and testing
import type { User } from '@/types'

export const mockUsers: User[] = [
  {
    address: '0xb607A500574fE29afb0d0681f1dC3E82f79f4877',
    role: 'admin',
    isConnected: false,
  },
  {
    address: '0x8335c2DE1Bb6d606C183D933C92c69BD363DC794',
    role: 'institution',
    isConnected: false,
  },
  {
    address: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
    role: 'student',
    isConnected: false,
  },
]
