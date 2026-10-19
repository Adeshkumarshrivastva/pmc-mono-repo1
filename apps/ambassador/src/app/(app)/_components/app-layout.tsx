import Navbar from './navbar'
import Footer from './footer'

type AuthenticatedAppLayoutProps = {
  children: React.ReactNode
}

export default function AppLayout({ children }: AuthenticatedAppLayoutProps) {
  return (
    <div>
      <Navbar />
      {children}
      <Footer />
    </div>
  )
}
