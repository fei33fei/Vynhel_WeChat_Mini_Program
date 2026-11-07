---
type: project
project: 陪拍作品展示小程序
status: 进行中
phase: 样片页改版为小红书式瀑布流（双列 + 左上角发布占位格）+ 管理员发布入口 + 作品详情页 + PC 端作品集同步脚本，代码已提交并推送至 GitHub，待云端验证
next: 云开发建 sample_works 集合 + 部署 getOpenId 云函数 → 真机验证发布/详情/同步 → 上线前把 allowGuestUpload 改 false 并填 adminOpenids
updated: 2026-11-07 13:16:05
tags:
  - project
---

# 陪拍作品展示小程序 · 项目状态

> [!info] 这是本项目状态的**唯一真相源**
> 本文件通过目录联接与 Obsidian 仓库里的 `900-项目/code/陪拍作品展示小程序/STATUS.md` 是**同一个物理文件**，
> 两边任意一边修改，另一边立刻可见，不需要任何同步动作。

| 字段 | 值 |
|---|---|
| 状态 | 进行中 |
| 阶段 | 样片页改版为小红书式瀑布流（双列 + 左上角发布占位格）+ 管理员发布入口 + 作品详情页 + PC 端作品集同步脚本，代码已提交并推送至 GitHub，待云端验证 |
| 下一步 | 云开发建 `sample_works` 集合 + 部署 `getOpenId` 云函数 → 真机验证发布 / 详情 / 同步 → 上线前把 `allowGuestUpload` 改 false 并填 `adminOpenids` |
| 最后更新 | 2026-11-07 13:16 |
| 项目路径 | `D:\Fey\Desktop\code\陪拍作品展示小程序` |
| 小程序根 | `D:\Fey\Desktop\code\陪拍作品展示小程序\WeChatProjects\Trifluis` |

## 开发步骤方案（9 阶段）

来源：B 站教程《详细教程，有了AI！从零开发微信小程序为什么还需168步？【AI之外】》完整逐字转写 + 关键帧逐屏核对。
视频的 168 步本质 = AI 写代码（0 步人工）+ 平台配置 / 权限申请 / 调试 / 发布（168 步人工）。

| # | 阶段 | 产出物 | 备注 |
|---|---|---|---|
| 0 | 立项与主体选型 | 主体类型 + 类目决策 | 个人主体不能支付 / 取手机号 / 客服，类目极窄；个体户执照当天可取 |
| 1 | 账号注册与实名 | AppID | mp.weixin.qq.com 邮箱注册 → 主体登记 → 微信扫码认证 |
| 2 | 小程序备案 | 备案号 | 与开发并行；1–20 工作日，12381 短信须 24h 内核验 |
| 3 | 开发环境与骨架 | 项目目录 | 微信开发者工具 + TRAE / MiniMax Code；docs/ + miniprogram/ + cloudfunctions/ |
| 4 | PRD | `docs/prd.md` | 只写功能 / 界面 / 交互，不写技术实现 |
| 5 | UI 原型 | `docs/ui_design.html` | 图片类小程序重点：懒加载、骨架屏、瀑布流、失败兜底 |
| 6 | AI 编码 | 页面 / 组件 | `/spec` 驱动，显式点名所用技能 |
| 7 | 云开发部署 | 集合 + 云函数 | 环境ID 写进 app.js；图走云存储，库只存 fileID |
| 8 | 调试与真机验证 | 可跑通的体验版 | 控制台红字全选复制喂 AI；图片资源缺失是高频坑 |
| 9 | 提审与发布 | 线上版本 | 上传 → 提交审核 → 发布；备案号是发布前置 |

## 待定决策（决定后续步数）

1. 只展示作品，还是要能预约下单？—— 要交易必须个体户/企业主体 + 微信支付商户号
2. 陪拍师要不要自己上传？—— 要则需要 openid 登录、云开发用户表、权限校验
3. 要不要给客户发通知？—— 要则受「一次授权一次发送」限制，且个人主体基本做不了

## 最近进展

