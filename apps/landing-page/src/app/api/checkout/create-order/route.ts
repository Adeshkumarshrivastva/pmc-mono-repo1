import { NextRequest, NextResponse } from "next/server";
import { findPackage } from "@/lib/mind-check/catalog";
import { DUBAI_PACKAGES } from "@/lib/dubai-rates";
import { encodeAnswers, computeOverallPercent } from "@/lib/mind-check/assessment";
import { createRazorpayOrder, razorpayKeys } from "@/lib/mind-check/razorpay";
import { createOrder, generateId, type OrderRecord } from "@/lib/mind-check/store";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const body = await request.json();
  const { packageId, customer, answers, country } = body ?? {};

  const pkg = findPackage(packageId);
  if (!pkg) return NextResponse.json({ error: "Unknown package" }, { status: 400 });
  if (!customer?.name || !customer?.phone || !customer?.email || !customer?.city) {
    return NextResponse.json({ error: "Missing customer details" }, { status: 400 });
  }

  // The amount is always looked up here; the client only says which package and country.
  const dubai = country === "dubai" ? DUBAI_PACKAGES[pkg.id] : undefined;
  if (country === "dubai" && !dubai) return NextResponse.json({ error: "Package not available" }, { status: 400 });
  const name = dubai?.name ?? pkg.name;
  const amount = dubai?.aed ?? pkg.price;
  const currency = dubai ? "AED" : "INR";

  const orderId = generateId("order");
  const receipt = `rcpt_${orderId}`;
  const overallPercent = Array.isArray(answers) ? computeOverallPercent(answers) : 0;

  const order: OrderRecord = {
    id: orderId,
    receipt,
    status: "created",
    customer: {
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      age: Number(customer.age) || 0,
      gender: customer.gender ?? "",
      city: customer.city,
    },
    items: [{ packageId: pkg.id, name, price: amount }],
    total: amount,
    currency,
    createdAt: new Date().toISOString(),
    contacted: false,
    checkIns: Array.isArray(answers)
      ? [{ answers: encodeAnswers(answers), overallPercent, createdAt: new Date().toISOString() }]
      : [],
    source: "mind-check-quiz",
  };

  await createOrder(order);

  const keys = razorpayKeys();
  if (!keys) {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Online payment is currently unavailable" }, { status: 503 });
    }
    return NextResponse.json({ simulated: true, localOrderId: order.id, package: pkg });
  }

  try {
    const rzpOrder = await createRazorpayOrder(amount, receipt, currency);
    return NextResponse.json({
      simulated: false,
      localOrderId: order.id,
      keyId: keys.keyId,
      orderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      package: pkg,
    });
  } catch (error) {
    console.error("[checkout] razorpay order failed:", error);
    // Never fall back to a simulated (unpaid) order in production — that would unlock
    // paid content for free whenever Razorpay has a transient failure or misconfigured keys.
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Could not start payment. Please try again." }, { status: 502 });
    }
    return NextResponse.json({ simulated: true, localOrderId: order.id, package: pkg });
  }
}
