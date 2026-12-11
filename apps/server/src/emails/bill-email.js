import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** @jsxImportSource react */
import { Container, Font, Html, Heading, Text, Section, Row, Column, Tailwind } from '@react-email/components';
export default function BillEmail(props) {
    const { clinicName, clinicPhone, patientName, billNumber, billDate, total, paid, due, isPaid } = props;
    const rows = [
        ['Bill No.', billNumber],
        ['Date', billDate],
        ['Total amount', total],
        ['Paid', paid],
        ['Balance due', due],
    ];
    return (_jsx(Tailwind, { config: {
            theme: {
                extend: {
                    fontFamily: {
                        display: ['"Barlow"', 'sans-serif'],
                        sans: ['"Figtree"', 'sans-serif'],
                    },
                },
            },
        }, children: _jsxs(Html, { className: "font-sans", children: [_jsx(Font, { fontFamily: "Figtree", fallbackFontFamily: "sans-serif" }), _jsx(Font, { fontFamily: "Barlow", fallbackFontFamily: "sans-serif" }), _jsxs(Container, { className: "bg-white max-w-2xl mx-auto", children: [_jsxs(Section, { className: "bg-[#385246] p-8 text-center text-white", children: [_jsxs(Heading, { className: "font-display text-2xl m-0 text-white", children: ["Your bill from ", clinicName] }), _jsx(Text, { className: "text-lg opacity-90 mb-0 text-white", children: isPaid ? 'Paid in full' : `${due} due` })] }), _jsxs(Section, { className: "p-8", children: [_jsxs(Text, { className: "text-lg mb-6", children: ["Hi ", patientName, ","] }), _jsxs(Text, { className: "text-base mb-6", children: ["Thank you for visiting ", clinicName, ". Your bill is attached to this email as a PDF."] }), _jsx(Section, { className: "bg-gray-50 rounded-lg p-6 mb-6", children: rows.map(([label, value]) => (_jsxs(Row, { className: "mb-3", children: [_jsx(Column, { className: "w-1/3", children: _jsx(Text, { className: "text-sm text-gray-600 font-semibold m-0", children: label }) }), _jsx(Column, { className: "w-2/3", children: _jsx(Text, { className: "text-sm text-gray-900 m-0", children: value }) })] }, label))) }), clinicPhone && (_jsxs(Text, { className: "text-base text-gray-600 mb-4", children: ["Questions about this bill? Call us on ", clinicPhone, "."] })), _jsxs(Text, { className: "text-base", children: ["Best regards,", _jsx("br", {}), _jsx("span", { className: "text-[#385246] font-semibold", children: clinicName })] })] })] })] }) }));
}