- 2026-11-07 13:16 —— 代码推送至 GitHub 仓库 `fei33fei/Trifluis_WeChat_Mini_Program`（public）。仓库结构与本地一致：项目根为唯一仓库，`WeChatProjects/Trifluis` 通过 `git subtree` 并入，**TDesign 模板的完整历史一条未丢**，本次开发改动独立成条 `ceb3e8d`（134 文件 / +5207 −12694），远端 `main` 与本地 HEAD 一致（126 文件，合并提交 `c1e9a98`）。要点：① 远端原有的空仓库（仅一行标题 README）与本地无共同祖先，用 `--allow-unrelated-histories` 合并，README 冲突保留完整版项目 README（功能表 / 目录结构 / 开发者工具导入路径 / PC 端脚本用法 / 待办项）；② 敏感信息核查：`.env` 本机不存在，`.env.example` 仅占位符，同步脚本只从环境变量读密钥 —— 无任何真实凭据入库；③ `.gitignore` 补充 `miniprogram_npm/`、`project.private.config.json`、`WeChatProjects/头像.jpg`（个人照片且代码未引用），`node_modules/` 与构建产物不入库；④ 环境处置：本机全局 `git` 配了 `http.proxy=127.0.0.1:3067` 但该代理未运行导致 GitHub 操作全部失败，已把直连写进本仓库 `.git/config`（URL 级 `proxy =`），**后续 push/pull 无需额外参数**，未改动全局配置。静态校验：`npm run check` 全绿（5 页面 / 13 JSON 结构自检通过 / 15 个 .less 编译 0 失败）。**未完成**：云端集合与云函数尚未创建/部署，真机链路待验证。
- 2026-11-04 15:02 —— 样片页改版为小红书式瀑布流（需求：像小红书那样瀑布流展示、不要区分照片风格、左上角留一个占全画面 1/4 的「加号」占位格给管理员发作品、发布保留图片 + 标题、点进去是一组图片的作品、下滑浏览）。实现要点：① 取消分类栏与 `sample-grid`，新增 `components/work-waterfall`（两列贪心分配算法，封面高度 = 列宽 ÷ `coverRatio`，文字区固定 132rpx 保证高度可精确预估；左上角占位格为 1:1 正方形（面积≈全屏 1/4，固定占左列第 0 格），底色 `@color-bg-soft` 比页面底色深一档，中间 CSS 画加号且严格居中；加号下方文案做成可选项（`pages/samples/index.js` 的 `publishText`，留空即纯留白 + 居中加号，填 `发布样片` 才显示））与 `components/work-card`（封面 + 2 行标题 + 日期 + 「N 张」角标）；② 新数据集合 `sample_works`（一组照片 = 一条记录：`title` / `imageFileIds` / `coverFileId` / `coverRatio` / `count` / `order`），`api/works.js` 提供查询分页、新建、删除、上传，云端集合不存在时自动回退 mock；③ 新增 `pages/sample-edit`（多选图 + 标题 + 串行上传云存储 + 入库）与 `pages/sample-detail`（整组图片纵向展示、点击全屏预览、管理员可删除）；④ 权限：开发期 `config.allowGuestUpload=true` 谁都能发，正式版改为 openid 白名单（新增 `utils/admin.js` + `cloudfunctions/getOpenId` 脚手架 + `config.adminOpenids`）；⑤ PC 端留一份作品集：`portfolio/`（`works.json` + `images/`）作云端镜像，`scripts/sync-portfolio.mjs` 用 `@cloudbase/node-sdk` 实现 `pull` / `push` / `status` / `migrate-legacy` 四向同步（密钥只存本机 `.env`）。另新增常驻自检脚本 `scripts/check-miniapp.mjs`（页面文件齐全 / 组件引用可解析 / 自定义标签已声明 / WXML 标签闭合）与 `scripts/check-less.mjs`（less 预编译）。静态校验：47 个 JSON 解析全过、5 个页面 13 个 JSON 结构自检通过、15 个 .less 编译 0 失败、新增代码 ESLint 0 报错（仅余 6 条历史遗留告警在 `calendar-month` / `custom-tab-bar` / `utils/date.js`）。文档同步：`docs/sample-waterfall.md` 新增（设计与运维说明）、`docs/spec.md` 增补 `sample_works` 模型与 §6.2 新布局、`docs/checklist.md` §二按新方案重写。已删除无引用的 `components/sample-grid`。**未完成**：云端集合与云函数尚未创建/部署，真机链路（上传→瀑布流→详情→pull 回本地）待验证。
- 2026-11-04 14:26 —— 修复新机编译报错（error 10005「app.json 在项目根目录未找到」）。根因：开发者工具注册的项目根是 `WeChatProjects\`，而 `app.json` 实际在 `WeChatProjects\Trifluis\`（子目录），源码整体下移了一层。处置：在 `WeChatProjects\project.config.json` 增加 `"miniprogramRoot": "./Trifluis"` 并补齐 less 编译插件 / appid / 自定义编译条件，原有项目无需重新导入即可编译；同时在新机补装 `node_modules`（tdesign-miniprogram 1.12.1，265 包）以恢复「工具 → 构建 npm」能力。静态校验：JSON 解析 0 失败、WXML 闭合 0 问题、13 处组件引用全部可解析、ESLint 解析全部 JS 无语法错误（仅 6 条 no-plusplus / prefer-destructuring 风格告警）。另记：`miniprogram_npm` 被 .gitignore 忽略，新机只能靠物理拷贝，跨机迁移仍需注意。
- 2026-11-03 20:00 —— 产出开发步骤方案。调研 B 站教程《从零开发微信小程序为什么还需 168 步》：下载视频抽音频做完整逐字转写、抽关键帧逐屏核对，产出 11 节全流程与步数分布（PRD → UI 原型 → `/spec` 三段式开发、云开发部署清单、订阅消息「一次授权一次发送」限制及木鱼解法）。另核实 2026 年平台规则：小程序备案强制、备案与版本审核是两条独立线需并行、个人主体不能支付 / 取手机号 / 客服消息且类目受限、隐私保护指引为强制项。尚未动代码。

## 约定

- 每次会话结束前更新上面的 status / phase / next，并把「最近进展」补一条。
- 更新命令：`powershell -NoProfile -ExecutionPolicy Bypass -File D:\Fey\Desktop\code\_tools\obs-link.ps1 status 陪拍作品展示小程序 -Status 进行中 -Phase "<当前阶段>" -Next "<下一步>"`
- ⚠️ 本项目是 `code` 目录下的子项目，而 `code` 在 `config.json` 的 `excludeNames` 里，**`obs-link.ps1 status` 会报「项目未接入」**。实际更新方式：直接改本文件的 frontmatter（`status` / `phase` / `next` / `updated`）+ 上面的状态表格 + 「最近进展」补一条。`
