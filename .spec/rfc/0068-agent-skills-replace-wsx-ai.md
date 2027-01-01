# RFC 0068: Agent Skills 取代 @wsxjs/wsx-ai

**Status:** Draft
**Related:** RFC-0062, RFC-0063, RFC-0065, RFC-0067

## Summary

WSXJS 以 agent 优先为设计方向。agent 获得框架知识的标准方式是 [Agent Skills](https://agentskills.io/specification)（目录加 `SKILL.md`），不是私有 npm 包。

本 RFC 决定：

1. 删除 `packages/wsx-ai`（`@wsxjs/wsx-ai`），包括 `init` CLI、`applySkill()`、`applyAll()` 与 `ApplyResult` 类型。
2. 在仓库根目录新增 `skills/`，每个技能一个标准目录，遵循 Skillify 的打包约定（`skill-release.json`）。
3. 安装方式改为 `npx skills add wsxjs/wsxjs`，不再有 WSX 专有的安装 CLI。

## Problem

| 问题 | `@wsxjs/wsx-ai` 现状 |
|------|----------------------|
| 技能不是文件 | SKILL.md 内容是 TS 字符串（`skill-content.ts`），运行 `init` 才生成；包内没有任何真实 `SKILL.md` |
| 命名混乱 | 同一能力有 `apply-wsx-press`（`.agent/skills`）、`wsx-apply-press`（`init` 生成）、`wsx-apply`（总入口）三种名字 |
| 不自包含 | 生成的单技能文件只有一句 "use `applySkill(name)`"，agent 必须先装本包才能获得步骤 |
| 内容重复 | 步骤同时存在于 `src/skills/*.ts` 与 `.agent/skills/*/SKILL.md`，且已漂移 |
| 覆盖不全 | `components`、`site` 只有 TS 片段，没有技能文档 |
| 私有分发 | Cursor、Antigravity 各有专有路径，WSX 需要自己的 CLI 适配每个 agent |

标准技能格式由社区工具（`npx skills`）负责分发与 agent 适配，WSX 只需维护技能内容。

## Goals

- 技能是自包含的标准目录，能被 `npx skills add` 发现。
- `name`、目录名、`skillId` 三者一致。
- 技能中出现的标签、属性、导出名都能在源码中找到。
- 技能面向使用者项目：依赖用 `pnpm add <pkg>`，不用 `workspace:*`；仅 monorepo 适用的步骤单独标注。

## Non-goals

- 不提供 WSX 自己的 agent 安装 CLI。
- 不为 Cursor、Antigravity 维护专有格式。
- 不在本 RFC 内新增 `wsx-tsc`、测试编写相关技能。
- 反馈闭环（类型检查、lint、测试）由 `wsx-tsc`（RFC-0065 Phase 1）和 `eslint-plugin` 提供，与本 RFC 正交。

## Design

### 目录结构

```
skills/
  wsx-apply-press/
    SKILL.md
    skill-release.json
    LICENSE
  wsx-apply-theme/
  wsx-apply-components/
  wsx-apply-site/
```

多技能仓库使用 `skills/<name>/`。每个目录自包含，不依赖仓库其他文件。

### 技能清单

| 技能 | 触发 | 内容来源 |
|------|------|----------|
| `wsx-apply-press` | 添加文档站、wsx-press | 迁自 `.agent/skills/apply-wsx-press` |
| `wsx-apply-theme` | 添加主题、wsx-branding、design tokens | 迁自 `.agent/skills/apply-wsx-theme` |
| `wsx-apply-components` | 添加基础组件 | 新写，依据 `packages/base-components/src` |
| `wsx-apply-site` | 添加路由 | 新写，依据 `packages/router/src` |

`description` 写能力与触发条件，不写完整流程。

### 删除范围

| 删除 | 替代 |
|------|------|
| `packages/wsx-ai` 整包 | `skills/` |
| `npx @wsxjs/wsx-ai init` | `npx skills add wsxjs/wsxjs` |
| `applySkill` / `applyAll` / `ApplyResult` | 无，技能正文即步骤 |
| `.cursor/commands/wsx-ai-apply.md`、`.antigravity/wsx-apply.md` | 由 `npx skills` 按 agent 安装 |
| `.agent/skills/apply-wsx-press`、`apply-wsx-theme` | 迁入 `skills/` |

**破坏性变更**：`@wsxjs/wsx-ai` 已发布到 0.2.0。依赖 `applySkill()` 返回值的下游需要改为读取技能。需要对该包执行 `npm deprecate`。

### 迁移步骤

1. 新增 `skills/` 四个技能，`validate-skill.mjs` 全部通过。（已完成）
2. 删除 `packages/wsx-ai`，更新 `pnpm-lock.yaml` 与根 `README.md`。（已完成）
3. 对 `@wsxjs/wsx-ai` 执行 `npm deprecate`，指向 `skills/`。
4. 发布 `skill-release.json` 中 `updateManifestUrl` 所指的更新清单，或移除该约定。
5. 修复 RFC-0067 示例：`configurePressBase` 从 `@wsxjs/wsx-press/client/paths` 导出，`client` 入口不导出。

### 未决问题

- `updateManifestUrl` 当前值 `https://wsxjs.github.io/wsxjs/skill-updates/<id>/stable.json` 是约定格式，地址并不存在。
- `wsx-card` 属于 RFC-0063 第三期，尚未实施，`wsx-apply-components` 不包含它。
- 技能内容靠人工与源码保持一致。是否加 CI 检查（提取技能中的标签名并比对 `@autoRegister`）待定。
- 技能版本是否随 monorepo 统一版本发布，待定。

## Acceptance

1. `node validate-skill.mjs skills/<name>` 对四个技能全部通过。
2. `npx skills add . --list` 列出四个技能。
3. 仓库内无 `@wsxjs/wsx-ai` 引用（`pnpm-lock.yaml`、README、`.cursor`、`.antigravity`）。
4. 每个技能中出现的标签、属性、导出名均在源码中可查。
5. 在干净的 WSX 项目中，agent 仅凭技能完成 press、theme、components、site 各自的接入，并通过 `wsx-tsc` 检查。（尚未执行）
