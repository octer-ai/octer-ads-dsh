# OCTER Ads · DeepSeek Harness 插件

![OCTER Ads · 永久免费 · 广告效果、投放优化与 API 权限控制](https://repository-images.githubusercontent.com/1473021794/550f5915-9107-4c6d-bd86-06d9b51c43b9)

[English](README.en.md)

**永久免费的广告管理和优化插件。** 支持 GPT Ads、Google Ads、Meta Ads、Microsoft Ads、Amazon Ads 和 TikTok Ads。实际投放费用由各平台结算，账号和操作权限由 OCTER API 校验。 [OCTER Ads 官网](https://ads-mcp.octer.ai/)

[用四行模拟数据练习广告复盘](docs/weekly-review.zh.md) · 无需绑定账号，附六个平台的只读提问模板。

## 装好后能做什么

<table>
  <thead>
    <tr>
      <th>项目</th>
      <th colspan="3">说明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>插件详情</strong></td>
      <td colspan="3">授权 OCTER、绑定广告账号，查看各平台的连接状态和当前权限</td>
    </tr>
    <tr>
      <td><strong>左侧栏 OCTER Ads</strong></td>
      <td colspan="3">按平台、账号和日期生成投放报表，查看花费、展示、点击、转化及广告系列明细</td>
    </tr>
    <tr>
      <td><strong>对话</strong></td>
      <td colspan="3">用指标卡、趋势图和明细表呈现投放结果。比较两个周期，找出花费上升或转化下滑的广告系列，并给出优化建议</td>
    </tr>
    <tr>
      <td><strong>报表偏好</strong></td>
      <td colspan="3">保存常用平台、账号和统计周期，方便重复查看周报或复盘同一账号</td>
    </tr>
    <tr>
      <td rowspan="2"><strong>支持的广告平台</strong></td>
      <td><img src="ui/platform-icons/openai.png" width="20" height="20" alt="">&nbsp;GPT Ads</td>
      <td><img src="ui/platform-icons/google-ads.svg" width="20" height="20" alt="">&nbsp;Google Ads</td>
      <td><img src="ui/platform-icons/meta.svg" width="20" height="20" alt="">&nbsp;Meta Ads</td>
    </tr>
    <tr>
      <td><img src="ui/platform-icons/microsoft-ads.png" width="20" height="20" alt="">&nbsp;Microsoft Ads</td>
      <td><img src="ui/platform-icons/amazon-ads.png" width="20" height="20" alt="">&nbsp;Amazon Ads</td>
      <td><img src="ui/platform-icons/tiktok.svg" width="20" height="20" alt="">&nbsp;TikTok Ads</td>
    </tr>
  </tbody>
</table>

连接账号后，可查询该平台返回的投放数据。报表维度、指标和可执行的广告操作取决于平台 API 与账号授权。

Amazon Ads 的 Sponsored Products 报表由平台异步生成，可在投放看板刷新报表进度。

### API 权限控制

OCTER API 会按广告平台和账号校验权限。

| 权限 | 查询与分析 | 广告管理 |
| --- | --- | --- |
| **只读** | 查询账号、广告系列和投放报表，基于数据获取优化建议 | API 拒绝写入 |
| **读写** | 查询账号、广告系列和投放报表，基于数据获取优化建议 | 可执行平台支持且账号已授权的操作 |
| **未授权** | API 拒绝访问 | API 拒绝写入 |

## 界面预览

### 左侧栏投放看板

![DeepSeek Harness 左侧栏中的 OCTER Ads 入口及投放看板](docs/screenshots/harness-sidebar.png)

### 投放报表

![Google Ads 示例报表，包含核心指标、每日花费图表和广告系列明细](docs/screenshots/google-ads-report.png)

截图使用模拟账号和投放数据。

## 安装

1. 在 DeepSeek Harness 打开「插件 → 添加插件」，粘贴 `https://github.com/octer-ai/octer-ads-dsh`。兼容 **0.2.2-rc.5** 和 **0.2.3-alpha.2**。
2. 打开左侧栏 **OCTER Ads**，点击「连接 OCTER」，在同一台电脑的浏览器完成授权。
3. 在 **OCTER** 绑定广告账号。GPT Ads 需要在 OCTER 绑定页填写 GPT Ads Manager 的 Advertiser API Key。

如果先前已连接 OCTER，但看不到 Amazon Ads 或 TikTok Ads 的绑定状态，在插件的「账号连接」中点击「重新授权」，完成后刷新绑定状态。

Web 版可通过 npm 安装。

```sh
dsh plugin --profile web add octer-ads-dsh
```

也可以从 GitHub 源码安装。

```sh
dsh plugin --profile web add github:octer-ai/octer-ads-dsh
```

### 从旧版 OAuth 凭据错误恢复

如果启动日志提示 `octer-ads/legacy-oauth` 的类型 `octer-ads-oauth` 无法识别，请完全退出 Harness，并在本地备份 `~/.dsh/.credentials.yaml`（设置了 `DSH_HOME` 时使用该目录）。在 `records` 下找到 `octer-ads/legacy-oauth`，仅将该项的 `kind: octer-ads-oauth` 改为 `kind: grant`，保留 `payload`。重新打开 Harness 后，将 OCTER Ads 更新到包含此修复的版本。凭据文件含登录令牌，请将备份保存在本机。

## 对话示例

- `ads` — 查看已绑定的平台。
- 「帮我绑定 GPT Ads」或「帮我连接 Google Ads、Meta Ads 和 Microsoft Ads」。
- 「把最近 7 天 Google Ads 的花费、点击和转化做成周报，用折线图展示每日趋势，并附上广告系列明细。」
- 「比较 Meta Ads 最近两周的花费和转化，找出花费上升但转化下滑的广告系列，给出优先排查的建议。」
- 「汇总 Amazon Ads 最近 30 天的投放效果，按广告系列列出花费和点击，并标出花费最高的广告系列。」
- 「帮我绑定 TikTok Ads。绑定完成后，查看最近 7 天各广告系列的花费和点击。」
