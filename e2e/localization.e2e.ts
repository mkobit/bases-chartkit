import { createObsidianPage, expect, getActiveCdpClient, test } from './fixtures/obsidian'
import { evaluateObsidian } from './helpers/evaluate'

test('shows the plugin in the language of Obsidian', async () => {
  const client = await getActiveCdpClient()
  const page = createObsidianPage(client)

  const names = () =>
    evaluateObsidian(page, app => ({
      view: app.internalPlugins.plugins.bases?.instance?.registrations['pie-chart']?.name,
      command: app.commands.commands['bases-chartkit:copy-active-chart-png']?.name,
    })).catch(() => undefined)

  const useLanguage = async (change: string, viewName: string) => {
    await client.evaluate(change)
    await client.send('Page.reload')
    await expect.poll(async () => (await names())?.view, { timeout: 30_000 }).toBe(viewName)
  }

  try {
    await useLanguage("localStorage.setItem('language', 'zh')", '饼图')
    expect((await names())?.command).toContain('将当前图表复制为 PNG')
  } finally {
    await useLanguage("localStorage.removeItem('language')", 'Pie chart')
  }
})
