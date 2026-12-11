/** @jsxImportSource react */

import { Container, Font, Html, Heading, Text, Section, Row, Column, Tailwind } from '@react-email/components'

type BillEmailProps = {
  clinicName: string
  clinicPhone: string
  patientName: string
  billNumber: string
  billDate: string
  total: string
  paid: string
  due: string
  isPaid: boolean
}

export default function BillEmail(props: BillEmailProps) {
  const { clinicName, clinicPhone, patientName, billNumber, billDate, total, paid, due, isPaid } = props
  const rows: [string, string][] = [
    ['Bill No.', billNumber],
    ['Date', billDate],
    ['Total amount', total],
    ['Paid', paid],
    ['Balance due', due],
  ]

  return (
    <Tailwind
      config={{
        theme: {
          extend: {
            fontFamily: {
              display: ['"Barlow"', 'sans-serif'],
              sans: ['"Figtree"', 'sans-serif'],
            },
          },
        },
      }}
    >
      <Html className="font-sans">
        <Font fontFamily="Figtree" fallbackFontFamily="sans-serif" />
        <Font fontFamily="Barlow" fallbackFontFamily="sans-serif" />

        <Container className="bg-white max-w-2xl mx-auto">
          <Section className="bg-[#385246] p-8 text-center text-white">
            <Heading className="font-display text-2xl m-0 text-white">Your bill from {clinicName}</Heading>
            <Text className="text-lg opacity-90 mb-0 text-white">{isPaid ? 'Paid in full' : `${due} due`}</Text>
          </Section>

          <Section className="p-8">
            <Text className="text-lg mb-6">Hi {patientName},</Text>

            <Text className="text-base mb-6">
              Thank you for visiting {clinicName}. Your bill is attached to this email as a PDF.
            </Text>

            <Section className="bg-gray-50 rounded-lg p-6 mb-6">
              {rows.map(([label, value]) => (
                <Row key={label} className="mb-3">
                  <Column className="w-1/3">
                    <Text className="text-sm text-gray-600 font-semibold m-0">{label}</Text>
                  </Column>
                  <Column className="w-2/3">
                    <Text className="text-sm text-gray-900 m-0">{value}</Text>
                  </Column>
                </Row>
              ))}
            </Section>

            {clinicPhone && (
              <Text className="text-base text-gray-600 mb-4">
                Questions about this bill? Call us on {clinicPhone}.
              </Text>
            )}

            <Text className="text-base">
              Best regards,
              <br />
              <span className="text-[#385246] font-semibold">{clinicName}</span>
            </Text>
          </Section>
        </Container>
      </Html>
    </Tailwind>
  )
}
