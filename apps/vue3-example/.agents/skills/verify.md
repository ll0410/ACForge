---
name: verify
description: 驱动真实浏览器跑关键旅程，产出录像 / 截图证据，并解读失败原因。
---

# /verify

目标：把"我觉得能跑"换成"可回放的证据"。

## 步骤

1. 起环境：`pnpm run dev`（自带 mock API，不依赖后端）。
2. 跑证据：`pnpm run test:evidence`。
3. 读产物：
   - `playwright-report/` HTML 报告（失败用例的 trace / 录像 / 截图）
   - `test-results/` 原始录像与截图
4. 失败时按此顺序定位，**不要**先改代码：
   - 选择器问题？→ 改用 `data-testid`，不要用文本或 CSS 结构定位
   - 时序问题？→ 用 `await expect(...)` 的可重试断言，不要 `waitForTimeout`
   - 数据问题？→ 检查 `mock/seed.ts` 的确定性种子
   - 真 bug？→ 转成 `/ratchet` 里的新检查，或按 `/architect` 评估是否该用设计消除
5. 把证据（报告路径 + 关键截图）写进 PR 的「证据」小节。

## 产出

- 录像 / 截图 / 报告路径。
- 若发现缺陷：一条可复现的最小用例。

## 禁止

- 不用固定 sleep 掩盖竞态。
- 不在 UI 断言里依赖中文文案之外的不稳定结构（文案本身也算弱断言，优先 `data-testid`）。
