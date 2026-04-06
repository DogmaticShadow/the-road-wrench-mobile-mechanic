require('dotenv').config();

const express  = require('express');
const nodemailer = require('nodemailer');
const cors     = require('cors');
const path     = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (index.html, style.css, main.js, assets/)
app.use(express.static(path.join(__dirname)));

// ── Gmail SMTP Transporter ───────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,   // your Gmail address
    pass: process.env.GMAIL_PASS,   // Gmail App Password (not your login password)
  },
});

// ── Helper: build a clean HTML email ────────────────────────────────────────
function buildEmailHtml(data) {
  const rows = [
    ['First Name',        data.firstName],
    ['Last Name',         data.lastName],
    ['Phone',             data.phone],
    ['Email',             data.email],
    ['Vehicle Year',      data.vehicleYear],
    ['Make',              data.vehicleMake],
    ['Model',             data.vehicleModel],
    ['Mileage',           data.mileage || 'Not provided'],
    ['Service Type',      data.serviceType],
    ['Service Location',  data.serviceLocation],
    ['Issue Description', data.issueDescription],
    ['Preferred Date/Time', data.preferredTime || 'Not specified'],
  ];

  const tableRows = rows.map(([label, value]) => `
    <tr>
      <td style="padding:10px 16px;font-weight:600;color:#555;background:#f7f7f7;border:1px solid #e0e0e0;white-space:nowrap;min-width:160px;">${label}</td>
      <td style="padding:10px 16px;color:#222;border:1px solid #e0e0e0;">${value || '—'}</td>
    </tr>`).join('');

  return `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"/></head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Arial,sans-serif;background:#f2f2f2;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f2f2f2;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.1);">
        <!-- Header -->
        <tr>
          <td style="background:#111;padding:28px 32px;text-align:center;">
            <div style="font-size:22px;font-weight:800;color:#3ddd00;letter-spacing:1px;">THE ROAD WRENCH</div>
            <div style="font-size:13px;color:#aaa;margin-top:4px;letter-spacing:2px;">MOBILE MECHANIC</div>
          </td>
        </tr>
        <!-- Title -->
        <tr>
          <td style="padding:28px 32px 8px;border-bottom:2px solid #3ddd00;">
            <div style="font-size:20px;font-weight:700;color:#111;">📋 New Quote Request</div>
            <div style="font-size:13px;color:#888;margin-top:4px;">Submitted via theroadwrench.com</div>
          </td>
        </tr>
        <!-- Data Table -->
        <tr>
          <td style="padding:24px 32px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
              ${tableRows}
            </table>
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background:#f7f7f7;padding:20px 32px;text-align:center;border-top:1px solid #e0e0e0;">
            <div style="font-size:12px;color:#aaa;">Reply directly to this email to respond to the customer.</div>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// ── POST /send-quote ─────────────────────────────────────────────────────────
app.post('/send-quote', async (req, res) => {
  const {
    firstName, lastName, phone, email,
    vehicleYear, vehicleMake, vehicleModel, mileage,
    serviceType, serviceLocation, issueDescription, preferredTime,
  } = req.body;

  // Basic server-side validation
  const required = { firstName, lastName, phone, email, vehicleYear, vehicleMake, vehicleModel, serviceType, serviceLocation, issueDescription };
  const missing  = Object.entries(required).filter(([, v]) => !v || !String(v).trim()).map(([k]) => k);
  if (missing.length) {
    return res.status(400).json({ success: false, message: `Missing required fields: ${missing.join(', ')}` });
  }

  const customerName = `${firstName} ${lastName}`;
  const subject = `🔧 Quote Request — ${vehicleYear} ${vehicleMake} ${vehicleModel} (${customerName})`;

  const mailOptions = {
    from:     `"The Road Wrench" <${process.env.GMAIL_USER}>`,
    to:       process.env.RECIPIENT_EMAIL || process.env.GMAIL_USER,
    replyTo:  email,
    subject,
    html:     buildEmailHtml(req.body),
    text: `
New Quote Request from ${customerName}
Phone: ${phone} | Email: ${email}

Vehicle: ${vehicleYear} ${vehicleMake} ${vehicleModel} (${mileage || 'mileage not provided'})
Service: ${serviceType}
Location: ${serviceLocation}
Preferred Time: ${preferredTime || 'Not specified'}

Issue:
${issueDescription}
    `.trim(),
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✅ Quote email sent for ${customerName} — ${vehicleYear} ${vehicleMake} ${vehicleModel}`);
    res.json({ success: true, message: 'Quote request sent successfully!' });
  } catch (err) {
    console.error('❌ Email send error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to send email. Please try again or call us directly.' });
  }
});

// ── Catch-all: serve index.html for any unknown route ───────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// ── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🔧 The Road Wrench server running at http://localhost:${PORT}`);
  console.log(`   Gmail User:      ${process.env.GMAIL_USER || '⚠️  Not set (check .env)'}`);
  console.log(`   Recipient Email: ${process.env.RECIPIENT_EMAIL || process.env.GMAIL_USER || '⚠️  Not set'}`);
});
