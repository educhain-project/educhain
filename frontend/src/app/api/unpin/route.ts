import { NextRequest, NextResponse } from 'next/server';

// Function to unpin (delete) a file from Pinata
export async function unpinFileFromIPFS(cid: string): Promise<boolean> {
  try {

    
    // Use the direct Pinata REST API for unpinning
    const response = await fetch(`https://api.pinata.cloud/pinning/unpin/${cid}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${process.env.PINATA_JWT}`,
      },
    });

    if (response.ok) {
      return true;
    } else {
      return false;
    }
  } catch {

    return false;
  }
}

// API endpoint for unpinning files
export async function POST(request: NextRequest) {
  try {

    const { cid } = await request.json();

    
    if (!cid) {
      return NextResponse.json({ error: 'CID is required' }, { status: 400 });
    }

    const success = await unpinFileFromIPFS(cid);

    
    if (success) {
      return NextResponse.json({ message: 'File unpinned successfully' });
    } else {
      return NextResponse.json({ error: 'Failed to unpin file' }, { status: 500 });
    }
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
