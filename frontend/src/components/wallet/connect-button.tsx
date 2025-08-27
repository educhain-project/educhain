'use client'

import { ConnectKitButton } from 'connectkit'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ConnectButtonProps {
  className?: string
  variant?: 'default' | 'outline' | 'ghost'
  size?: 'sm' | 'default' | 'lg'
}

export function ConnectButton({
  className,
  variant = 'default',
  size = 'default',
}: ConnectButtonProps) {
  return (
    <ConnectKitButton.Custom>
      {({ isConnected, isConnecting, show, address, ensName }) => {
        const displayName =
          ensName ?? address?.slice(0, 6) + '...' + address?.slice(-4)

        if (isConnected && address) {
          return (
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size={size}
                onClick={show}
                className={cn('flex items-center space-x-2', className)}
              >
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>{displayName}</span>
              </Button>
            </div>
          )
        }

        return (
          <Button
            variant={variant}
            size={size}
            onClick={show}
            disabled={isConnecting}
            className={cn(
              'transition-all duration-300 bg-blue-600 hover:bg-blue-700',
              isConnecting && 'opacity-50',
              className
            )}
          >
            {isConnecting ? 'Connecting...' : 'Connect Wallet'}
          </Button>
        )
      }}
    </ConnectKitButton.Custom>
  )
}
