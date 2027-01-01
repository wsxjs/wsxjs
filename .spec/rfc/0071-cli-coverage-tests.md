# RFC 0071: CLI Coverage Verification

**Status:** Approved

## Summary

补齐 workspace coverage 暴露的测试缺口，让仓库 `pnpm test:coverage` 通过；修复测试捕获的 ESLint Flat Config 插件注入缺陷。

## Problem

PR 验证在安装 `@vitest/coverage-v8` 后继续失败。CLI 原有语句覆盖率为 11.52%；i18next decorator 未达到 97% statements、90% branches 和 100% functions；vite-plugin 语句覆盖率为 58.18%，wrapper 文件完全未覆盖，低于该包 100% 门槛。仓库全量运行还暴露 ESLint 插件覆盖率为 67.77% statements、59.05% branches、78.57% functions 和 68.63% lines，低于 80% 门槛。新增 ESLint 配置测试还暴露一个行为缺陷：工具插入 `wsxPlugin` import 后，字符串检测误判插件已注册，导致配置没有 `plugins` 和 `rules`。

## Goals

1. 用真实文件系统行为验证 CLI 配置检查和生成流程。
2. 覆盖 `check-config`、`init`、ESLint 和 Vite 配置模块的主要成功、跳过和错误路径。
3. 覆盖 i18next decorator 的订阅回退、退订异常和帧取消路径。
4. 覆盖 vite-plugin wrapper 与状态 Babel 插件的主要路径。
5. 保持各包现有 coverage thresholds。
6. 修复 Flat Config 新增插件 import 后未写入插件配置的问题。
7. 补齐 ESLint 插件未覆盖规则的行为测试，使全仓 coverage gate 通过。
8. 补齐 base-components `OverflowDetector` 的零宽元素边界测试，维持 100% 门槛。
9. 让 router 覆盖率脚本以单次运行退出，避免全仓门禁进入 watch 模式。

## Non-goals

1. 不改变 CLI 公开参数。
2. 不降低或移除 coverage threshold。
3. 不重构与 ESLint 插件注入无关的 CLI 实现或增加测试依赖。

## Design

新增 CLI 测试文件 `check-config.test.ts`、`init.test.ts`、`configure-eslint.test.ts` 和 `configure-vite.test.ts`。测试使用临时目录验证文件内容、返回结果和 CLI 编排；只 mock 终端和交互边界，保留配置逻辑真实执行。修改 `configure-eslint.ts` 的 Flat Config 插件检测，使其检查配置对象是否注册插件。扩展 i18next decorator 测试，验证退订 fallback、退订异常恢复，以及连续语言变化和断开时取消待执行帧。为 vite-plugin 添加 wrapper transform 测试，并扩展 state plugin 测试。删除 state visitor 中无法成立的 `state` 空值保护，保持真实 Babel visitor 行为不变。为 ESLint 插件 `lifecycle-must-call-super`、`no-duplicate-keys` 和 `no-inner-html` 增加 RuleTester 行为用例，验证现有规则并提升全包覆盖率。不得改 coverage 门槛。

### Task 1: Test configuration validation

新增 `check-config.test.ts`，覆盖配置缺失、合法、无效 JSON、插件缺失和有效 Vite 配置。

### Task 2: Test ESLint and Vite config generation

新增 `configure-eslint.test.ts` 和 `configure-vite.test.ts`，覆盖新建、已有插件时不重复写入、更新现有配置和读取失败路径。先确认测试捕获 Flat Config 只新增 import、未注册插件的现存缺陷，再做最小修复。

### Task 3: Test CLI initialization orchestration

新增 `init.test.ts`，验证跳过选项、初始化步骤执行及类型声明文件新建和已存在分支。通过现有 Ink 边界 mock 驱动真实配置步骤。

### Task 4: Cover i18next lifecycle fallbacks

扩展 `decorator.test.ts`，覆盖事件退订 fallback、退订异常恢复和待执行动画帧取消，达到 i18next 当前门槛。

### Task 5: Cover Vite plugin transforms

新增 `vite-plugin-wsx-babel.test.ts` 并扩展 state plugin tests，覆盖 Vite wrapper 的过滤、transform、JSX import、CSS 注入和错误路径，以及状态插件剩余分支。

为状态插件补充 `void 0`、匿名类和异常 decorator AST 用例，验证错误和调试分支；移除 debug visitor 内对必然存在的 Babel state 的冗余空值分支。

### Task 6: Verify coverage gate

运行 CLI、i18next、vite-plugin 单包 coverage，再运行仓库根 `pnpm test:coverage`，确认所有包通过。

### Task 7: Cover remaining ESLint rules

为 `lifecycle-must-call-super`、`no-duplicate-keys` 和 `no-inner-html` 增加成功与诊断用例；为 `no-null-render` 和 `reactive-state-usage` 增加控制流与状态边界用例，达到 ESLint 插件现有 80% 全局 coverage 门槛。

### Task 8: Cover overflow zero-width boundary

在 `OverflowDetector.test.ts` 覆盖达到最少可见项后又遇到零宽元素的分支，保持 base-components 现有 100% coverage 门槛。

### Task 9: Run router coverage once

将 router 的 `test:coverage` 脚本改为 `vitest run --coverage`，确保根覆盖率命令不会停留在 watch 模式。

## Acceptance

1. `pnpm --filter @wsxjs/cli test:coverage` 通过，语句、分支、函数和行覆盖率均不低于 70%。
2. `pnpm --filter @wsxjs/wsx-i18next test:coverage` 通过，达到该包当前各项门槛。
3. `pnpm --filter @wsxjs/wsx-vite-plugin test:coverage` 通过，达到该包当前 100% 门槛。
4. 仓库根 `pnpm test:coverage` 通过。
5. 测试验证真实文件输出和返回结果；临时目录在每例后清理。
6. ESLint Flat Config 测试确认新配置含 import、`plugins` 注册和 WSX rules。
7. 不改 Jest threshold 或依赖。
