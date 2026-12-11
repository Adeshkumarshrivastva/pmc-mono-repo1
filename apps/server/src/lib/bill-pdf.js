import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import dayjs from './dayjs';
import { getLogoAsBase64 } from './utils';
const CLINIC_TIMEZONE = 'Asia/Kolkata';
const METHOD_LABELS = {
    CASH: 'Cash',
    UPI: 'UPI',
    CARD: 'Card',
    ONLINE: 'Online (Razorpay)',
    INSURANCE: 'Insurance',
};
const CATEGORY_LABELS = {
    CONSULTATION: 'Consultation',
    LAB_TEST: 'Lab Test',
    PROCEDURE: 'Procedure',
    ROOM_CHARGES: 'Room Charges',
    PHARMACY: 'Pharmacy',
    PACKAGE: 'Package',
    OTHER: 'Other',
};
export const formatINR = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
export const formatBillDay = (date) => dayjs(date).tz(CLINIC_TIMEZONE).format('DD-MM-YYYY');
// The PDF's standard fonts have no ₹ glyph
const money = (value) => `Rs. ${new Intl.NumberFormat('en-IN').format(value)}`;
// Same short reference the portal shows under a payment, e.g. "TXN-7K2M9QX4 · Visa ••4242"
function paymentReference(payment) {
    return [
        payment.code,
        payment.onlineDetail,
        payment.razorpayPaymentId,
        payment.reference && payment.reference !== 'CASH' && payment.reference !== payment.razorpayPaymentId
            ? payment.reference
            : null,
    ]
        .filter(Boolean)
        .join(' · ');
}
const hex = (value) => rgb(parseInt(value.slice(1, 3), 16) / 255, parseInt(value.slice(3, 5), 16) / 255, parseInt(value.slice(5, 7), 16) / 255);
export const COLOR = {
    text: hex('#111827'),
    muted: hex('#6b7280'),
    line: hex('#e5e7eb'),
    brand: hex('#385246'),
    paidBg: hex('#d1fae5'),
    paidText: hex('#065f46'),
    pendingBg: hex('#fef3c7'),
    pendingText: hex('#92400e'),
    due: hex('#b45309'),
    settled: hex('#047857'),
    notesBg: hex('#f3f4f6'),
    notesText: hex('#4b5563'),
};
export const A4 = [595.28, 841.89];
export const MARGIN = 48;
export const LEFT = MARGIN;
export const RIGHT = A4[0] - MARGIN;
// Thin layer over pdf-lib: a downward-moving cursor, page breaks, word wrap, and text the
// standard (WinAnsi) fonts can encode.
export class PdfWriter {
    doc;
    regular;
    bold;
    page;
    // Baseline of the next line, in PDF points from the bottom of the page
    y = A4[1] - MARGIN;
    charsets = new Map();
    constructor(doc, regular, bold) {
        this.doc = doc;
        this.regular = regular;
        this.bold = bold;
        this.page = doc.addPage(A4);
    }
    // Starts a new page when `height` more points would run into the bottom margin
    ensure(height) {
        if (this.y - height >= MARGIN)
            return false;
        this.page = this.doc.addPage(A4);
        this.y = A4[1] - MARGIN;
        return true;
    }
    width(value, size, bold = false) {
        return this.font(bold).widthOfTextAtSize(this.safe(value, bold), size);
    }
    // x is the left edge, the right edge for align 'right', or the middle for 'center'
    text(value, x, y, { size = 10, bold = false, color = COLOR.text, align = 'left' } = {}) {
        const safe = this.safe(value, bold);
        const width = this.font(bold).widthOfTextAtSize(safe, size);
        const left = align === 'right' ? x - width : align === 'center' ? x - width / 2 : x;
        this.page.drawText(safe, { x: left, y, size, font: this.font(bold), color });
    }
    wrap(value, maxWidth, size, bold = false) {
        const lines = [];
        for (const paragraph of value.replace(/\r/g, '').split('\n')) {
            let line = '';
            for (const word of paragraph.split(/\s+/).filter(Boolean)) {
                const candidate = line ? `${line} ${word}` : word;
                if (!line || this.width(candidate, size, bold) <= maxWidth)
                    line = candidate;
                else {
                    lines.push(line);
                    line = word;
                }
            }
            lines.push(line);
        }
        return lines;
    }
    rule(y, from = LEFT, to = RIGHT) {
        this.page.drawLine({ start: { x: from, y }, end: { x: to, y }, thickness: 0.75, color: COLOR.line });
    }
    // (x, y) is the top-left corner
    roundedRect(x, y, width, height, radius, color) {
        const r = Math.min(radius, height / 2, width / 2);
        const path = `M ${r},0 H ${width - r} A ${r},${r} 0 0 1 ${width},${r} V ${height - r} ` +
            `A ${r},${r} 0 0 1 ${width - r},${height} H ${r} A ${r},${r} 0 0 1 0,${height - r} V ${r} A ${r},${r} 0 0 1 ${r},0 Z`;
        this.page.drawSvgPath(path, { x, y, color });
    }
    font(bold) {
        return bold ? this.bold : this.regular;
    }
    // Characters the font can't encode (₹, Devanagari, emoji…) would make pdf-lib throw
    safe(value, bold) {
        const font = this.font(bold);
        let charset = this.charsets.get(font);
        if (!charset) {
            charset = new Set(font.getCharacterSet());
            this.charsets.set(font, charset);
        }
        return Array.from(value.replace(/₹\s?/g, 'Rs. ').replace(/[−‐‑]/g, '-'))
            .map((char) => (charset.has(char.codePointAt(0)) ? char : '?'))
            .join('');
    }
}
export async function embedLogo(doc) {
    try {
        return await doc.embedPng(await getLogoAsBase64());
    }
    catch {
        return null;
    }
}
// The bill as the reception desk shows it (portal /reception/billing/$billId), as an A4 PDF.
export async function generateBillPDF({ bill, payments, patient, profile }) {
    const doc = await PDFDocument.create();
    doc.setTitle(bill.number);
    doc.setAuthor(profile.name);
    const [regular, bold, logo] = await Promise.all([
        doc.embedFont(StandardFonts.Helvetica),
        doc.embedFont(StandardFonts.HelveticaBold),
        embedLogo(doc),
    ]);
    const pdf = new PdfWriter(doc, regular, bold);
    const successful = payments.filter((payment) => payment.status === 'SUCCESS');
    const due = bill.amount - bill.paidAmount;
    // Hand-typed lines carry no category, so the column only shows on older price-list bills
    const showCategory = bill.items.some((item) => item.serviceId);
    // ── Header: logo + clinic on the left, bill no. / date / status on the right
    const top = pdf.y;
    let brandX = LEFT;
    if (logo) {
        const height = 44;
        const width = logo.width * (height / logo.height);
        pdf.page.drawImage(logo, { x: LEFT, y: top - height, width, height });
        brandX = LEFT + width + 12;
    }
    let brandY = top - 20;
    pdf.text(profile.name, brandX, brandY, { size: 15, bold: true });
    for (const extra of [profile.tagline, profile.registrationNo && `Reg. ${profile.registrationNo}`]) {
        if (!extra)
            continue;
        brandY -= 12;
        pdf.text(extra, brandX, brandY, { size: 8.5, color: COLOR.muted });
    }
    const metaLine = (label, value, y) => {
        pdf.text(value, RIGHT, y, { size: 9.5, bold: true, align: 'right' });
        pdf.text(`${label} `, RIGHT - pdf.width(value, 9.5, true), y, { size: 9.5, color: COLOR.muted, align: 'right' });
    };
    metaLine('Bill No.', bill.number, top - 10);
    metaLine('Date', formatBillDay(bill.billDate), top - 24);
    const paid = bill.status === 'PAID';
    const status = paid ? 'Paid' : 'Pending';
    const pillWidth = pdf.width(status, 8.5, true) + 16;
    pdf.roundedRect(RIGHT - pillWidth, top - 32, pillWidth, 15, 7.5, paid ? COLOR.paidBg : COLOR.pendingBg);
    pdf.text(status, RIGHT - pillWidth / 2, top - 43, {
        size: 8.5,
        bold: true,
        color: paid ? COLOR.paidText : COLOR.pendingText,
        align: 'center',
    });
    pdf.y = Math.min(top - 60, brandY - 16);
    pdf.rule(pdf.y);
    // ── Billed to (left) and clinic (right)
    const partiesTop = pdf.y - 22;
    let leftY = partiesTop;
    pdf.text('BILLED TO', LEFT, leftY, { size: 8, color: COLOR.muted });
    leftY -= 15;
    pdf.text(bill.patientName, LEFT, leftY, { size: 11, bold: true });
    for (const extra of [patient?.code, bill.patientPhone]) {
        if (!extra)
            continue;
        leftY -= 13;
        pdf.text(extra, LEFT, leftY, { size: 9, color: COLOR.muted });
    }
    if (bill.doctor) {
        leftY -= 15;
        pdf.text(`Doctor: ${bill.doctor}`, LEFT, leftY, { size: 9 });
    }
    let rightY = partiesTop;
    pdf.text('CLINIC', RIGHT, rightY, { size: 8, color: COLOR.muted, align: 'right' });
    rightY -= 15;
    pdf.text(profile.name, RIGHT, rightY, { size: 11, bold: true, align: 'right' });
    const clinicLines = [
        ...(profile.address ? pdf.wrap(profile.address, 250, 9) : []),
        profile.phone,
        profile.email,
    ].filter(Boolean);
    for (const line of clinicLines) {
        rightY -= 13;
        pdf.text(line, RIGHT, rightY, { size: 9, color: COLOR.muted, align: 'right' });
    }
    pdf.y = Math.min(leftY, rightY) - 30;
    // ── Services
    const amountRight = RIGHT;
    const unitRight = RIGHT - 95;
    const qtyRight = RIGHT - 190;
    const categoryX = LEFT + 200;
    const serviceWidth = (showCategory ? categoryX : qtyRight - 40) - LEFT - 10;
    const drawTableHeader = () => {
        pdf.text('SERVICE', LEFT, pdf.y, { size: 8, bold: true, color: COLOR.muted });
        if (showCategory)
            pdf.text('CATEGORY', categoryX, pdf.y, { size: 8, bold: true, color: COLOR.muted });
        pdf.text('QTY', qtyRight, pdf.y, { size: 8, bold: true, color: COLOR.muted, align: 'right' });
        pdf.text('UNIT PRICE', unitRight, pdf.y, { size: 8, bold: true, color: COLOR.muted, align: 'right' });
        pdf.text('AMOUNT', amountRight, pdf.y, { size: 8, bold: true, color: COLOR.muted, align: 'right' });
        pdf.y -= 9;
        pdf.rule(pdf.y);
    };
    drawTableHeader();
    for (const item of bill.items) {
        const lines = pdf.wrap(item.name, serviceWidth, 10);
        if (pdf.ensure(lines.length * 13 + 12))
            drawTableHeader();
        pdf.y -= 17;
        const rowTop = pdf.y;
        lines.forEach((line, index) => pdf.text(line, LEFT, rowTop - index * 13));
        if (showCategory)
            pdf.text(CATEGORY_LABELS[item.category], categoryX, rowTop, { size: 9.5, color: COLOR.muted });
        pdf.text(String(item.quantity), qtyRight, rowTop, { align: 'right' });
        pdf.text(money(item.price), unitRight, rowTop, { align: 'right' });
        pdf.text(money(item.price * item.quantity), amountRight, rowTop, { align: 'right' });
        pdf.y = rowTop - (lines.length - 1) * 13 - 9;
        pdf.rule(pdf.y);
    }
    // ── Totals, right-aligned under the table
    const totalsLeft = RIGHT - 230;
    pdf.y -= 8;
    // Keep the whole block on one page
    pdf.ensure(15 + (bill.discount > 0 ? 15 : 0) + 23 + Math.max(15, successful.length * 26) + 23);
    const totalRow = (label, value, { strong = false, color = COLOR.text } = {}) => {
        const size = strong ? 11.5 : 10;
        if (strong) {
            pdf.y -= 6;
            pdf.rule(pdf.y, totalsLeft);
        }
        pdf.y -= strong ? 17 : 15;
        pdf.text(label, totalsLeft, pdf.y, { size, bold: strong, color });
        pdf.text(value, RIGHT, pdf.y, { size, bold: strong, color, align: 'right' });
    };
    totalRow('Subtotal', money(bill.subtotal));
    if (bill.discount > 0)
        totalRow('Discount', `- ${money(bill.discount)}`);
    totalRow('Total amount', money(bill.amount), { strong: true });
    if (successful.length === 0)
        totalRow('Paid', money(bill.paidAmount));
    for (const payment of successful) {
        totalRow(`Paid (${METHOD_LABELS[payment.method]})`, money(payment.amount));
        pdf.y -= 11;
        pdf.text(paymentReference(payment), RIGHT, pdf.y, { size: 7.5, color: COLOR.muted, align: 'right' });
    }
    totalRow('Balance due', money(due), { strong: true, color: due > 0 ? COLOR.due : COLOR.settled });
    // ── Notes
    if (bill.notes) {
        const lines = pdf.wrap(bill.notes, RIGHT - LEFT - 24, 9);
        const height = lines.length * 12 + 18;
        pdf.y -= 24;
        pdf.ensure(height);
        pdf.roundedRect(LEFT, pdf.y, RIGHT - LEFT, height, 6, COLOR.notesBg);
        lines.forEach((line, index) => pdf.text(line, LEFT + 12, pdf.y - 15 - index * 12, { size: 9, color: COLOR.notesText }));
        pdf.y -= height;
    }
    // ── Footer
    pdf.y -= 28;
    pdf.ensure(24);
    pdf.rule(pdf.y);
    pdf.text(`Thank you for visiting ${profile.name}`, A4[0] / 2, pdf.y - 18, {
        size: 9.5,
        color: COLOR.brand,
        align: 'center',
    });
    return Buffer.from(await doc.save());
}
