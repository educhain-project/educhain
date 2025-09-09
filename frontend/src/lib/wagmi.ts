import { http, createConfig } from 'wagmi'
import { baseSepolia, localhost } from 'wagmi/chains'
import { getDefaultConfig } from 'connectkit'

export const config = createConfig(
  getDefaultConfig({
    // Your dApps chains
    chains: [localhost, baseSepolia],
    transports: {
      [localhost.id]: http('http://127.0.0.1:8545'),
      [baseSepolia.id]: http(
        process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL ||
          'https://sepolia.base.org'
      ),
    },
    walletConnectProjectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 'dummy-project-id',
    appName: 'EduChain',
  })
)
