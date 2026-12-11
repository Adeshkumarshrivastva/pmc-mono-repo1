'use client'

import { CheckCircle2 } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

type PurchaseSuccessDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  itemName: string
}

export function PurchaseSuccessDialog({ open, onOpenChange, itemName }: PurchaseSuccessDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm text-center">
        <DialogHeader className="items-center">
          <CheckCircle2 className="size-14 text-green-600" />
          <DialogTitle className="text-2xl font-semibold text-primary mt-2">Congratulations! 🎉</DialogTitle>
          <DialogDescription className="text-base">
            Your payment for <span className="font-medium text-foreground">{itemName}</span> was successful. Our team
            will contact you shortly.
          </DialogDescription>
        </DialogHeader>
        <Button onClick={() => onOpenChange(false)} className="w-full mt-2">
          Done
        </Button>
      </DialogContent>
    </Dialog>
  )
}
