import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** @jsxImportSource react */
import { Container, Font, Html, Heading, Text, Section, Row, Column, Tailwind } from '@react-email/components';
import dayjs from '../lib/dayjs';
export default function TrialSessionEmail({ input }) {
    const { name, phoneNumber, date } = input;
    const formattedDate = dayjs(date).format('DD MMM YYYY, hh:mm A');
    return (_jsx(Tailwind, { config: {
            theme: {
                extend: {
                    fontFamily: {
                        display: ['"Barlow"', 'sans-serif'],
                        sans: ['"Figtree"', 'sans-serif'],
                    },
                },
            },
        }, children: _jsxs(Html, { className: "font-sans", children: [_jsx(Font, { fontFamily: "Figtree", fallbackFontFamily: "sans-serif" }), _jsx(Font, { fontFamily: "Barlow", fallbackFontFamily: "sans-serif" }), _jsxs(Container, { className: "bg-white max-w-2xl mx-auto", children: [_jsxs(Section, { className: "bg-emerald-500 p-8 text-center text-white", children: [_jsx(Heading, { className: "font-display text-2xl m-0 text-white", children: "Trial Session Confirmed" }), _jsx(Text, { className: "text-lg opacity-90 mb-0 text-white", children: "Your trial session has been scheduled" })] }), _jsxs(Section, { className: "p-8", children: [_jsxs(Text, { className: "text-lg mb-6", children: ["Hi ", name, ","] }), _jsx(Text, { className: "text-base mb-6", children: "Thank you for booking a trial session with us. Below are the details:" }), _jsxs(Section, { className: "bg-gray-50 rounded-lg p-6 mb-6", children: [_jsx(Heading, { className: "font-sans text-xl text-gray-900 mb-4", children: "Trial Session Details" }), _jsxs(Row, { className: "mb-3", children: [_jsx(Column, { className: "w-1/3", children: _jsx(Text, { className: "text-sm text-gray-600 font-semibold m-0", children: "Date & Time:" }) }), _jsx(Column, { className: "w-2/3", children: _jsx(Text, { className: "text-sm text-gray-900 m-0", children: formattedDate }) })] }), _jsxs(Row, { className: "mb-3", children: [_jsx(Column, { className: "w-1/3", children: _jsx(Text, { className: "text-sm text-gray-600 font-semibold m-0", children: "Phone:" }) }), _jsx(Column, { className: "w-2/3", children: _jsx(Text, { className: "text-sm text-gray-900 m-0", children: phoneNumber }) })] })] }), _jsx(Text, { className: "text-base text-gray-600 mb-4", children: "Our team will contact you shortly with further details." }), _jsxs(Text, { className: "text-base", children: ["Best regards,", _jsx("br", {}), _jsx("span", { className: "text-emerald-500 font-semibold", children: "Positive Mind Care" })] })] })] })] }) }));
}
