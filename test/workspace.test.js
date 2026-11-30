import assert from 'node:assert/strict'
import test from 'node:test'
import { fromToolContent, permissionLabel, summarize } from '../ui/report.js'
import { extractMcp, registerWorkspace } from '../workspace.js'
import { bindingPage } from '../binding.js'

test('aggregates structured report rows and preserves unavailable metrics', () => {
  const rows = [
    { date: '2026-11-22', campaign_id: '1', campaign_name: 'Search', spend: '18.20', clicks: 19, conversions: null },
    { date: '2026-11-21', campaign_id: '1', campaign_name: 'Search', spend: '1.80', clicks: 2, conversions: null },
    { date: '2026-11-22', campaign_id: '2', campaign_name: 'Brand', spend: 0, clicks: 1, conversions: 0 },
  ]
  const payload = { rows }
  assert.deepEqual(fromToolContent({ content: [
    { type: 'text', text: '# Report' },
    { type: 'text', text: JSON.stringify(payload) },
  ] }), payload)
  assert.equal(fromToolContent({ structuredContent: payload }), payload)
  const pending = { state: 'processing', report_id: 'amazon-report' }
  assert.equal(fromToolContent({ structuredContent: pending }), pending)
  assert.deepEqual(summarize(rows), {
    total: { spend: 20, clicks: 22, conversions: 0 },
    days: [
      { date: '2026-11-21', spend: 1.8, clicks: 2 },
      { date: '2026-11-22', spend: 18.2, clicks: 20, conversions: 0 },
    ],
    campaigns: [
      { id: '1', name: 'Search', spend: 20, clicks: 21 },
      { id: '2', name: 'Brand', spend: 0, clicks: 1, conversions: 0 },
    ],
  })
})

test('shows Amazon Ads permissions with campaign controls and TikTok Ads permissions', () => {
  const amazon = {
    platform: 'amazon_ads',
    coverage: 'Octer Amazon Ads connection. Read access and asynchronous Sponsored Products reporting.',
  }
  assert.equal(permissionLabel(amazon), '只读')
  assert.equal(permissionLabel({
    ...amazon,
    coverage: amazon.coverage + ' Campaign pause and activation with explicit approval are available.',
  }), '读写')
  assert.equal(permissionLabel({
    platform: 'tiktok_ads', coverage: 'Octer TikTok Ads connection. Read access.',
  }), '只读')
  assert.equal(permissionLabel({
    platform: 'tiktok_ads', coverage: 'Octer TikTok Ads connection. Read/write access with explicit approval for activation.',
  }), '读写')
})

test('dashboard routes a paginated report through read-only MCP tools and rejects invalid requests', async () => {
  let rpc
  const calls = []
  registerWorkspace({
    provide: (_key, service) => { rpc = service },
    typert: { register() {} },
    tools: {
      get: tool => ({
        async execute(args) {
          calls.push({ tool, args })
          return { structuredContent: { rows: [], state: 'ready' } }
        },
      }),
    },
  })
  const signal = new AbortController().signal
  const input = { action: 'report', platform: 'microsoft_ads', account: '123', start: '2026-11-20', end: '2026-11-22' }
  await rpc.request(input, signal)
  await rpc.request({ ...input, reportId: 'example', cursor: 'next' }, signal)
  assert.deepEqual(calls.map(call => call.tool), ['mcp__ads__get_performance', 'mcp__ads__get_microsoft_ads_report'])
  assert.equal(calls[1].args.cursor, 'next')
  await assert.rejects(rpc.request({ ...input, start: '2026-11-31' }, signal))
  await assert.rejects(rpc.request({ ...input, action: 'write_campaign' }, signal))
  assert.equal(calls.length, 2)
})

