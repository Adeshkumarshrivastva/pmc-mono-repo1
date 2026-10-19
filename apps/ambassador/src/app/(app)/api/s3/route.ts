import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3'
import { NextResponse } from 'next/server'
import { Readable } from 'stream'

const s3 = new S3Client({
  credentials: {
    accessKeyId: process.env.S3_AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.S3_AWS_SECRET_ACCESS_KEY || '',
  },
  region: process.env.S3_REGION || 'ap-south-1',
})

const ALLOWED_BUCKETS = new Set([process.env.S3_BUCKET].filter(Boolean))

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const bucket = searchParams.get('bucket')
  const key = searchParams.get('key')

  if (!bucket || !key) {
    return NextResponse.json({ error: 'Missing bucket or key' }, { status: 400 })
  }

  if (!ALLOWED_BUCKETS.has(bucket)) {
    return NextResponse.json({ error: 'Bucket not allowed' }, { status: 403 })
  }

  try {
    const command = new GetObjectCommand({ Bucket: bucket, Key: key })
    const response = await s3.send(command)

    const contentType = response.ContentType || 'application/octet-stream'
    const body = response.Body

    if (!body) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }

    const nodeStream = body as unknown as Readable
    const webStream = new ReadableStream({
      start(controller) {
        nodeStream.on('data', (chunk: Buffer) => controller.enqueue(chunk))
        nodeStream.on('end', () => controller.close())
        nodeStream.on('error', (err) => controller.error(err))
      },
    })

    return new NextResponse(webStream, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch (error) {
    console.error('S3 proxy error:', error)
    return NextResponse.json({ error: 'Failed to fetch file' }, { status: 500 })
  }
}
