// Creates a lead in the clinic's Zoho CRM — the same account, token flow and
// Leads API the website (apps/landing-page/src/lib/zoho.ts) and the
// Ambassador portal use, so academy leads land in the same list the team
// already works from. Needs ZOHO_CLIENT_ID / ZOHO_CLIENT_SECRET /
// ZOHO_REFRESH_TOKEN (same values as the website's).

function splitName(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { firstName: parts[0] || '', lastName: parts[0] || 'Academy Lead' };
  return { firstName: parts.slice(0, -1).join(' '), lastName: parts[parts.length - 1] };
}

async function getAccessToken() {
  const { ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET, ZOHO_REFRESH_TOKEN } = process.env;
  if (!ZOHO_CLIENT_ID || !ZOHO_CLIENT_SECRET || !ZOHO_REFRESH_TOKEN) {
    throw new Error('Zoho is not configured (ZOHO_CLIENT_ID / ZOHO_CLIENT_SECRET / ZOHO_REFRESH_TOKEN missing)');
  }
  const form = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: ZOHO_CLIENT_ID,
    client_secret: ZOHO_CLIENT_SECRET,
    refresh_token: ZOHO_REFRESH_TOKEN,
  });
  const res = await fetch('https://accounts.zoho.in/oauth/v2/token', { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) throw new Error(`Zoho token request failed: ${JSON.stringify(data)}`);
  return data.access_token;
}

/** Phone in the website's format: +91 followed by the 10 digits. */
function formatPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length === 10 ? `+91${digits}` : `+${digits}`;
}

async function createAcademyLead({ name, phone, age, email, address, materialTitle }) {
  const accessToken = await getAccessToken();
  const { firstName, lastName } = splitName(name);
  const description = [
    'PMC Academy — course material download.',
    materialTitle ? `Course material: ${materialTitle}` : null,
    age ? `Age: ${age}` : null,
    address ? `Address: ${address}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const res = await fetch('https://www.zohoapis.in/crm/v8/Leads', {
    method: 'POST',
    headers: { Authorization: `Zoho-oauthtoken ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      data: [
        {
          First_Name: firstName,
          Last_Name: lastName,
          Email: email,
          Phone: formatPhone(phone),
          // "Website" is the source every website lead already carries.
          Lead_Source: 'Website',
          Street: address,
          Description: description,
        },
      ],
      trigger: ['workflow'],
    }),
  });
  const data = await res.json().catch(() => ({}));
  const status = data?.data?.[0]?.status;
  if (!res.ok || status === 'error') throw new Error(`Zoho lead creation failed: ${JSON.stringify(data)}`);
  return data;
}

module.exports = { createAcademyLead };
