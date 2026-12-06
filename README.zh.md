<a id="top"></a>

<h1 align="center">Xing</h1>

[English](README.md) · **简体中文**

<p align="center">
  <strong>精确重放已记录的智能体支付决策。有状态检查会<a href="docs/tapeout-verification.md">记录规则执行前后的状态</a>。</strong><br>
  <strong>在 X Layer 分叉上用团队编写的 84 个用例与静态限额比较：<a href="docs/BENCHMARK.md#contract-backed-comparison">Xing 暂缓或拦截了 52 个不安全请求中的 43 个，基线为 17 个</a>。</strong><br>
  <strong>在这些用例中，已部署的规则<a href="docs/BENCHMARK.md#stricter-anomaly-guard-profiles">暂缓了 32 个正常请求中的 24 个</a>。在单独的正常付款测试中，已保存的收款方获得 2 级信任后，<a href="docs/BENCHMARK.md#clean-payment-series">暂缓数从 8/8 降至 0/8</a>。</strong>
</p>

<p align="center">
  <a href="https://drive.google.com/file/d/1Ry5TrgBG3HHjgTI9Aeb2JobT0TByHtce/view?usp=drive_link"><strong>观看演示（2:19）↗</strong></a>
  &nbsp; · &nbsp;
  <a href="https://xing-psi-blond.vercel.app/zh-CN/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19"><strong>重放信任等级重置 ↗</strong></a>
  &nbsp; · &nbsp;
  <a href="https://2-2-478.tapekit.org/">在 DeWEB 上重放 ↗</a>
  &nbsp; · &nbsp;
  <a href="https://xing-psi-blond.vercel.app/zh-CN/app?demo=1">公开演示 ↗</a>
  &nbsp; · &nbsp;
  <a href="https://xing-psi-blond.vercel.app/zh-CN/attack">试一试欺诈场景 ↗</a>
  &nbsp; · &nbsp;
  <a href="#judging-criteria">评审标准</a>
</p>

<p align="center">
  <a href="https://drive.google.com/file/d/1Ry5TrgBG3HHjgTI9Aeb2JobT0TByHtce/view?usp=drive_link"><img src="docs/evidence/video-cover.jpg" width="880" alt="观看 Xing 演示（2 分 19 秒）" /></a>
</p>

<p align="center">
  <sub>X Layer 主网 / TapeOut / USDT0 · 无需钱包即可核查公开证据</sub>
</p>

---

<a id="judging-criteria"></a>

### 评审标准

