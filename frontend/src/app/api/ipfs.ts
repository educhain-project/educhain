// In your new file: src/lib/ipfs.ts (or add to an existing lib file)

import { pinata } from '@/lib/pinata'

// This function encapsulates the logic for uploading a file to Pinata.
// It takes a File object as input and returns the IPFS CID as a string.
export async function uploadFileToIPFS(file: File): Promise<string> {
  try {
    // Get signed upload URL
    const urlRequest = await fetch('/api/url');
    if (!urlRequest.ok) {
      throw new Error(`Failed to get upload URL: ${urlRequest.statusText}`);
    }
    const urlResponse = await urlRequest.json();
    
    // Upload file using Pinata SDK with signed URL
    const upload = await pinata.upload.public.file(file).url(urlResponse.url);
    
    // Extract CID from upload response
    const cid = upload?.cid;
    if (!cid) {
      throw new Error('Failed to get CID from upload response');
    }
    return cid;
  } catch (error) {
    throw error;
  }
}

export async function uploadJSONToIPFS(data: unknown): Promise<string> {
  try {
    const jsonBlob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    
    const file = new File([jsonBlob], 'data.json', {
      type: 'application/json',
    });

    const cid = await uploadFileToIPFS(file);
    
    return cid;
  } catch (error) {
    throw error;
  }
}

// Function to unpin files when transaction is cancelled
export async function unpinFileFromIPFS(cid: string): Promise<boolean> {
  try {
    const response = await fetch('/api/unpin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ cid }),
    });
  
    if (response.ok) {
      return true;
    } else {
      return false;
    }
  } catch (error) {
    return false;
  }
}
