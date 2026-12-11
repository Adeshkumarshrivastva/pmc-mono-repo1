import path from 'path'
import { fileURLToPath } from 'url'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { payloadCloudPlugin } from '@payloadcms/payload-cloud'
import { lexicalEditor, TextStateFeature } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import { s3Storage } from '@payloadcms/storage-s3'
import { importExportPlugin } from '@payloadcms/plugin-import-export'
import { env } from '@/env'
import { Home } from './globals/home'
import { DeepTms } from './globals/deep-tms'
import { ContactUs } from './globals/contact-us'
import { Blog } from './collections/blog'
import { Experts } from './collections/experts'
import { AboutUs } from './globals/about-us'
import { TeamMembers } from './collections/team-members'
import { Users } from './collections/users'
import { Media } from './collections/media'
import { Testimonial } from './collections/testimonial'
import { OurServices } from './globals/our-services'
import { Services } from './collections/services'
import { Leads } from './collections/leads'
import { Appointments } from './collections/appointments'
import { OurBlogs } from './globals/our-blogs'
import { PrivacyPolicy } from './globals/privacy-policy'
import { TermsAndConditions } from './globals/terms-and-conditions'
import { Webinars } from './collections/webinars'
import { Quiz } from './collections/quiz'
import { QuizPage } from './globals/quiz'
import { Internships } from './collections/internships'
import { Footer } from './globals/footer'
import { Academy } from './globals/academy'
import { Franchise } from './globals/franchise'
import { FranchiseRequest } from './collections/franchise'
import { PopupNotifications } from './collections/popup-notifications'
import { Souvenir } from './collections/souvenir'
import { Reviews } from './collections/reviews'
import { Offers } from './collections/offers'
import { News } from './collections/news'
import { SocialMedia } from './collections/social-media'
import { Events } from './globals/events'
import { ReturnPolicy } from './globals/return-policy'
import { OutingPage } from './globals/outing-page'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [
    Users,
    Media,
    Blog,
    Experts,
    TeamMembers,
    Testimonial,
    Services,
    Leads,
    Appointments,
    Webinars,
    Quiz,
    Internships,
    FranchiseRequest,
    PopupNotifications,
    Souvenir,
    Offers,
    News,
    SocialMedia,
    Reviews,
  ],
  globals: [
    Home,
    DeepTms,
    OurServices,
    ContactUs,
    AboutUs,
    PrivacyPolicy,
    TermsAndConditions,
    OurBlogs,
    QuizPage,
    Footer,
    Academy,
    Franchise,
    Events,
    ReturnPolicy,
    OutingPage,
  ],
  editor: lexicalEditor({
    // Optional per-text formatting for the blog (and any other richText field) editor: pick a
    // font and/or a size from the toolbar. Neither is required — plain text keeps using the
    // site's default font/size if the author never opens these dropdowns.
    features: ({ defaultFeatures }) => [
      ...defaultFeatures,
      TextStateFeature({
        state: {
          fontFamily: {
            timesNewRoman: { label: 'Times New Roman', css: { 'font-family': "'Times New Roman', Times, serif" } },
            georgia: { label: 'Georgia', css: { 'font-family': 'Georgia, serif' } },
            garamond: { label: 'Garamond', css: { 'font-family': 'Garamond, serif' } },
            arial: { label: 'Arial', css: { 'font-family': 'Arial, Helvetica, sans-serif' } },
            verdana: { label: 'Verdana', css: { 'font-family': 'Verdana, Geneva, sans-serif' } },
            trebuchet: { label: 'Trebuchet MS', css: { 'font-family': "'Trebuchet MS', sans-serif" } },
            courierNew: { label: 'Courier New', css: { 'font-family': "'Courier New', Courier, monospace" } },
          },
          fontSize: {
            small: { label: 'Small', css: { 'font-size': '14px' } },
            normal: { label: 'Normal', css: { 'font-size': '16px' } },
            medium: { label: 'Medium', css: { 'font-size': '18px' } },
            large: { label: 'Large', css: { 'font-size': '20px' } },
            xLarge: { label: 'X-Large', css: { 'font-size': '24px' } },
            xxLarge: { label: 'XX-Large', css: { 'font-size': '28px' } },
            huge: { label: 'Huge', css: { 'font-size': '32px' } },
          },
        },
      }),
    ],
  }),
  secret: env.PAYLOAD_SECRET,
  typescript: {
    outputFile: path.resolve(dirname, 'types.ts'),
  },
  // Without a runner, queued jobs (e.g. importExportPlugin CSV exports) stay in
  // payload-jobs forever. Poll the queue every minute so exports actually run.
  jobs: {
    autoRun: [{ cron: '* * * * *', limit: 10 }],
  },
  db: mongooseAdapter({
    url: env.PAYLOAD_DB_URL,
  }),
  plugins: [
    payloadCloudPlugin({
      storage: false,
    }),
    s3Storage({
      collections: {
        media: {
          // Payload's default /api/media/file/* route proxies every byte through this
          // Node process and doesn't forward Range headers to S3 — browsers requesting
          // a 1KB chunk of a video got the whole file back every time, making videos slow
          // to start and impossible to seek. Redirect straight to a presigned S3 URL for
          // video files instead, so S3's own (correct) Range support applies. Left off for
          // images: presigned URLs carry a unique signature each time, which would defeat
          // the browser's URL-keyed cache for logos/icons/photos reused across pages.
          signedDownloads: {
            shouldUseSignedURL: ({ filename }) => /\.(mp4|mov|webm|m4v|avi|mkv)$/i.test(filename),
          },
        },
      },
      bucket: env.PAYLOAD_BUCKET,
      config: {
        region: env.PAYLOAD_BUCKET_REGION,
        credentials: {
          accessKeyId: env.PAYLOAD_BUCKET_ACCESS_KEY,
          secretAccessKey: env.PAYLOAD_BUCKET_SECRET_KEY,
        },
        // Only set for self-hosted S3-compatible storage (e.g. MinIO). Leave
        // PAYLOAD_BUCKET_ENDPOINT unset to use real AWS S3 as before.
        ...(env.PAYLOAD_BUCKET_ENDPOINT
          ? { endpoint: env.PAYLOAD_BUCKET_ENDPOINT, forcePathStyle: true }
          : {}),
      },
    }),
    importExportPlugin({
      collections: ['leads'],
    }),
  ],
})
