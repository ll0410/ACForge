---
name: ratchet
description: 把一次纠错转成长期有效的确定性检查，而不是往规则文件里再加一行。
---

# /ratchet

铁律：**纠正即检查**。每次纠错都要留下一个"以后不会再犯"的机制。

## 决策顺序（务必按顺序问）

1. **能消除吗？**
   能否改 API 设计让这个错误根本写不出来？
   （默认值、必填参数、类型收窄、返回值改成对象、不暴露危险能力）
   → 能，就改设计，**不要**加规则。
2. **能拦截吗？**
   写成 ESLint 规则（含 `no-restricted-syntax` 自定义选择器）、
   `dependency-cruiser` 边界、`tsconfig` 严格项，或一条测试。
3. **只能靠判断吗？**
   才写进 `AGENTS.md`，并且只写一次、尽量短。

## 棘轮（Ratchet）操作

存量项目里，新规则会一次性命中大量旧代码。此时：

1. 先让规则生效为 `error`（不要降级成 `warn`——warn 会被忽略）。
2. `pnpm run baseline` 生成/更新 `.eslint-baseline.json`，冻结存量违规。
3. `pnpm run lint:ratchet` 在 CI 里只拦**新增**违规。
4. 顺带清理：清掉某一类违规后，把该类从 baseline 里移除，使规则对全仓永久生效。

## 产出

- 一条可执行的检查 + baseline 更新 + PR 里的「新增约束」说明。
- 若加了 `eslint-disable`，视为失败：回到步骤 1。

## 禁止

- 不把能被工具强制的规则写进 `AGENTS.md`。
- 不用 `warn` 级别糊弄（等于没拦）。
