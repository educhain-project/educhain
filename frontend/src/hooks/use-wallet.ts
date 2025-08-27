'use client'

import { useAccount, useConnect, useDisconnect, useChainId, useSwitchChain } from 'wagmi'
import { baseSepolia } from 'wagmi/chains'
import { useMemo } from 'react'

export function useWallet() {
  const { address, isConnected, isConnecting, isReconnecting } = useAccount()
  const { connect, connectors, error: connectError } = useConnect()
  const { disconnect } = useDisconnect()
  const chainId = useChainId()
  const { switchChain } = useSwitchChain()

  const isCorrectChain = chainId === baseSepolia.id
  const isLoading = isConnecting || isReconnecting

  const switchToBaseSepolia = () => {
    if (!isCorrectChain) {
      switchChain({ chainId: baseSepolia.id })
    }
  }

  const walletInfo = useMemo(() => {
    if (!address) return null
    
    return {
      address,
      shortAddress: `${address.slice(0, 6)}...${address.slice(-4)}`,
      chainId,
      isCorrectChain,
    }
  }, [address, chainId, isCorrectChain])

  return {
    // Connection state
    address,
    isConnected,
    isConnecting,
    isReconnecting,
    isLoading,
    
    // Chain info
    chainId,
    isCorrectChain,
    
    // Actions
    connect,
    disconnect,
    switchChain: switchToBaseSepolia,
    
    // Data
    walletInfo,
    connectors,
    connectError,
  }
}