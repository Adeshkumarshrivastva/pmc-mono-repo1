import crypto from 'crypto'
import { NextResponse } from 'next/server'
import invariant from 'tiny-invariant'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'

const s3 = new S3Client({
  credentials: {
    accessKeyId: process.env.S3_AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.S3_AWS_SECRET_ACCESS_KEY || '',
  },
  region: process.env.S3_REGION || 'ap-south-1',
})

const MAX_FILE_SIZE = 10 * 1024 * 1024

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const file = formData.get('file')
    if (!file) {
      throw new Error('No file found in request')
    }
    invariant(isFile(file), 'Invalid file type')
    const fileBuffer = Buffer.from(await file.arrayBuffer())

    if (fileBuffer.length > MAX_FILE_SIZE) {
      throw new Error('File is too large')
    }

    const fileName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${file.name}`
    const bucketName = process.env.S3_BUCKET || ''
    const params = {
      Bucket: bucketName,
      Key: fileName,
      Body: fileBuffer,
      ContentType: file.type,
    }
    const command = new PutObjectCommand(params)
    await s3.send(command)
    
    // Build the S3 URL
    const region = process.env.S3_REGION || 'ap-south-1'
    const url = `https://${bucketName}.s3.${region}.amazonaws.com/${fileName}`
    
    return NextResponse.json({
      fileName,
      bucket: bucketName,
      mimeType: file.type,
      url,
    })
  } catch (error) {
    console.error('Upload error:', error)
    const errorMessage =
      error instanceof Error ? error.message : 'Something went wrong'
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function isFile(file: any): file is File {
  if (
    typeof file.arrayBuffer === 'function' &&
    typeof file.type === 'string' &&
    typeof file.size === 'number' &&
    typeof file.name === 'string'
  ) {
    return true
  }
  return false
}
