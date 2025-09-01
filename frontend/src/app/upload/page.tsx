'use client'

import { useState, useRef } from 'react'
import { pinata } from '@/utils/config'
import { Button } from '@/components/ui/button'

export default function UploadPage() {
  const [file, setFile] = useState<File>()
  const [uploading, setUploading] = useState(false)
  const [cid, setCid] = useState<string>('')
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleButtonClick = () => {
    inputRef.current?.click() // Opens the hidden file picker
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0])
    }
  }

  const uploadFile = async () => {
    if (!file) {
      alert('No file selected')
      return
    }

    try {
      setUploading(true)
      const urlRequest = await fetch('/api/url') // Fetches the temporary upload URL
      const urlResponse = await urlRequest.json()
      const upload = await pinata.upload.public.file(file).url(urlResponse.url)
      // Assume upload returns an object with a 'cid' property

      // If you want to use the uploaded CID, you can get it from the upload response
      // Example: const uploadedCid = upload?.cid || upload?.IpfsHash || null;
      // For now, just log upload and let user enter CID manually
      console.log(upload)

      console.log(upload)
    } catch (e) {
      console.log(e)
      alert('Trouble uploading file')
    } finally {
      setUploading(false)
    }
  }

  return (
    <main className="w-full min-h-screen flex flex-col justify-center items-center gap-4">
      {/* Hidden input */}
      <input
        ref={inputRef}
        type="file"
        onChange={handleChange}
        className="hidden"
      />

      {/* Button to open file picker */}
      <Button type="button" onClick={handleButtonClick}>
        {file ? `Selected: ${file.name}` : 'Choose File'}
      </Button>

      {/* Upload button */}
      <Button type="button" disabled={uploading || !file} onClick={uploadFile}>
        {uploading ? 'Uploading...' : 'Upload'}
      </Button>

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
