import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
/** @jsxImportSource react */
import { Button, Link, Text } from '@react-email/components';
// Join button plus the plain link (some mail apps drop buttons). The link is missing only when
// Google Calendar couldn't be reached while the booking was being confirmed.
export function MeetingLink({ href }) {
    if (!href) {
        return (_jsx(Text, { className: "text-sm text-gray-900 m-0", children: "The meeting link will be shared with you before the session." }));
    }
    return (_jsxs(_Fragment, { children: [_jsx(Button, { href: href, className: "bg-blue-600 text-white py-2 px-5 rounded text-sm no-underline font-semibold", children: "Join Meeting" }), _jsx(Text, { className: "text-xs text-gray-600 mt-2 mb-0", children: _jsx(Link, { href: href, className: "text-blue-600", children: href }) })] }));
}