| 标准 | Xing 如何满足 | 证据 |
| --- | --- | --- |
| 用户价值与商业潜力 | 使用稳定币向供应商付款的小团队可自动处理符合条件的账单，并审核异常请求。团队定价仍处于拟议阶段。 | [商业方案](docs/BUSINESS.md) |
| 创新 | 有状态规则可以撤销收款方积累的信任等级。重放可以看到触发人工审核的具体状态变化。 | [重放信任等级重置](https://xing-psi-blond.vercel.app/zh-CN/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) |
| 生态集成 | TapeOut 执行支付检查，TapeSend 记录状态通知，DeWEB 通过 TapeKit 提供无需钱包的重放。 | [TapeOut 集成](#built-on-tapeout) |
| 产品成熟度与用户体验 | 公开演示呈现真实的 X Layer 请求、通过浏览器钱包批准的结算，以及核验相关通知的方法。 | [公开演示](https://xing-psi-blond.vercel.app/zh-CN/app?demo=1) |
| 演示视频 | 2 分 19 秒的视频说明智能体支付的风险，展示 Xing 如何筛查和重放支付决策，介绍目标客户与拟议定价，并演示 TapeOut、TapeSend 和通过 TapeKit 访问的 DeWEB。 | [观看演示](https://drive.google.com/file/d/1Ry5TrgBG3HHjgTI9Aeb2JobT0TByHtce/view?usp=drive_link) |

核查有状态规则时，需要知道规则执行前的状态。Xing 记录电路检查的输入和输出，也记录有状态检查前后的状态，因此可以在原区块重放。演示中，一笔金额高于往常的请求使收款方的信任等级从 **2 降至 0**。请求等待所有者审核，未转移 USDT0。DeWEB 发布的九个场景共 **255 次电路求值**，结果均与控制台一致，包括记录的锁存器状态。[查看信任等级的变化](https://xing-psi-blond.vercel.app/zh-CN/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) · [核验 DeWEB 重放](deweb/README.md#gateway-coverage)

所有者可以核查请求为何被暂缓，包括决策是否取决于先前付款积累的信任，或账户是否因连续拦截请求而冻结。[支付控制与重放](#four-controls-that-shape-a-payment) · [静态限额与签名前检查工具](docs/BUSINESS.md#competition)

### 30 秒了解 Xing

- **问题。** AI 智能体可能提交错误的付款请求。所有者需要知道是哪条规则放行、暂缓或拦截了请求。[问题依据](#why-this-problem-is-real)
- **Xing 的做法。** 智能体持有仅能提交请求的密钥。Xing 在筛查与结算过程中使用九个 TapeOut 电路，由账户按照所有者的规则付款、暂缓或拦截请求。[账户权限与测试](docs/ASSURANCE.md#invariants-and-threat-model)
- **可重放的内容。** 已发布的重放显示原始电路输入与输出，以及信任阶梯和紧急冻结锁存器的前后状态。[DeWEB 核验](deweb/README.md#gateway-coverage)
- **AI 发票审核。** OpenRouter 将一张合成发票与已保存的供应商匹配，并标记了另一张发票中的收款方不匹配。在单独进行的 X Layer 分叉 MCP 演练中，Xing 暂缓了收款方不匹配的请求，转账金额为零。[模型输出与分叉证据](demos/invoice-review.md)
- **TapeOut 的用途。** 处理器运行电路，TapeSend 记录通知，TapeKit 上的 DeWEB 提供无需钱包的重放。[集成与证据](#built-on-tapeout)

**Xing Bench** · Xing 团队编写了 84 个合成用例，在 X Layer 分叉上与静态限额基线比较。Xing 暂缓或拦截了 **52 个标记为不安全的请求中的 43 个**，基线为 **17 个**。其余 **9 个**被 Xing 付款，包括 4 个先积累信任再提交异常请求的用例、3 个处于或略低于自动付款阈值的用例，以及 2 个参照商业电子邮件欺诈（BEC）模式设计、金额处于允许区间的未授权付款用例。[方法与复现命令](docs/BENCHMARK.md#contract-backed-comparison) · [逐例结果](benchmark/results-v2.json)

对标记为正常的请求，Xing 暂缓了发往首次收款方的 **16/16** 个请求和发往已有付款历史收款方的 **8/16** 个请求。在单独进行的 8 个收款方重复正常付款测试中，前两次请求每次均有 **8/8** 被暂缓。所有者结算前两次付款、收款方获得 2 级信任后，后两次请求每次均为 **0/8** 被暂缓。这些结果来自测试用例。[信任历史与分组结果](docs/BENCHMARK.md#clean-payment-series)

在仓库根目录运行 `npm run bench`，可重新运行测试并与已记录的结果核对。[比较图](https://xing-psi-blond.vercel.app/zh-CN/attack#benchmark) · [运行条件](docs/BENCHMARK.md#reproduce-the-run)

### 筛查配置比较

四种配置均在同一个 X Layer 分叉上运行团队编写的 84 个 v2 用例。标记为不安全的请求被暂缓或拦截时，计为拦下。

| 配置 | 拦下的不安全请求 | 正常请求自动付款 | 正常请求暂缓 | 正常请求拦截 |
| --- | ---: | ---: | ---: | ---: |
| 已部署规则 | 43 / 52 | 8 / 32 | 24 / 32 | 0 / 32 |
| 拦截缺少基准的请求 | 43 / 52 | 8 / 32 | 16 / 32 | 8 / 32 |
| 审核常规付款 | 52 / 52 | 0 / 32 | 32 / 32 | 0 / 32 |
| 审核常规付款并拦截缺少基准的请求 | 52 / 52 | 0 / 32 | 24 / 32 | 8 / 32 |

四项指标之间存在取舍。审核常规付款的配置拦下了已部署规则漏过的 9 个请求，并将原本自动支付的 8 个正常请求全部转为所有者审核。[配置测试方法](docs/BENCHMARK.md#stricter-anomaly-guard-profiles) · [逐例结果](benchmark/results-policies.json)

在调优前编写的 20 个新用例中，当上限分别设为通常金额的 125%、150% 和 175% 时，分别拦下了 **10 个不安全请求中的 9、8 和 7 个**，参考配置拦下 **6 个**。三种配置分别新增 **4、3 和 2 个**正常请求的暂缓。三种配置仍支付了一张虚假的托管服务账单，因为它与真实账单具有相同的筛查输入。[新用例、漏过情况和审核成本](docs/BENCHMARK.md#middle-profiles-on-20-new-cases)

Xing 的支付合约、九个 TapeOut 电路、智能体工具、TapeSend 中继和 DeWEB 重放均在 X Layer TapeOut Accelerate 活动期间构建。[首次提交，2026 年 12 月 3 日](https://github.com/datharnu/xing/commit/e8ea2d27da6bbd4aa358c801e54511991e045248)

**移动端与语言** · 网站提供英文和简体中文。在真实手机上，控制台成功重放了被暂缓付款的全部 8 次电路求值。[英文演示](https://xing-psi-blond.vercel.app/app?demo=1) · [中文演示](https://xing-psi-blond.vercel.app/zh-CN/app?demo=1) · [手机核验证据](docs/evidence/phone-replay.jpg)

<details>
<summary><strong>目录</strong></summary>

- [熟悉的收款方发来一张金额更高的账单](#a-familiar-payee-sends-a-larger-invoice)
  - [为什么这是个实际问题](#why-this-problem-is-real)
- [Xing 为智能体提供仅能提交请求的密钥](#xing-gives-agents-a-request-key)
- [目标用户与盈利方式](#who-its-for-and-how-it-earns)
- [从付款请求到结算凭证](#from-payment-request-to-receipt)
  - [术语](#glossary)
- [各方权限](#what-each-key-can-do)
- [账户设计与开发过程](#why-the-account-works-this-way)
- [影响支付决策的四项控制](#four-controls-that-shape-a-payment)
- [在 X Layer 上验证结果](#verify-a-result-on-x-layer)
- [基于 TapeOut 构建](#built-on-tapeout)
- [现在可以体验什么](#what-you-can-try-today)
- [当前产品范围](#what-xing-leaves-out-by-design)
- [当前限制](#current-limits)
- [在本地运行 Xing](#run-xing-locally)
- [MCP 工具](#mcp-tools)
- [代码和证据](#find-the-code-and-evidence)

</details>

<a id="a-familiar-payee-sends-a-larger-invoice"></a>

## 熟悉的收款方发来一张金额更高的账单

某个小团队使用智能体处理周期性账单。向同一收款方的两笔付款都已完成。下一张账单金额比往常高，所有者希望常规账单自动付款，同时能在这笔资金转出前核查金额。

Xing 的演示中，这笔金额更高的请求将收款方的信任等级从 **2 降至 0**，并进入所有者审核。该请求未转出任何资金。[重放信任等级重置](https://xing-psi-blond.vercel.app/zh-CN/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) · [主网交易](https://www.oklink.com/x-layer/tx/0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19)

主网上有两种付款路径。**请求 #5** 符合有效授权，**0.04 USDT0** 在筛查的同一笔交易中支付。**请求 #11** 暂缓支付 **0.01 USDT0**，直到所有者通过浏览器钱包批准。TapeSend 记录了两条通知。[同一交易中的结算凭证](https://xing-psi-blond.vercel.app/zh-CN/app?tx=0x7a365daa51257acfa9d6555ea37310843d50b79a297de5a01cc07e918b91313d) · [所有者批准与通知](docs/separate-recipient.md#request-11-and-automatic-telegram-alerts) · [权限不变量与回滚测试](docs/ASSURANCE.md)

<a id="why-this-problem-is-real"></a>

### 为什么这是个实际问题

- **商业电子邮件欺诈（BEC）**可能通过可信度很高的消息诱使人批准欺诈付款。FBI 互联网犯罪投诉中心记录的 BEC 损失在 2025 年为 **30.5 亿美元**，2024 年为 **27.7 亿美元**。[FBI 2025 年 IC3 年报](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf#page=26)
- **受访机构普遍面临支付欺诈。** AFP 在 2026 年对 465 名企业财务专业人士进行调查，**76%** 的受访机构报告在 2025 年遇到支付欺诈或欺诈企图，**74%** 表示受到 BEC 影响。[AFP 2026 年支付欺诈与控制调查](https://www.financialprofessionals.org/training-resources/resources/survey-research-economic-data/Details/payments-fraud) · [主要发现](https://www.truist.com/content/dam/truist-bank/us/en/documents/info/cci/2026-afp-payments-fraud-control-survey-report-key-highlights.pdf#page=6)
- **欺诈投诉中已出现 AI。** FBI 2025 年报告记录了 **22,364 件**涉及 AI 的投诉，申报损失为 **8.93 亿美元**。该数量取决于投诉人能否识别并报告 AI 的参与。[FBI 2025 年 IC3 年报](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf#page=39)
- **支付智能体带来新的风险。** 研究人员演示了提示注入如何影响一个基于 Google Agent Payments Protocol 的实验性购物智能体。德意志银行和蚂蚁数科建议，机构应能够审核智能体如何使用支付权限，并能撤销这些权限。[2026 年 1 月预印本](https://arxiv.org/abs/2601.22569) · [批发金融中的智能体支付](https://corporates.db.com/files/documents/publications/2026/Agentic-payments-in-wholesale-finance.pdf#page=13)

一位外部测试者连接钱包并体验了控制台。对方认为整体流程清晰，希望增加面向首次使用者的引导，并表示在对安全性和可靠性更有信心后会考虑真实付款，也列出了愿意付费的条件。这是一次早期测试，尚无付费承诺。[原文反馈](docs/customer-log.md#6-december-2026--outside-tester-feedback)

<a id="changed-after-user-testing"></a>
<a id="user-testing-and-onboarding-changes"></a>

### 用户测试与首次付款引导

- **引导改进于 2026 年 12 月 6 日 04:35（西非时间）提交。** 首次付款引导标出了资金、收款人簿和智能体入口。工作区说明了存款、收款方设置、筛查和批准或拒绝的效果。这些引导提供英文和简体中文。[引导改进提交](https://github.com/datharnu/xing/commit/5b0406b443592082fbd60248d1359f80dc2c9c17)
- **反馈日志于 2026 年 12 月 6 日 04:36（西非时间）提交。** 测试者希望为首次使用者更清楚地说明各项操作的作用。日志记录了反馈日期，具体时间未记录。[原文反馈](docs/customer-log.md#6-december-2026--outside-tester-feedback) · [反馈日志提交](https://github.com/datharnu/xing/commit/6b21d61658add0fd36eaf07c18377daa7b298896)

<a id="xing-gives-agents-a-request-key"></a>

## Xing 为智能体提供仅能提交请求的密钥

智能体使用仅能提交请求的密钥提交收款地址和金额，并以 OKB 支付链上手续费。演示中的智能体持有 0 USDT0，其密钥无权直接转移 Xing 账户的资金。账户可按所有者的规则结算符合条件的付款。[智能体权限与记录证据](docs/ASSURANCE.md)

Xing 在 X Layer 上使用九个 TapeOut 电路筛查请求和验证结算。账户记录决策，然后自动付款、暂缓以待所有者审核，或拦截请求。匹配校验器验证结算的收款方和金额与请求记录一致。可以从链上重放已记录的电路求值，包括有状态规则的前后状态。[账户实现](src/XingAccount.sol) · [核验指南](docs/VERIFY.md)

[打开公开演示](https://xing-psi-blond.vercel.app/zh-CN/app?demo=1) · [在 DeWEB 上重放](https://2-2-478.tapekit.org/)

<a id="who-its-for-and-how-it-earns"></a>

## 目标用户与盈利方式

### 目标用户

Xing 最初面向已使用稳定币向供应商付款的小型运营和采购团队。拟议的个人计划面向独立创业者。智能体平台可以通过 SDK 或 MCP 服务提供付款请求和凭证核查功能。[目标客户与早期市场信息](docs/BUSINESS.md)

### 拟议收入模式

拟议定价包括**个人免费**、**团队每月 29 美元**，以及团队 **每条已记录的筛查请求收费 0.005 USDT0**，从预存的费用余额扣除，拟按 **70% 给 Xing、30% 给符合条件的电路设计者** 分成。若按 1 USDT0 等于 1 美元计算，团队每月筛查 1,000 次，示例费用约为 34 美元。定价尚未经过验证，公开演示免费。共同审批和面向客户的收费仍在计划中。[拟议定价与单位经济模型](docs/BUSINESS.md#proposed-pricing)

**已在 X Layer 主网验证。** 2026 年 12 月 6 日，团队使用独立的预付费模块为第 12 号请求的筛查扣除 **0.005 USDT0**，退出时向账户所有者退回未使用的 **0.005 USDT0**。付款请求仍处于待审批状态。此次测试由团队出资，未产生客户收入。[扣费凭证](https://www.oklink.com/x-layer/tx/0x5c65120942d707b86926eaa2f84809545ea2f6040e3e7655032699d2cebd69ed) · [退款凭证](https://www.oklink.com/x-layer/tx/0x20eddb8bdfddc2281c5cce9601cdae4ff2f0115cc2fb454a41d3fdc1617b66fe) · [测试记录](docs/screening-fee.md#mainnet-test-record)

### 用户付费并持续使用的理由

- **减少可避免的支付损失。** 避免向错误对象或按虚高金额付款的价值，取决于账单金额以及所有者发现异常的频率。[测算示例](docs/BUSINESS.md#proposed-pricing-example)
- **积累可复用的付款规则。** 账户可以积累收款历史、信任等级和支付授权，供所有者授权更多常规付款自动执行，并集中审核异常请求。
- **保留可核查的记录。** 财务和审计团队可以检查链上凭证，在原区块重放已记录的电路决策。

### 替代方案、市场反馈与推广

[竞品比较](docs/BUSINESS.md#competition) · [早期市场反馈](docs/BUSINESS.md#demand-evidence) · [推广计划](docs/BUSINESS.md#go-to-market)

<a id="from-payment-request-to-receipt"></a>

## 从付款请求到结算凭证

```mermaid
flowchart TD
    agent["智能体提交付款请求"] --> account["Xing 账户通过 TapeOut 筛查"]
    account -->|符合条件| pay["付款并记录凭证"]
    account -->|需要批准| hold["暂缓，等待所有者审核"]
    account -->|触发拦截规则| block["拦截付款"]
    hold -->|所有者批准| pay
    pay -.-> alert["TapeSend 状态通知"]
    hold -.-> alert
    block -.-> alert
```

账户持有 USDT0 并执行规则。请求通过筛查、收款方已保存，且有效授权或已积累的信任允许该金额时，才可能自动付款。账户还会检查余额是否足够。所有者可以批准或拒绝待审请求。结算时，匹配校验器将转账与记录的收款方和金额进行比对。[账户请求与结算代码](src/XingAccount.sol)

账户通过 `Decision` 事件记录电路输入与原有锁存器状态，并通过 `LatchState` 事件记录已验证的新状态。网页控制台利用这些记录检查与重放决策。独立中继通过 TapeSend 发布状态通知。[重放核验](docs/tapeout-verification.md) · [TapeSend 投递](docs/tapesend.md)

<a id="glossary"></a>

<details>
<summary><strong>术语</strong></summary>

- **信任等级**是已保存的收款方通过正常付款积累的链上等级。收款活动变化时，等级可能下降。
- **支付授权（Mandate）**是由所有者批准、针对特定收款方的付款权限，设有限额和到期时间。
- **通知提交密钥（Crier key）**负责签署通知提交交易并支付其手续费。
- **通知校验合约（Herald）**将通知与 Xing 记录的请求状态核对后，再通过 TapeSend 发布。
- **最小单位（Base unit）**是代币不可再分的最小金额。USDT0 有六位小数，1 个最小单位等于 0.000001 USDT0。

</details>

<a id="what-each-key-can-do"></a>

<details>
<summary><strong>各方权限</strong></summary>

| 角色 | 权限 | 证据说明 |
| --- | --- | --- |
| 智能体密钥 | 向账户提交收款地址和金额。 | 账户接受指定智能体的请求。自动付款必须通过账户的资格检查。[请求代码](src/XingAccount.sol#L191-L237) |
| 所有者密钥 | 设置付款规则，批准或拒绝待审请求，并提取账户资金。 | 合约对这些调用检查所有者权限。[账户代码](src/XingAccount.sol) · [权限不变量](docs/VERIFY.md) |
| Xing 账户 | 持有 USDT0，通过 TapeOut 执行规则求值，并结算符合条件的请求。 | 注册表固定已发布电路的哈希，账户检查结算是否与记录的付款一致。[注册表与账户代码](src/) · [电路发布记录](deployments/xlayer.json) |
| 通知提交密钥 | 通过受限的通知校验合约提交通知。 | 该合约限制调用者身份，并在发送到 TapeSend 前核对载荷与已记录请求。[通知校验合约代码](src/XingCrierHerald.sol) · [投递证据](docs/tapesend.md) |

[SDK 与 MCP 工具](docs/agent-integration.md)可提交请求、读取凭证。[网页控制台](web/)支持所有者操作与公开核查。[DeWEB](deweb/)将无需钱包的重放打包供 TapeKit 访问。

</details>

<details>
<summary><strong>主网地址与决策记录</strong></summary>

X Layer 主网，链 ID 为 **196**。

- [电路注册表](https://www.oklink.com/x-layer/address/0x9f59cea87795ee8eaae629ab3ce3315a0a3fb46c) · `0x9f59cea87795ee8eaae629ab3ce3315a0a3fb46c`
- [Xing 工厂合约](https://www.oklink.com/x-layer/address/0x921f01d00b2b8f60c5aaad60bdfaebcd8e3fbe88) · `0x921f01d00b2b8f60c5aaad60bdfaebcd8e3fbe88`
- [演示账户](https://www.oklink.com/x-layer/address/0xc4caddfec442d6de398e54edebd43c22cef02a5b) · `0xc4caddfec442d6de398e54edebd43c22cef02a5b`

原始[主网演示记录](deployments/xlayer-demo.json)包含六个请求和三笔独立的人工结算。另有一笔自动结算在提交请求的同一笔交易中执行。共重放 255 次电路求值，其中 208 次是四笔结算中的匹配校验。`Decision` 事件携带输入与原有锁存器状态，`LatchState` 携带经过验证的新状态。[核验说明](docs/tapeout-verification.md)

</details>

<a id="what-was-built-when"></a>
<a id="why-the-account-works-this-way"></a>

## 账户设计与开发过程

1. **将付款权限留在账户内。** 智能体提交请求。账户持有 USDT0，所有者控制支出权限、人工批准和提款。该权限分离机制于 2026 年 12 月 3 日实现。[请求与结算提交](https://github.com/datharnu/xing/commit/a268a0f)
2. **固定检查规则并记录状态变化。** Xing 于 2026 年 12 月 3 日开始编写电路规范和演练，同日加入有状态筛查与重放。记录输入和锁存器状态后，任何人都能在原区块重复检查。[首次提交](https://github.com/datharnu/xing/commit/e8ea2d27da6bbd4aa358c801e54511991e045248) · [有状态筛查与重放提交](https://github.com/datharnu/xing/commit/896de6d)
3. **独立投递支付通知。** 账户记录付款结果，独立中继根据记录发送状态通知。托管中继于 2026 年 12 月 3 日加入，通知与 DeWEB 重放的核验记录于 12 月 4 日完成。[中继提交](https://github.com/datharnu/xing/commit/7d044c1) · [核验提交](https://github.com/datharnu/xing/commit/5dc842a)

<a id="what-makes-xing-different"></a>
<a id="four-controls-that-shape-a-payment"></a>

## 影响支付决策的四项控制

- **权限分离（Capability Separation）。** 智能体密钥可以请求付款，由账户合约决定资金是否转移。[合约权限](src/XingAccount.sol#L187-L241) · [重放智能体请求](https://xing-psi-blond.vercel.app/zh-CN/app?tx=0x3a29dff052fc5fae0c185651de1ae651c238663b99e9e177d369abec8ff00fcf)
- **匹配校验器（Match Verifier）。** 结算必须与请求中记录的收款方和金额一致。[电路证书](https://xing-psi-blond.vercel.app/zh-CN/certificates#match-verifier-byte) · [结算重放](https://xing-psi-blond.vercel.app/zh-CN/app?tx=0xbbfb35adf81d78c7f0a6038798437b4898c71fd4606416267294bcae65a4e0cc)
- **信任阶梯（Trust Ladder）。** 已保存的收款方可以在链上积累或失去信任，重放会显示变化前后的等级。[电路证书](https://xing-psi-blond.vercel.app/zh-CN/certificates#trust-ladder) · [重放信任等级重置](https://xing-psi-blond.vercel.app/zh-CN/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19)
- **紧急冻结锁存器（Panic Latch）。** 风险窗口内连续拦截请求可能冻结账户。[电路证书](https://xing-psi-blond.vercel.app/zh-CN/certificates#panic-latch) · [记录的锁存器状态](https://xing-psi-blond.vercel.app/zh-CN/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) · [本地冻结测试](docs/VERIFY.md)

<a id="verify-a-result-on-x-layer"></a>

<details>
<summary><strong>在 X Layer 上验证结果</strong></summary>

| 核验内容 | 交易、页面或命令 | 证据说明 |
| --- | --- | --- |
| 智能体密钥无法直接转移 Xing 资金 | `forge test --offline --match-contract XingAgentInvariant` · [权限代码](src/XingAccount.sol#L187-L241) | 智能体可以提交请求。人工结算和提款需要所有者权限。 |
| 所有者可以结算被暂缓的请求 | [请求](https://www.oklink.com/x-layer/tx/0x3a29dff052fc5fae0c185651de1ae651c238663b99e9e177d369abec8ff00fcf) · [结算重放](https://xing-psi-blond.vercel.app/zh-CN/app?tx=0xbbfb35adf81d78c7f0a6038798437b4898c71fd4606416267294bcae65a4e0cc) | 请求进入待审。另一笔交易按记录的收款方和金额结算。 |
| 支付授权可使符合条件的请求自动付款 | [自动付款](https://www.oklink.com/x-layer/tx/0x7a365daa51257acfa9d6555ea37310843d50b79a297de5a01cc07e918b91313d) · [超限请求](https://www.oklink.com/x-layer/tx/0x2faf61b6513f8e10d8697be474b5bf66cd50586b182a7edd1e356cd430a30d23) | 符合条件的请求自动付款。随后一笔超过授权限额的请求进入待审。 |
| 收款行为变化可撤销已积累的信任 | [重放信任等级重置](https://xing-psi-blond.vercel.app/zh-CN/app?tx=0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19) | 信任等级从 **2 降至 0**，请求保持待审。 |
| 硬性限额可阻止付款 | [请求 #8](https://www.oklink.com/x-layer/tx/0x85ad71c61e97501a2616c911fa3ca4af5c9dd1efd7d4508b33bd153af1b3d85a) · [拦截通知](https://www.oklink.com/x-layer/tx/0x35fcb4fa53e2b0c5b445310258f0eea47b2a9e1b6b2258d125a0f2e7a6f23fee) | 超过单笔限额 1 个 USDT0 最小单位的请求被拦截，通知单独记录。 |
| 已发布的电路求值与控制台一致 | [DeWEB 重放](https://2-2-478.tapekit.org/) · `node deweb/verify-published.mjs` | 已发布的九个场景共 **255 次**电路求值，全部一致，包括记录的锁存器状态。从 DeWEB 读回的数据与 **单分块、7,350 字节**的构建产物一致。[读回证据](deweb/README.md) |
| 可以核验 TapeSend 投递 | [Xing 收件箱](https://xing-psi-blond.vercel.app/zh-CN/inbox) · [摘要证据](docs/tapesend.md#inbox-digest-readback) | **8 条通知**与收件箱中存储的摘要一致。 |

已发布的 DeWEB 页面涵盖请求 #1–#6，以及请求 #1–#3 的三笔独立结算。请求 #5 在提交请求的同一笔交易中结算。包括 #11 在内的后续请求可在[网页控制台](https://xing-psi-blond.vercel.app/zh-CN/app?demo=1)重放。[场景范围](deweb/README.md) · [主网请求哈希](docs/submission.md) · [核验命令](docs/VERIFY.md)

</details>

<a id="built-on-tapeout"></a>

## 基于 TapeOut 构建

### 使用的 TapeOut 功能及用途

| 功能 | Xing 的用途 |
| --- | --- |
| 电路 | 编码支出限额、重复账单、收款方风险、信任、冻结和转账匹配。 |
| 处理器 | 在筛查和结算时于 X Layer 运行已发布的电路。 |
| TapeSend | 向所有者收件箱投递待审、拦截和已结算通知。 |
| DeWEB | 在 X Layer 发布已记录场景的重放页面。 |
| TapeKit | 让用户在浏览器打开 DeWEB 重放，无需钱包。 |

电路可以在原区块独立重放，包括信任阶梯和紧急冻结锁存器等依赖历史状态的规则。[核验说明](docs/tapeout-verification.md)

Xing 的公开收件箱直接根据 X Layer 上的 Hub 核验 TapeSend 投递，包括待审、拦截和已结算的示例。8 条已投递的通知与其存储的摘要一致。[核验已结算通知](https://xing-psi-blond.vercel.app/zh-CN/inbox#settled-alert) · [摘要与客户端兼容性证据](docs/tapesend.md#inbox-digest-readback)

<a id="mainnet-deployment"></a>

### 处理器和电路 ID

九个电路均在 X Layer 主网（链 ID **196**）的处理器 `0x5817b9cd1c6bff45934f4c184734be5d95e20e5a` 上运行。[在区块浏览器中查看处理器](https://www.oklink.com/x-layer/address/0x5817b9cd1c6bff45934f4c184734be5d95e20e5a)

| ID | 电路 | 检查内容 |
| ---: | --- | --- |
| 1 | 收款人簿（Payee Book） | 收款方是否已保存、处于冷却期或被拦截 |
| 2 | 支出窗口（Spend Window） | 单笔、每日和自动支出限额 |
| 3 | 重复请求检查（Duplicate Guard） | 近期请求中是否出现过相同的收款方与金额 |
| 4 | 授权检查（Mandate Check） | 所有者的付款授权是否涵盖当前请求 |
| 5 | 匹配校验器（Match Verifier） | 结算的收款方与金额是否和记录一致 |
| 6 | 异常检查（Anomaly Guard） | 金额是否超出收款方的通常区间 |
| 7 | 频率检查（Velocity Guard） | 当前窗口收到的请求数 |
| 8 | 信任阶梯（Trust Ladder） | 正常付款、异常和拒绝如何改变收款方的信任等级 |
| 9 | 紧急冻结锁存器（Panic Latch） | 是否应因连续拦截而冻结账户 |

<a id="what-you-can-try-today"></a>

## 现在可以体验什么

- **追踪一笔付款。** 公开控制台显示请求、付款或暂缓或拦截的原因，以及结算后的凭证。在团队执行的测试中，请求 #10 的收款方与演示所有者和智能体均为不同地址。[公开演示](https://xing-psi-blond.vercel.app/zh-CN/app?demo=1) · [独立收款地址证据](docs/separate-recipient.md)
- **无需钱包即可重放。** 链上的 DeWEB 构建大小为 7,350 字节，存放在一个分块中。九个场景涵盖 255 次电路求值，包括锁存器状态。控制台也可以重放后续凭证。[DeWEB 重放](https://2-2-478.tapekit.org/) · [手机核验证据](docs/evidence/phone-replay.jpg)
- **体验策略目录。** Xing 的有限范围编译器可为异常检查生成四种 TAP-02 电路配置。它对照预期行为及已部署规则检查每种配置的全部八个输入，记录网表哈希与结果。可以在公开目录模拟配置并下载证书。[公开目录](https://xing-psi-blond.vercel.app/zh-CN/policies) · [编译器与分叉演练](docs/pilot-readiness.md#replay-a-compiled-policy)
- **核验一条通知。** Xing 收件箱展示待审、拦截和已结算示例，并与链上的 TapeSend 收件箱核对摘要。[打开收件箱](https://xing-psi-blond.vercel.app/zh-CN/inbox) · [投递证据](docs/tapesend.md)
- **运行防御性发票演示。** 只读 OpenRouter 审核标记了合成发票中的收款方不匹配。单独进行的公开 MCP 演练验证了 Xing 暂缓该请求且收款方到账为零，并重放了对照与异常场景的全部 68 次决策。[运行命令](demos/invoice-review.md) · [MCP 与 TapeOut 证据](demos/payment-control.evidence.json)
- **查看自动手机通知。** 演示所有者确认通过 Telegram 收到了请求 #11 的两条消息。公开的 TapeSend 链接可验证待审和已结算记录。[手机通知和结算证据](docs/separate-recipient.md#request-11-and-automatic-telegram-alerts)
- **安装 SDK 和 MCP 服务。** 在 Node.js 20 或以上运行 `npm install xing-sdk@0.1.0 xing-mcp@0.1.0`。在 stdio 客户端中使用 `npx --yes xing-mcp@0.1.0` 启动无需钱包的 MCP 服务。[快速开始](docs/agent-integration.md#60-second-quickstart) · [已测试的工具](docs/PUBLISH.md#verified-public-install)

[只读控制台](https://xing-psi-blond.vercel.app/zh-CN/app?account=0xc4caddfec442d6de398e54edebd43c22cef02a5b) · [发票挑战](https://xing-psi-blond.vercel.app/zh-CN/attack) · [简体中文主页](https://xing-psi-blond.vercel.app/zh-CN) · [公开状态页](https://xing-psi-blond.vercel.app/zh-CN/status)

<a id="what-xing-deliberately-does-not-do"></a>
<a id="what-xing-leaves-out-by-design"></a>

## 当前产品范围

- **第三方上架、购买及在线启用策略。** 目录为只读，展示 Xing 编译器的产物。主网账户使用九个固定的电路。启用候选电路需要兼容的注册表，以及所有者明确选择。[目录与部署范围](docs/pilot-readiness.md#replay-a-compiled-policy)
- **智能体转账权限。** 仅能提交请求的密钥将转账权限保留给账户规则与所有者。[权限检查](src/XingAccount.sol#L187-L241)
- **客户收费与多所有者审批。** 正式收费、电路设计者分成和多所有者审批仍在计划中。[拟议价格](docs/BUSINESS.md)

<a id="threat-model-and-limitations"></a>
<a id="current-limits"></a>

<details>
<summary><strong>当前限制</strong></summary>

- **安全保障。** Xing 尚未经过第三方审计。已发布的电路网表已接受测试，并在有限输入和锁存器初始状态的全集上，与仓库中的参考函数进行了穷举验证。[验证范围与威胁模型](docs/ASSURANCE.md)
- **已部署的账户版本。** 主网演示账户的运行字节码与从 `896de6d` 构建的字节码逐字节一致。主网注册表与两个固定版本的构建结果均一致。支持密钥轮换的 `0081fea` 账户曾在分叉部署，一笔经所有者批准的付款重放与记录的全部 60 次决策一致。[运行字节码哈希](docs/VERIFY.md#live-bytecode-and-pinned-source) · [分叉重放](docs/VERIFY.md#current-source-fork-replay)
- **演示规模。** 主网证据使用小额测试资金。书面反馈只涵盖一次控制台测试，未包含使用 Xing 付款或为产品付费的承诺。[书面反馈](docs/customer-log.md#6-december-2026--outside-tester-feedback) · [单独记录的主网凭证](docs/VERIFY.md#second-account-mainnet-receipts)
- **TapeSend 与生态范围。** Xing 的收件箱核验 Hub 的摘要。仓库包含针对官方客户端 Hub 固定配置不匹配的诊断补丁，且已有测试。恢复消息显示仍需上游审查。评估过的外部电路只有一位输出，而 Xing 的插槽需要两位。[TapeSend 变通方法与补丁](docs/tapesend.md#official-client-compatibility-report) · [FabX、TapeCode 与外部电路评估](docs/ecosystem-fit.md)
- **浏览器签名。** 使用测试钱包适配器在临时 X Layer 分叉上验证了账户创建、存款、钱包切换、批准与转账。主网上，演示所有者确认通过浏览器钱包批准了请求 #11。其凭证显示实际向指定收款方转账 0.01 USDT0。[浏览器演练](docs/pilot-readiness.md#browser-rehearsal) · [请求 #11 证据](docs/separate-recipient.md#request-11-and-automatic-telegram-alerts)
- **运行风险。** 智能体密钥泄露后，攻击者仍能提交请求，并触发满足所有者限额、授权和硬性上限的付款。通知提交密钥泄露可能影响投递，RPC 故障可能中断实时读取或重放。[威胁模型](docs/ASSURANCE.md) · [智能体恢复](docs/pilot-readiness.md#replace-a-request-only-key) · [中继限制](docs/tapesend.md)

[比较静态支出限额、会话密钥、签名前检查工具和 Request Finance](docs/BUSINESS.md#competition) · [安全保障](docs/ASSURANCE.md) · [核验](docs/VERIFY.md) · [完整限制](LIMITS.md) · [评审检查清单](JUDGES.md)

</details>

<a id="run-locally"></a>
<a id="run-xing-locally"></a>

<details>
<summary><strong>在本地运行 Xing</strong></summary>

运行控制台需要 Git 和 Node.js 22。执行检查需要 Python 3 和 Foundry。运行 `forge --version` 确认当前的 `forge` 是 Foundry CLI。

1. **克隆仓库。**

   ```sh
   git clone https://github.com/datharnu/xing.git
   cd xing
   ```

2. **启动控制台。** 在仓库根目录中按 Web 锁文件安装依赖，然后启动开发服务器。

   ```sh
   npm --prefix web ci
   npm --prefix web run dev
   ```

   打开 Next.js 输出的本地网址，加上 `/zh-CN/app?demo=1`，即可无需连接钱包查看记录的请求。打开 `/zh-CN/inbox` 查看 TapeSend 通知，或打开 `/zh-CN/certificates` 查看电路哈希。实时读取和重放需要能够访问 X Layer RPC。可以在服务器端设置 `XLAYER_RPC_URL` 更换端点。[托管配置](docs/hosting.md)

3. **检查合约和电路真值表。** 在第二个终端里，从仓库根目录运行以下命令。Foundry 使用测试替身运行本地合约测试，Python 命令检查电路输出和状态转换。

   ```sh
   forge test --offline
   python3 -B -m unittest discover -s circuits -v
   python3 -B circuits/prove.py
   ```

   Foundry 的离线运行需要已缓存的 Solidity 编译器。首次安装时，在有网络的环境中运行 `forge test` 下载编译器。参阅[安全保障说明](docs/ASSURANCE.md)了解预期覆盖范围，以及[分叉演练](docs/separate-recipient.md)了解如何在本地 Anvil 分叉上使用已部署的处理器进行测试。

4. **试用智能体工具。** 从 npm 安装 SDK 和 MCP 服务。按默认演示配置启动 MCP 服务，调用 `xing_status` 查询请求 `1`。[安装说明](docs/agent-integration.md#60-second-quickstart) · [只读 MCP 配置](docs/agent-integration.md#mcp)

</details>

<a id="mcp-tools"></a>

<details>
<summary><strong>MCP 工具</strong></summary>

安装的服务默认以只读方式访问公开演示账户。[MCP 配置](docs/agent-integration.md#mcp)

| 工具 | 功能 | 是否需要密钥 |
| --- | --- | --- |
| `xing_status` | 读取请求的当前状态。 | 否 |
| `xing_preflight` | 模拟付款请求，不广播交易。 | 否 |
| `xing_receipt` | 核验结算凭证，或返回终态。请求区块可选，搜索范围为当前区块往前最多 12,000 个区块。可提供结算交易哈希进行直接核验。 | 否 |
| `xing_request` | 提交可能符合自动付款条件的请求。 | 是，使用已登记且仅能提交请求的智能体密钥 |

#### 预检结果

- `blocked` — 模拟的请求被账户规则拦截。
- `pending` — 模拟的请求等待所有者审核。
- `settled` — 模拟的请求自动付款。
- `expired` — 模拟的请求已过审核期限。
- `unlisted_payee` — 未在收款人簿找到已配置的记录，且 RPC 无法确认模拟决策。
- `outcome_unavailable` — 收款方已有配置记录，但 RPC 无法确认模拟决策。

预检不会广播交易。上述两种回退结果均无法确认请求会付款、暂缓还是被拦截。

</details>

<a id="find-the-code-and-evidence"></a>

## 代码和证据

- [`src/`](src/) 包含账户、工厂、注册表和 TapeSend 通知校验合约。[`test/`](test/) 涵盖权限、结算、有状态规则与通知投递。
- [`circuits/`](circuits/) 定义电路逻辑，包含验证和分叉演练脚本。
- [`web/`](web/) 包含控制台、收件箱和决策 JSON API。[`agent/`](agent/) 包含 SDK 和 MCP 服务。
- [`deweb/`](deweb/) 包含重放构建和已发布字节的核验工具。[`deployments/`](deployments/) 包含地址、电路证书及交易记录。
- [`docs/`](docs/) 包含[参赛提交材料](docs/submission.md)、[核验指南](docs/VERIFY.md)和[安全保障说明](docs/ASSURANCE.md)。

[返回顶部](#top)
