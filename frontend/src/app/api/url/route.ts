import { NextResponse } from 'next/server'
import { pinata } from '@/lib/pinata'

export const dynamic = 'force-dynamic'

export async function GET() {
  // If you're going to use auth you'll want to verify here
  try {
    const url = await pinata.upload.public.createSignedURL({
      expires: 30, // The only required param
    })
    return NextResponse.json({ url: url }, { status: 200 }) // Returns the signed upload URL
  } catch {
    return NextResponse.json(
      { error: 'Failed to generate upload URL' },
      { status: 500 }
    )
  }
}
