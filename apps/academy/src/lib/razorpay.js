// Opens the Razorpay checkout for a server-raised order. Resolves with the
// payment details (order id, payment id, signature) once the user completes
// the checkout modal, so the caller can confirm the purchase right away via
// apiConfirmPurchase() — or `{ paid: false }` if they dismiss it unpaid.

const CHECKOUT_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

function getRazorpayCtor() {
  return window.Razorpay;
}

export function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (getRazorpayCtor()) return resolve(true);

    const existing = document.querySelector(`script[src="${CHECKOUT_SCRIPT_URL}"]`);
    const script = existing || document.createElement('script');

    script.onload = () => resolve(Boolean(getRazorpayCtor()));
    script.onerror = () => resolve(false);

    if (!existing) {
      script.src = CHECKOUT_SCRIPT_URL;
      script.async = true;
      document.body.appendChild(script);
    }
  });
}

// Resolves with { paid: true, orderId, paymentId, signature } once the
// learner completes payment in the modal, or { paid: false } if they dismiss
// it without paying.
export async function openRazorpayCheckout({ keyId, orderId, amount, description, prefill }) {
  const loaded = await loadRazorpayScript();
  const Razorpay = getRazorpayCtor();
  if (!loaded || !Razorpay) {
    throw new Error('Could not load the payment gateway. Please refresh the page and try again.');
  }

  return new Promise((resolve) => {
    const checkout = new Razorpay({
      key: keyId,
      amount,
      currency: 'INR',
      name: 'PMC Global Academy',
      description,
      order_id: orderId,
      prefill,
      theme: { color: '#385246' },
      handler: (response) => resolve({
        paid: true,
        orderId: response.razorpay_order_id,
        paymentId: response.razorpay_payment_id,
        signature: response.razorpay_signature,
      }),
      modal: { ondismiss: () => resolve({ paid: false }) },
    });
    checkout.open();
  });
}
