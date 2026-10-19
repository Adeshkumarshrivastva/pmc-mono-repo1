import NextAuth, { type DefaultSession } from 'next-auth'
import { PrismaAdapter } from '@auth/prisma-adapter'
import Credentials from 'next-auth/providers/credentials'
import { prisma } from './db'
import { z } from 'zod'
import { verifyMobileNumberAndOtp } from './api/router/otp/otp.service'
import type { UserType } from '@prisma/client'
import Google from 'next-auth/providers/google'
import { withBasePath } from '@/lib/base-path'

declare module 'next-auth' {
  /**
   * Returned by `auth`, `useSession`, `getSession` and received as a prop on the `SessionProvider` React Context
   */
  interface Session {
    user: DefaultSession['user'] & {
      type: UserType
      id: string
    }
  }
}

const prismaAdapter = PrismaAdapter(prisma)
const googleProvider = Google({
  clientId: process.env.AUTH_GOOGLE_ID!,
  clientSecret: process.env.AUTH_GOOGLE_SECRET!,
  allowDangerousEmailAccountLinking: true,
  profile: (profile) => {
    return {
      id: profile.id,
      name: profile.name,
      image: profile.picture,
      email: profile.email,
      emailVerified: profile.emailVerified,
      type: 'ADMIN',
    }
  },
})

const credentialsProvider = Credentials({
  credentials: {
    mobileNumber: { label: 'Mobile Number' },
    otp: { label: 'OTP', type: 'password' },
  },
  async authorize(input) {
    const { mobileNumber, otp } = z
      .object({
        mobileNumber: z.string(),
        otp: z.string(),
      })
      .parse(input)

    const verified = await verifyMobileNumberAndOtp(mobileNumber, otp)

    if (!verified) {
      return null
    }

    const user = await prisma.user.findFirst({
      where: { mobileNumber },
    })

    if (!user) {
      return null
    }

    return user
  },
})

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [googleProvider, credentialsProvider],
  trustHost: true,
  // Includes the Next.js base path so the URLs Auth.js builds (OAuth
  // redirect_uri, sign-in redirects) point back into this app. The route
  // handler in app/(app)/api/auth re-adds the prefix to incoming requests.
  basePath: withBasePath('/api/auth'),
  pages: {
    signIn: withBasePath('/signin'),
  },

  session: {
    strategy: 'jwt',
  },

  secret: process.env.AUTH_SECRET!,
  adapter: prismaAdapter,

  callbacks: {
    jwt: async ({ token }) => {
      if (!token?.sub) return token
      const userData = await prisma.user.findUnique({
        where: { id: token.sub },
      })
      if (!userData) return token
      token.userType = userData.type
      token.id = userData.id
      token.email = userData.email      // explicitly sync email from DB
      token.name = userData.name        // explicitly sync name from DB
      return token
    },

    session: ({ session, token }) => {
      if (session.user) {
        session.user.type = token.userType as UserType
        session.user.id = token.id as string
        if (token.email) session.user.email = token.email
        if (token.name) session.user.name = token.name
      }
      return session
    },

    async signIn({ profile, account }) {
      if (account?.provider === 'google') {
        const email = profile?.email
        if (!email) return false
        return (
          email.endsWith('@prodios.com') ||
          email.endsWith('@proactivefoundation.org') ||
          email.endsWith('@positivemindcare.com')
        )
      }
      return true
    },
  },
})
