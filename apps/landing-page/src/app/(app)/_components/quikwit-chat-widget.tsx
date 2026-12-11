'use client'

import { useEffect } from 'react'
import Script from 'next/script'

// Loads the Quikwit chat widget (Dr Shy) as a custom element. `minimized` keeps it
// collapsed to its small launcher icon on load; the "Dr Shy" navbar button also calls
// its own `.open()` method to expand it directly.
//
// The visible launcher bubble (`.circle-fab`, 56x56) lives inside the widget's shadow DOM
// and gets its `position: fixed; right: 20px; bottom: 20px` from a Constructable
// StyleSheet the widget adopts — not a plain <style> tag, so appending our own <style>
// into the shadow root never took effect (nothing to override, wrong mechanism). We set
// the position directly on the element's own inline style instead, which beats an
// adopted stylesheet rule outright, and re-assert it on an interval in case the widget
// re-renders and resets it. Positioned clear of FloatingWhatsapp's icon (fixed at
// right-16, i.e. 64px inset, +8px margin at sm+).
// Once the widget has shown its own proactive greeting bubble in this browser tab, any later one
// (e.g. navigating away from and back to a page that remounts nothing - the widget itself lives in
// the root layout - but the widget's own internal logic re-opens the greeting on certain route
// changes) gets closed again immediately instead of staying up a second time.
const GREETING_SHOWN_KEY = 'pmc_quikwit_greeting_shown'

export default function QuikwitChatWidget() {
  useEffect(() => {
    const host = document.querySelector('chat-widget') as HTMLElement | null
    if (!host) return

    const applyPosition = () => {
      const fab = host.shadowRoot?.querySelector('.circle-fab') as HTMLElement | null
      if (!fab) return

      // FloatingWhatsapp's icon only leaves 64px (mobile) / 72px (sm+) of clearance from the
      // true right edge, and this fab is 56px wide — flush-right is the most separation
      // achievable without pushing it off-screen (~8px / ~16px gap respectively).
      const isDesktop = window.innerWidth >= 640
      fab.style.setProperty('right', '0px', 'important')
      fab.style.setProperty('bottom', isDesktop ? '8px' : '16px', 'important')
    }

    applyPosition()
    const interval = setInterval(applyPosition, 300)
    window.addEventListener('resize', applyPosition)

    // The widget opens itself (not via our openQuikwitChatWidget()) by adding a non-minimized /
    // open-state class or attribute to the host element when it wants to show the proactive
    // greeting. We can't see its internals, so watch for any attribute/class change on the host
    // and close it right back down with its own close()/minimize() if we've already allowed one.
    const widget = host as HTMLElement & { close?: () => void; minimize?: () => void }
    const hasShownGreeting = () => {
      try {
        return sessionStorage.getItem(GREETING_SHOWN_KEY) === '1'
      } catch {
        return false
      }
    }
    const markGreetingShown = () => {
      try {
        sessionStorage.setItem(GREETING_SHOWN_KEY, '1')
      } catch {
        // storage blocked — nothing we can persist, just let it behave like a fresh session
      }
    }

    const observer = new MutationObserver(() => {
      const isOpen = !host.hasAttribute('minimized')
      if (!isOpen) return
      if (hasShownGreeting()) {
        widget.close?.() ?? widget.minimize?.() ?? host.setAttribute('minimized', '')
      } else {
        markGreetingShown()
      }
    })
    observer.observe(host, { attributes: true, attributeFilter: ['minimized', 'class'] })

    return () => {
      clearInterval(interval)
      window.removeEventListener('resize', applyPosition)
      observer.disconnect()
    }
  }, [])

  return (
    <>
      <Script src="https://cdn.quikwit.chat/chat-widget-v2.js" type="module" strategy="afterInteractive" />
      {/* @ts-expect-error - custom element not typed */}
      <chat-widget api-key="OmZN-W0C9fPwp5ZqOCCatSRhGP7ESw3xZ7YbvCBhLBs=" minimized />
    </>
  )
}

export function openQuikwitChatWidget() {
  if (typeof document === 'undefined') return
  const widget = document.querySelector('chat-widget') as (Element & { open?: () => void }) | null
  widget?.open?.()
}
