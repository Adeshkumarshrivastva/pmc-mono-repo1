import path from 'node:path'
import { fileURLToPath } from 'url'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import {
  HTMLConverterFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import { s3Storage } from '@payloadcms/storage-s3'
import { Users } from './collections/users'
import { Media } from './collections/media'
import { Age } from './collections/age'
import { Gender } from './collections/gender'
import { QuestionCategory } from './collections/question-category'
import { Question } from './collections/question'
import { Grade } from './collections/grade'
import { Score } from './collections/score'
import { Tasks } from './collections/tasks'
import { DailyUpdates } from './collections/daily-updates'
import { Home } from './globals/home'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
  },
  // The landing page's own Payload CMS lives on the same domain and uses the
  // default 'payload' prefix — without this the two admin logins overwrite
  // each other's `payload-token` cookie.
  cookiePrefix: 'payload-ambassador',
  collections: [
    Users,
    Media,
    Age,
    Gender,
    QuestionCategory,
    Question,
    Grade,
    Score,
    Tasks,
    DailyUpdates,
  ],
  globals: [Home],
  editor: lexicalEditor({
    features: ({ defaultFeatures }) => [
      ...defaultFeatures,
      HTMLConverterFeature({}),
    ],
  }),
  plugins: [
    s3Storage({
      collections: {
        media: true,
      },
      bucket: process.env.S3_BUCKET!,
      config: {
        credentials: {
          accessKeyId: process.env.S3_AWS_ACCESS_KEY_ID!,
          secretAccessKey: process.env.S3_AWS_SECRET_ACCESS_KEY!,
        },
        region: 'ap-south-1',
      },
    }),
  ],
  secret: process.env.PAYLOAD_SECRET!,
  typescript: {
    outputFile: path.resolve(dirname, 'types.ts'),
  },
  db: mongooseAdapter({
    url: process.env.DATABASE_URL!,
  }),
})
