// Render tests for the operator-facing delivery-stats row on AnnouncementCard.
//
// Rendered via SSR (`renderToString`) rather than a DOM mount so the suite
// needs no jsdom/happy-dom environment — the repo has none configured, and
// these assertions are all about rendered output, not interaction.
import { describe, it, expect, vi } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from '@vue/server-renderer'
import AnnouncementCard from './AnnouncementCard.vue'

// The card only uses `t` for the "New" unread marker; a pass-through keeps
// the test independent of the translation files.
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (key) => key }) }))
vi.mock('@/utils/api', () => ({ apiClient: { get: vi.fn().mockResolvedValue({}) } }))

const render = (props) =>
  renderToString(createSSRApp(AnnouncementCard, { title: 'T', body: 'B', ...props }))

describe('AnnouncementCard delivery stats', () => {
  it('renders no stats row when the props are absent', async () => {
    // Beneficiary and volunteer pages pass neither prop — they must not see
    // how many other people opened an announcement.
    expect(await render({})).not.toMatch(/Read by|Reached no one/)
  })

  it('renders the read count and percentage', async () => {
    const html = await render({ readCount: 12, reach: 40 })
    expect(html).toContain('Read by 12 of 40 (30%)')
    expect(html).toMatch(/width:\s*30%/)
  })

  it('treats reach=0 as a real answer rather than missing data', async () => {
    const html = await render({ readCount: 0, reach: 0 })
    expect(html).toContain('Reached no one yet')
    expect(html).not.toContain('NaN')
  })

  it('does not divide by zero when nobody has read it yet', async () => {
    const html = await render({ readCount: 0, reach: 5 })
    expect(html).toContain('Read by 0 of 5 (0%)')
    expect(html).not.toContain('NaN')
  })

  it('rounds the percentage', async () => {
    expect(await render({ readCount: 7, reach: 9 })).toContain('Read by 7 of 9 (78%)')
  })

  it('stays hidden when only one of the two props is supplied', async () => {
    expect(await render({ readCount: 3 })).not.toMatch(/Read by/)
    expect(await render({ reach: 3 })).not.toMatch(/Read by/)
  })

  it('coexists with the unread marker', async () => {
    expect(await render({ unread: true, readCount: 1, reach: 2 })).toContain('Read by 1 of 2')
  })
})
