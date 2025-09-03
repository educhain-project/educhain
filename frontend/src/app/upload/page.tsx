'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { pinata } from '@/lib/pinata'

export default function UploadPage() {
  const [cid, setCid] = useState<string>('')
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null)

  return (
    <main className="w-full min-h-screen flex flex-col justify-center items-center gap-4">
      {/* Input for CID and button to convert/download */}
      <div className="flex flex-col items-center gap-2 w-full max-w-xs">
        <input
          type="text"
          placeholder="Enter CID to download"
          value={cid}
          onChange={(e) => setCid(e.target.value)}
          className="border rounded px-2 py-1 w-full"
        />
        <Button
          type="button"
          disabled={!cid}
          onClick={async () => {
            try {
              const url = await pinata.gateways.public.convert(cid)
              setDownloadUrl(url)
              window.open(url, '_blank')
            } catch (e) {
              alert('Failed to convert CID')
            }
          }}
        >
          Download by CID
        </Button>
      </div>

      {downloadUrl && (
        <p className="text-xs text-gray-500">
          PDF ready:{' '}
          <a href={downloadUrl} target="_blank" rel="noopener noreferrer">
            {downloadUrl}
          </a>
        </p>
      )}
    </main>
  )
}
