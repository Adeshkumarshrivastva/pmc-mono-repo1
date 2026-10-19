type ZohoEnrollmentLeadInput = {
  name: string
  email: string
  mobileNumber: string
  designation: string
  educationalQualification?: string
  currentProfession?: string
  leadSource?: string
}

function getZohoEnvValue(...keys: string[]) {
  for (const key of keys) {
    const value = process.env[key]
    if (value) {
      return value
    }
  }

  return undefined
}

async function getZohoAccessToken() {
  const clientId = getZohoEnvValue(
    'ZOHO_CLIENT_ID',
    'ZOHOCRM_CLIENT_ID',
    'ZOHO_CRM_CLIENT_ID',
  )
  const clientSecret = getZohoEnvValue(
    'ZOHO_CLIENT_SECRET',
    'ZOHOCRM_CLIENT_SECRET',
    'ZOHO_CRM_CLIENT_SECRET',
  )
  const refreshToken = getZohoEnvValue(
    'ZOHO_REFRESH_TOKEN',
    'ZOHOCRM_REFRESH_TOKEN',
    'ZOHO_CRM_REFRESH_TOKEN',
  )

  if (!clientId || !clientSecret || !refreshToken) {
    return null
  }

  const formData = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
  })

  const response = await fetch('https://accounts.zoho.in/oauth/v2/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formData.toString(),
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch Zoho access token: ${response.status}`)
  }

  let data: { access_token?: string }
  try {
    data = (await response.json()) as { access_token?: string }
  } catch {
    throw new Error('Failed to parse Zoho token response')
  }

  if (!data.access_token) {
    throw new Error('Zoho access token missing in token response')
  }

  return data.access_token
}

function getNameParts(name: string) {
  const trimmedName = name.trim()
  const parts = trimmedName.split(/\s+/).filter(Boolean)

  return {
    firstName: parts[0] ?? trimmedName,
    lastName: parts.slice(1).join(' ') || parts[0] || trimmedName,
  }
}

export async function createZohoAmbassadorLead(input: ZohoEnrollmentLeadInput) {
  try {
    const accessToken = await getZohoAccessToken()

    if (!accessToken) {
      return false
    }

    const { firstName, lastName } = getNameParts(input.name)
    const company = getZohoEnvValue('ZOHO_DEFAULT_COMPANY') || 'PMC Ambassador'
    const description = [
      'Ambassador enrollment received from PMC Ambassador portal.',
      `Designation: ${input.designation}`,
      input.educationalQualification
        ? `Educational Qualification: ${input.educationalQualification}`
        : null,
      input.currentProfession
        ? `Current Profession: ${input.currentProfession}`
        : null,
    ]
      .filter(Boolean)
      .join('\n')

    const response = await fetch('https://www.zohoapis.in/crm/v8/Leads', {
      method: 'POST',
      headers: {
        Authorization: `Zoho-oauthtoken ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        data: [
          {
            First_Name: firstName,
            Last_Name: lastName,
            Email: input.email,
            Phone: input.mobileNumber,
            Company: company,
            Lead_Source: input.leadSource ?? 'Ambassador Portal',
            Designation: input.designation,
            Description: description,
          },
        ],
        trigger: ['workflow'],
      }),
    })

    if (!response.ok) {
      const responseText = await response.text()
      throw new Error(`Zoho lead creation failed: ${responseText}`)
    }

    return true
  } catch (error) {
    console.error('Error syncing ambassador lead to Zoho:', error)
    return false
  }
}
