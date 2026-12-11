'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { PurchaseSuccessDialog } from '@/components/ui/purchase-success-dialog'
import { DUBAI_PACKAGES, DUBAI_SESSION_RATE, formatAed } from '@/lib/dubai-rates'
import type { PackageId } from '@/lib/mind-check/catalog'
import { loadRazorpayScript } from '@/lib/razorpay-checkout'

type Rate = { id?: PackageId; name: string; nameAr: string; rate: string }

const RATES: Rate[] = [
  { name: 'Individual Session', nameAr: 'جلسة فردية', rate: DUBAI_SESSION_RATE },
  ...(Object.keys(DUBAI_PACKAGES) as PackageId[]).map((id) => {
    const pkg = DUBAI_PACKAGES[id]!
    return { id, name: pkg.name, nameAr: pkg.nameAr, rate: formatAed(pkg.aed) }
  }),
]

const FIELD = 'w-full rounded-lg border border-border p-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary'
const BOOK = 'mt-4 block w-full rounded-full bg-primary px-3 py-2 text-sm font-bold text-[#f7e3a8] transition hover:bg-primary/90'

export default function DubaiRates() {
  const [selected, setSelected] = useState<Rate | null>(null)
  const [paid, setPaid] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  /* Same endpoints as the Mind Check checkout: the server decides the AED amount. */
  async function pay(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected?.id) return
    const pkg = selected
    const customer = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>
    setBusy(true)

    const verify = async (payload: Record<string, unknown>) => {
      const res = await fetch('/api/checkout/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const body = await res.json().catch(() => null)
      setBusy(false)
      if (res.ok && body?.ok) setPaid(pkg.name)
      else toast.error('Payment could not be verified. Please contact us before trying again.')
    }

    try {
      const res = await fetch('/api/checkout/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packageId: pkg.id, country: 'dubai', customer }),
      })
      if (!res.ok) throw new Error('Could not start payment. Please try again.')
      const order = await res.json()

      // Local development without Razorpay keys; the server rejects this in production.
      if (order.simulated) {
        setSelected(null)
        await verify({ localOrderId: order.localOrderId, simulated: true })
        return
      }

      if (!(await loadRazorpayScript()) || !window.Razorpay) throw new Error('Could not load the payment gateway.')

      // Close our dialog first: it would block clicks on the Razorpay window.
      setSelected(null)
      new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'Positive Mind Care',
        description: `${pkg.name} package`,
        order_id: order.orderId,
        prefill: { name: customer.name, email: customer.email, contact: customer.phone },
        theme: { color: '#0f3d2e' },
        handler: (response: Record<string, string>) => verify({ localOrderId: order.localOrderId, ...response }),
        modal: { ondismiss: () => setBusy(false) },
      }).open()
    } catch (error) {
      setBusy(false)
      toast.error(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    }
  }

  return (
    <>
      <div className="group overflow-hidden py-3 [container-type:inline-size]">
          <div className="flex w-max gap-5 animate-marquee-single [--duration:30s] [animation-delay:-15s] group-hover:[animation-play-state:paused]">
        {RATES.map((item) => (
          <div key={item.name} className="flex w-64 shrink-0 flex-col rounded-2xl border-t-4 border-[#d4a853] bg-white p-4 text-center shadow-lg">
            <h3 className="flex flex-1 items-center justify-center text-base font-semibold leading-snug text-primary xl:text-lg">{item.name}</h3>
            <p lang="ar" dir="rtl" className="leading-loose text-[#9a7328]">
              {item.nameAr}
            </p>
            <p className="text-2xl font-bold text-primary xl:text-3xl">{item.rate}</p>
            {item.id ? (
              <button type="button" disabled={busy} onClick={() => setSelected(item)} className={BOOK}>
                Book · احجز
              </button>
            ) : (
              <a href="#dubai-experts" className={BOOK}>
                Book · احجز
              </a>
            )}
          </div>
        ))}
        </div>
      </div>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-primary">
              {selected?.name} · {selected?.rate}
            </DialogTitle>
            <DialogDescription>Enter your details to pay securely · أدخل بياناتك للدفع</DialogDescription>
          </DialogHeader>
          <form onSubmit={pay} className="grid gap-3">
            <input name="name" required aria-label="Full name" placeholder="Full name · الاسم الكامل" className={FIELD} />
            <input name="phone" type="tel" required aria-label="Phone" placeholder="Phone · رقم الهاتف (+971)" className={FIELD} />
            <input name="email" type="email" required aria-label="Email" placeholder="Email · البريد الإلكتروني" className={FIELD} />
            <input name="city" required aria-label="City" placeholder="City · المدينة" className={FIELD} />
            <Button type="submit" disabled={busy} className="h-12 w-full">
              {busy ? 'Processing…' : `Pay ${selected?.rate ?? ''}`}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <PurchaseSuccessDialog open={Boolean(paid)} onOpenChange={(open) => !open && setPaid(null)} itemName={paid ?? ''} />
    </>
  )
}
