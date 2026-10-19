'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Menu, ArrowRight, UserCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Logo } from './logo'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useSession, signOut } from 'next-auth/react'
import { withBasePath } from '@/lib/base-path'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const outlineBtn =
  'h-10 rounded-lg border-background px-4 font-normal text-background md:h-12 md:px-6 md:text-lg'

export default function Navbar() {
  const [hamburger, setHamburger] = useState(false)
  const { data: session } = useSession()

  const isAmbassador = session?.user?.type === 'AMBASSADOR'
  const isAdmin = session?.user?.type === 'ADMIN'

  return (
    <header className="sticky top-0 z-50 h-20 bg-primary text-primary-foreground shadow">
      <nav className="mx-auto flex h-full items-center justify-between px-4 py-2">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <Logo className="size-16" />
          <div className="text-left">
            <div className="text-2xl font-semibold leading-tight">Positive</div>
            <div className="text-base leading-tight">Mind Care</div>
          </div>
        </Link>

        {/* ── Desktop nav ── */}
        <div className="hidden flex-1 items-center justify-end gap-4 md:flex">

          {/* PUBLIC */}
          {!session && (
            <>
              <Link href="/enroll/check-status">
                <Button variant="outline" className={outlineBtn}>Check Status</Button>
              </Link>
              <Link href="/signin">
                <Button variant="outline" className={outlineBtn}>Sign In</Button>
              </Link>
              <Link href="/enroll">
                <Button
                  variant="secondary"
                  className="h-10 rounded-lg bg-background px-4 text-primary hover:bg-background/80 md:h-12 md:px-6 md:text-lg"
                >
                  <span>Enroll Now</span>
                  <ArrowRight className="ml-2 size-5" />
                </Button>
              </Link>
            </>
          )}

          {/* AMBASSADOR */}
          {isAmbassador && (
            <>
              <Link href="/ambassador/dashboard">
                <Button variant="outline" className={outlineBtn}>Dashboard</Button>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className={`${outlineBtn} flex items-center gap-2`}>
                    <UserCircle className="size-5" />
                    <span>{session.user.name ?? 'Ambassador'}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => signOut({ callbackUrl: withBasePath('/') })}>
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}

          {/* ADMIN */}
          {isAdmin && (
            <>
              <Link href="/admin-login/dashboard">
                <Button variant="outline" className={outlineBtn}>Admin Dashboard</Button>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className={`${outlineBtn} flex items-center gap-2`}>
                    <UserCircle className="size-5" />
                    <span>{session.user.name ?? 'Admin'}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => signOut({ callbackUrl: withBasePath('/') })}>
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>

        {/* ── Mobile hamburger ── */}
        <Sheet open={hamburger} onOpenChange={setHamburger}>
          <SheetTrigger className="block md:hidden">
            <Menu />
          </SheetTrigger>
          <SheetContent side="top">
            <SheetHeader>
              <SheetTitle className="mb-6 text-2xl text-primary">
                Positive Mind Care
              </SheetTitle>
              <SheetDescription asChild>
                <div className="space-y-3">

                  {/* PUBLIC */}
                  {!session && (
                    <>
                      <div className="text-lg">
                        <Link href="/enroll/check-status" onClick={() => setHamburger(false)}>
                          Check Status
                        </Link>
                      </div>
                      <div className="text-lg">
                        <Link href="/signin" onClick={() => setHamburger(false)}>
                          Sign In
                        </Link>
                      </div>
                      <div className="text-lg">
                        <Link href="/enroll" onClick={() => setHamburger(false)}>
                          Enroll Now
                        </Link>
                      </div>
                    </>
                  )}

                  {/* AMBASSADOR */}
                  {isAmbassador && (
                    <>
                      <div className="text-base font-semibold text-primary">
                        {session.user.name ?? 'Ambassador'}
                      </div>
                      <div className="text-lg">
                        <Link href="/ambassador/dashboard" onClick={() => setHamburger(false)}>
                          Dashboard
                        </Link>
                      </div>
                      <div className="text-lg">
                        <button onClick={() => signOut({ callbackUrl: withBasePath('/') })}>Sign Out</button>
                      </div>
                    </>
                  )}

                  {/* ADMIN */}
                  {isAdmin && (
                    <>
                      <div className="text-base font-semibold text-primary">
                        {session.user.name ?? 'Admin'}
                      </div>
                      <div className="text-lg">
                        <Link href="/admin-login/dashboard" onClick={() => setHamburger(false)}>
                          Admin Dashboard
                        </Link>
                      </div>
                      <div className="text-lg">
                        <button onClick={() => signOut({ callbackUrl: withBasePath('/') })}>Sign Out</button>
                      </div>
                    </>
                  )}

                </div>
              </SheetDescription>
            </SheetHeader>
          </SheetContent>
        </Sheet>
      </nav>
    </header>
  )
}
