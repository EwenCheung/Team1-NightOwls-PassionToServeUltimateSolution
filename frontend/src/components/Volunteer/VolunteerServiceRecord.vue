<template>
  <div id="volunteer-service-record">
    <div class="rec-page">
      <div class="rec-header">
        <div class="rec-logo-block">
          <img src="@/assets/passiontoserve.png" class="rec-logo-img" alt="Passion to Serve" />
          <div>
            <div class="rec-org">PASSION TO SERVE</div>
            <div class="rec-tagline">Empowering Migrant Workers in Singapore</div>
          </div>
        </div>
        <div class="rec-doc-title">Volunteer Service Record</div>
      </div>

      <div class="rec-divider"></div>

      <div class="rec-meta">
        <div class="rec-meta-row">
          <span class="rec-label">NAME</span>
          <span class="rec-colon">:</span>
          <span class="rec-value">{{ volunteerName || 'Volunteer' }}</span>
        </div>
        <div class="rec-meta-row">
          <span class="rec-label">ORGANISATION</span>
          <span class="rec-colon">:</span>
          <span class="rec-value">Passion to Serve</span>
        </div>
        <div class="rec-meta-row">
          <span class="rec-label">DATE ISSUED</span>
          <span class="rec-colon">:</span>
          <span class="rec-value">{{ issueDate }}</span>
        </div>
      </div>

      <div class="rec-divider"></div>

      <div class="rec-section-title">SERVICE RECORD</div>

      <table class="rec-table">
        <thead>
          <tr>
            <th class="col-activity">ACTIVITY</th>
            <th class="col-date">DATE</th>
            <th class="col-time">TIME</th>
            <th class="col-hours">HOURS COMPLETED</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="cert in certificates" :key="cert.certificate_id">
            <td>{{ cert.title ?? 'Passion to Serve Event' }}</td>
            <td>{{ formatDate(cert.start_ts ?? cert.issued_at) }}</td>
            <td>{{ formatTime(cert.start_ts, cert.end_ts) }}</td>
            <td class="hours-cell">{{ cert.hours }}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr class="total-row">
            <td colspan="3" class="total-label">TOTAL SERVICE HOURS:</td>
            <td class="hours-cell">{{ totalHours }}</td>
          </tr>
        </tfoot>
      </table>

      <div class="rec-footer">
        <div class="rec-sig-block">
          <div class="rec-sig-line"></div>
          <div class="rec-sig-label">Authorised Signatory</div>
          <div class="rec-sig-org">Passion to Serve</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { SG_TZ } from '@/utils/datetime'

defineProps({
  volunteerName: { type: String, default: '' },
  totalHours: { type: Number, default: 0 },
  certificates: { type: Array, default: () => [] },
})

const issueDate = new Date().toLocaleDateString('en-SG', {
  day: 'numeric', month: 'long', year: 'numeric',
})

function formatDate(ts) {
  if (!ts) return '—'
  return new Date(ts).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric', timeZone: SG_TZ })
}

function formatTime(startTs, endTs) {
  if (!startTs) return '—'
  const fmt = (ts) => new Date(ts).toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: SG_TZ })
  return endTs ? `${fmt(startTs)} – ${fmt(endTs)}` : fmt(startTs)
}
</script>

<style scoped>
#volunteer-service-record {
  display: none;
}

@media print {
  #volunteer-service-record.print-active {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 9999;
    background: white;
    font-family: Arial, Helvetica, sans-serif;
  }

  @page {
    size: portrait;
    margin: 0;
  }

  .rec-page {
    padding: 48px 56px;
    min-height: 100vh;
    box-sizing: border-box;
  }

  .rec-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 0;
  }

  .rec-logo-block {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 12px;
  }

  .rec-logo-img {
    width: 56px;
    height: 56px;
    object-fit: contain;
    flex-shrink: 0;
  }

  .rec-org {
    font-size: 22px;
    font-weight: bold;
    color: #6d28d9;
    letter-spacing: 2px;
  }

  .rec-tagline {
    font-size: 11px;
    color: #7c3aed;
    font-style: italic;
    margin-top: 3px;
  }

  .rec-doc-title {
    font-size: 20px;
    font-weight: bold;
    color: #1f2937;
    letter-spacing: 1px;
    align-self: center;
  }

  .rec-divider {
    border: none;
    border-top: 2px solid #374151;
    margin: 12px 0;
  }

  .rec-meta {
    margin: 20px 0;
  }

  .rec-meta-row {
    display: flex;
    gap: 0;
    margin-bottom: 8px;
    font-size: 13px;
    color: #374151;
  }

  .rec-label {
    width: 160px;
    font-weight: bold;
    flex-shrink: 0;
  }

  .rec-colon {
    width: 24px;
    flex-shrink: 0;
  }

  .rec-value {
    flex: 1;
  }

  .rec-section-title {
    font-size: 13px;
    font-weight: bold;
    color: #374151;
    letter-spacing: 1px;
    margin-bottom: 10px;
  }

  .rec-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
    color: #374151;
  }

  .rec-table th {
    text-align: left;
    padding: 8px 10px;
    border-bottom: 2px solid #374151;
    font-weight: bold;
    font-size: 11px;
    letter-spacing: 0.5px;
  }

  .rec-table td {
    padding: 7px 10px;
    border-bottom: 1px solid #d1d5db;
  }

  .col-activity {
    width: 40%;
  }

  .col-date {
    width: 18%;
  }

  .col-time {
    width: 26%;
  }

  .col-hours {
    width: 16%;
  }

  .hours-cell {
    text-align: center;
  }

  .total-row td {
    border-top: 2px solid #374151;
    border-bottom: none;
    font-weight: bold;
    padding-top: 10px;
  }

  .total-label {
    text-align: right;
    padding-right: 16px;
  }

  .rec-footer {
    margin-top: 60px;
  }

  .rec-sig-line {
    width: 200px;
    height: 1px;
    background: #374151;
    margin-bottom: 6px;
  }

  .rec-sig-label {
    font-size: 11px;
    color: #6b7280;
  }

  .rec-sig-org {
    font-size: 11px;
    font-weight: bold;
    color: #374151;
  }
}
</style>
