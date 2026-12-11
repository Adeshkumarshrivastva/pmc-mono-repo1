const express = require('express');
const { createAcademyLead } = require('../utils/zoho');

const router = express.Router();

// POST /api/leads/download — the details form shown before someone's first
// course-material download. Sends the lead to Zoho CRM.
// body: { name, phone, age, email, address, materialTitle? }
router.post('/download', async (req, res) => {
  const { name, phone, age, email, address, materialTitle } = req.body || {};
  const ageNumber = Number(age);
  if (!String(name || '').trim()) return res.status(400).json({ message: 'Name is required' });
  if (!/^[6-9]\d{9}$/.test(String(phone || '').trim())) return res.status(400).json({ message: 'Enter a valid 10-digit phone number' });
  if (!Number.isInteger(ageNumber) || ageNumber < 5 || ageNumber > 120) return res.status(400).json({ message: 'Enter a valid age' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim())) return res.status(400).json({ message: 'Enter a valid email' });
  if (!String(address || '').trim()) return res.status(400).json({ message: 'Address is required' });

  try {
    await createAcademyLead({
      name: String(name).trim(),
      phone: String(phone).trim(),
      age: ageNumber,
      email: String(email).trim(),
      address: String(address).trim(),
      materialTitle: materialTitle ? String(materialTitle).slice(0, 200) : undefined,
    });
    res.json({ ok: true });
  } catch (err) {
    // The visitor filled the form in good faith — never block their download
    // on a CRM hiccup. Log it so a broken Zoho token gets noticed.
    console.error('Academy lead → Zoho failed:', err.message);
    res.json({ ok: true, synced: false });
  }
});

module.exports = router;