test('dashboard polls Amazon Ads by report ID and pages TikTok Ads by date and cursor', async () => {
  let rpc
  const calls = []
  const reportId = 'v1.' + 'a'.repeat(64)
  registerWorkspace({
    provide: (_key, service) => { rpc = service },
    typert: { register() {} },
    tools: {
      get: tool => ({
        async execute(args) {
          calls.push({ tool, args })
          if (tool === 'mcp__ads__get_performance' && args.platform === 'amazon_ads') {
            return { structuredContent: { state: 'processing', report_id: reportId, rows: [] } }
          }
          return { structuredContent: { state: 'ready', rows: [] } }
        },
      }),
    },
  })
  const signal = new AbortController().signal
  const report = { action: 'report', account: '9876543210123456', start: '2026-11-20', end: '2026-11-22' }
  const amazon = { ...report, platform: 'amazon_ads' }
  const tiktok = { ...report, platform: 'tiktok_ads' }
  const pending = await rpc.request(amazon, signal)
  await rpc.request({ ...amazon, reportId: pending.report_id, cursor: '100' }, signal)
  await rpc.request(tiktok, signal)
  await rpc.request({ ...tiktok, cursor: '2:100' }, signal)
  const dates = { start_date: report.start, end_date: report.end }
  const account = { account_id: report.account, limit: 100 }
  assert.deepEqual(calls, [
    { tool: 'mcp__ads__get_performance', args: { platform: amazon.platform, ...account, ...dates } },
    { tool: 'mcp__ads__get_amazon_report', args: { ...account, report_id: reportId, cursor: '100' } },
    { tool: 'mcp__ads__get_performance', args: { platform: tiktok.platform, ...account, ...dates } },
    { tool: 'mcp__ads__get_performance', args: { platform: tiktok.platform, ...account, ...dates, cursor: '2:100' } },
  ])
})

test('dashboard distinguishes query failures from permission errors and empty reports', async () => {
  let rpc
  let failure
  registerWorkspace({
    provide: (_key, service) => { rpc = service },
    typert: { register() {} },
    tools: {
      get: () => ({ async execute() { throw new Error(failure) } }),
    },
  })
  const signal = new AbortController().signal
  const report = { action: 'report', platform: 'google_ads', account: '1234567890', start: '2026-11-01', end: '2026-11-26' }
  failure = 'Tool execution failed: provider_permission_denied: private upstream details'
  await assert.rejects(rpc.request(report, signal), { message: '当前连接无权读取此广告账号。请在 OCTER 检查账号授权。' })
  failure = 'MCP error -32001: Request timed out'
  await assert.rejects(rpc.request(report, signal), { message: 'OCTER 查询超时，请稍后重试。' })

  const empty = { rows: [], state: 'ready' }
  assert.equal(extractMcp({ structuredContent: empty }), empty)
  assert.throws(() => extractMcp({ content: [] }), { message: 'OCTER 没有返回可用的报表数据。' })
  assert.throws(() => extractMcp({ isError: true, content: [{ type: 'text', text: 'provider_rate_limited: details' }] }),
    { message: '广告平台暂时限制查询频率，请稍后重试。' })
  assert.throws(() => extractMcp({ isError: true, content: [{ type: 'text', text: 'report_too_large: upstream details' }] }),
    { message: 'Amazon Ads 报表数据量过大，请缩短查询日期范围。' })
})

test('binding links identify DeepSeek Harness and preserve the selected ad platform', async () => {
  let rpc
  let upstream = 'https://octer.ai/workspace/connectors?ads_platform=meta_ads'
  registerWorkspace({
    provide: (_key, service) => { rpc = service },
    typert: { register() {} },
    tools: {
      get(name) {
        assert.equal(name, 'mcp__ads__connect_platform')
        return { async execute(args) {
          assert.deepEqual(args, { platform: 'meta_ads' })
          return { structuredContent: { url: upstream } }
        } }
      },
    },
  })
  assert.equal(bindingPage, 'https://octer.ai/workspace/ads-mcp/platforms?client=deepseek_harness')
  const input = { action: 'bind', platform: 'meta_ads' }
  const signal = new AbortController().signal
  assert.deepEqual(await rpc.request(input, signal), {
    url: 'https://octer.ai/workspace/connectors?ads_platform=meta_ads&client=deepseek_harness',
  })
  upstream += '&client=deepseek_harness'
  assert.equal((await rpc.request(input, signal)).url, upstream)
  upstream = 'https://external.example.test/bind'
  await assert.rejects(rpc.request(input, signal), /无效的授权链接/)
})
