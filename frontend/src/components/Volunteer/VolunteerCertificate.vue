<template>
  <div id="volunteer-certificate">
    <div class="cert-border">
      <div class="cert-inner">
        <div class="cert-header">
          <div class="cert-logo">Passion to Serve</div>
          <div class="cert-tagline">Empowering Migrant Workers in Singapore</div>
        </div>

        <div class="cert-divider"></div>

        <div class="cert-title">Certificate of Voluntary Service</div>

        <div class="cert-body">
          <p class="cert-intro">This is to certify that</p>
          <p class="cert-name">{{ volunteerName || 'Volunteer' }}</p>
          <p class="cert-statement">
            has contributed
            <span class="cert-hours">{{ totalHours }} hour{{ totalHours === 1 ? '' : 's' }}</span>
            of volunteer service to Passion to Serve.
          </p>
        </div>

        <div class="cert-events" v-if="certificates.length > 0">
          <p class="cert-events-heading">Volunteer Sessions</p>
          <table class="cert-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Date</th>
                <th>Hours</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="cert in certificates" :key="cert.certificate_id">
                <td>{{ cert.title ?? 'Passion to Serve Event' }}</td>
                <td>{{ formatDate(cert.start_ts ?? cert.issued_at) }}</td>
                <td>{{ cert.hours }}h</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="cert-footer">
          <div class="cert-sig-block">
            <div class="cert-sig-line"></div>
            <div class="cert-sig-label">Authorised Signatory</div>
            <div class="cert-sig-org">Passion to Serve</div>
          </div>
          <div class="cert-date-block">
            <div class="cert-issued-label">Date Issued</div>
            <div class="cert-issued-date">{{ issueDate }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  volunteerName: { type: String, default: '' },
  totalHours: { type: Number, default: 0 },
  certificates: { type: Array, default: () => [] },
})

const issueDate = new Date().toLocaleDateString('en-SG', {
  day: 'numeric', month: 'long', year: 'numeric',
})

function formatDate(ts) {
  if (!ts) return '—'
  return new Date(ts).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })
}
</script>

<style scoped>
/* Hidden on screen — only visible when printing */
#volunteer-certificate {
  display: none;
}

@media print {
  #volunteer-certificate {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 9999;
    background: white;
    padding: 40px;
    font-family: Georgia, 'Times New Roman', serif;
  }

  .cert-border {
    border: 6px double #6d28d9;
    height: 100%;
    padding: 32px;
    display: flex;
    flex-direction: column;
  }

  .cert-inner {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  .cert-header {
    margin-bottom: 12px;
  }

  .cert-logo {
    font-size: 28px;
    font-weight: bold;
    color: #6d28d9;
    letter-spacing: 2px;
    text-transform: uppercase;
  }

  .cert-tagline {
    font-size: 12px;
    color: #7c3aed;
    margin-top: 4px;
    font-style: italic;
  }

  .cert-divider {
    width: 80%;
    height: 2px;
    background: linear-gradient(to right, transparent, #7c3aed, transparent);
    margin: 16px auto;
  }

  .cert-title {
    font-size: 26px;
    font-weight: bold;
    color: #1f2937;
    letter-spacing: 1px;
    margin-bottom: 32px;
  }

  .cert-body {
    margin-bottom: 28px;
  }

  .cert-intro {
    font-size: 14px;
    color: #6b7280;
    margin: 0 0 8px;
  }

  .cert-name {
    font-size: 36px;
    font-weight: bold;
    color: #6d28d9;
    border-bottom: 2px solid #e5e7eb;
    display: inline-block;
    padding-bottom: 4px;
    margin: 0 0 16px;
    min-width: 280px;
  }

  .cert-statement {
    font-size: 16px;
    color: #374151;
    line-height: 1.6;
    margin: 0;
  }

  .cert-hours {
    font-weight: bold;
    color: #6d28d9;
    font-size: 18px;
  }

  .cert-events {
    width: 100%;
    margin-bottom: 28px;
    text-align: left;
  }

  .cert-events-heading {
    font-size: 13px;
    font-weight: bold;
    color: #6b7280;
    text-transform: uppercase;
    letter-spacing: 1px;
    margin: 0 0 8px;
  }

  .cert-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
    color: #374151;
  }

  .cert-table th {
    text-align: left;
    padding: 6px 8px;
    border-bottom: 1px solid #e5e7eb;
    color: #6b7280;
    font-weight: normal;
    font-style: italic;
  }

  .cert-table td {
    padding: 6px 8px;
    border-bottom: 1px solid #f3f4f6;
  }

  .cert-footer {
    width: 100%;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-top: auto;
    padding-top: 24px;
  }

  .cert-sig-line {
    width: 180px;
    height: 1px;
    background: #374151;
    margin-bottom: 6px;
  }

  .cert-sig-label {
    font-size: 11px;
    color: #6b7280;
  }

  .cert-sig-org {
    font-size: 11px;
    font-weight: bold;
    color: #374151;
  }

  .cert-date-block {
    text-align: right;
  }

  .cert-issued-label {
    font-size: 11px;
    color: #6b7280;
  }

  .cert-issued-date {
    font-size: 13px;
    font-weight: bold;
    color: #374151;
  }
}
</style>
