import twilio from 'twilio';

const TYPE_LABELS = {
  update: 'Update',
  cancelled: 'Cancelled',
  rescheduled: 'Rescheduled',
  new_event: 'New Event',
};

function getClient() {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN } = process.env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN) return null;
  return twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
}

// Sends a WhatsApp message to every phone in the list.
// Returns { sent, failed, skipped } — never throws.
export async function sendWhatsAppBlast({ phones, title, description, type }) {
  const client = getClient();
  const from = process.env.TWILIO_WHATSAPP_FROM;

  if (!client || !from) {
    console.warn('[WhatsApp] Twilio not configured (missing TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_WHATSAPP_FROM) — skipping blast');
    return { sent: 0, failed: 0, skipped: true };
  }

  const validPhones = phones.filter(Boolean);
  if (validPhones.length === 0) {
    console.log('[WhatsApp] No phone numbers found for audience — skipping blast');
    return { sent: 0, failed: 0, skipped: false };
  }

  const label = TYPE_LABELS[type] || 'Announcement';
  const body = `*${label}: ${title}*\n\n${description}\n\n— Passion to Serve`;

  const results = await Promise.allSettled(
    validPhones.map(phone =>
      client.messages.create({
        from: `whatsapp:${from}`,
        to: `whatsapp:${phone}`,
        body,
      })
    )
  );

  const sent = results.filter(r => r.status === 'fulfilled').length;
  const failed = results.filter(r => r.status === 'rejected').length;

  results
    .filter(r => r.status === 'rejected')
    .forEach(r => console.error('[WhatsApp] Failed to deliver:', r.reason?.message));

  console.log(`[WhatsApp] Blast complete — sent: ${sent}, failed: ${failed}, total: ${validPhones.length}`);
  return { sent, failed, skipped: false };
}
