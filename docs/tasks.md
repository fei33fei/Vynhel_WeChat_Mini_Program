# 个人陪拍作品展示小程序 实现任务清单（Tasks）

| 文档属性 | 内容 |
| --- | --- |
| 文档名称 | 实现任务清单 |
| 创建日期 | 2026-08-18 |
| 对应规范 | [docs/spec.md](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/docs/spec.md) |
| 状态 | 代码完成，待云环境联调 |

> ⚠️ 2026-11-04 样片模块改版：原 T20 / T32 / T34 / T36（分类侧栏 + `sample-grid`）已作废并删除，改为「双列瀑布流 + 左上角发布占位格 + 作品组上传」，任务与验收见 [docs/sample-waterfall.md](file:///d:/Fey/Desktop/code/陪拍作品展示小程序/WeChatProjects/Trifluis/docs/sample-waterfall.md) 与 checklist §二。

---

## 任务编号说明

- `T##` 为任务唯一编号，按阶段顺序递增。
- 依赖关系用 `(depends on T##)` 标注。
- 文件引用格式：`(file: <相对路径>)`。

---

## 开发进度（2026-08-25 评审）

> ✅ 代码层已全部实现并通过静态审计；⏳ 为待用户在云开发控制台手动操作或运行时验证。

| 阶段 | 状态 | 说明 |
| --- | --- | --- |
| A 初始化与清理 | ✅ 代码完成 | T02/T03/T05 完成；T04 已清理 mock 残留与编译模式；T01 云环境待用户创建 |
| B 云数据库与 CMS | ⏳ 待用户操作 | T06-T13 需在云开发控制台/CMS 建模；T14 测试数据可暂用 mock 替代 |
| C 通用层 API/工具/组件 | ✅ 代码完成 | T15-T22 全部实现 |
| D 自定义 Tabbar | ✅ 代码完成 | T23-T26 实现（CSS 图标 + safe-area） |
| E 首页 | ✅ 代码完成 | T27-T31 实现；T31 联系方式用复制微信号，真实 ID 待填 |
| F 样片页 | ✅ 代码完成 | T32-T36 实现（含分类切换骨架、分页预览） |
| G 日程页 | ✅ 代码完成 | T37-T40 实现（月历六态、按需拉取） |
| H 细节打磨 | ✅ 基本完成 | T42 分享 / T43 富文本样式 / T44 分页 已落地；T41 抽公共 skeleton 为可选优化（各页内置骨架已满足无白屏） |
| I 联调与验证 | ⏳ 待运行时 | T45-T50 需微信开发者工具 + 云环境实跑验证 |

**本次评审额外修复**：合并重复 config（删除根 `config.js`，统一 `config/index.js` 含 `baseUrl`）、清理 mock 脚手架残留（仅保留 `portfolio.js`）、`project.config.json` 编译模式对齐三页、`calendar-month` 圆点判断由字符串子串改为布尔标志（修复 `'unavailable'` 误含 `'available'` 子串隐患）、设计令牌（hero/cta 渐变、text-muted/text-faded）落地 `variable.less`。

---

## 阶段 A：项目初始化与清理

- [ ] **T01** — 在微信云开发控制台创建云环境，记录环境 ID 写入 `config/index.js`（file: config/index.js）
- [ ] **T02** — `app.js` 增加 `wx.cloud.init({ env, traceUser: true })` 初始化云开发（file: app.js）
- [ ] **T03** — 修改 `app.json`：`pages` 改为 `["pages/home/index","pages/samples/index","pages/schedule/index"]`；`tabBar.list` 同步调整；移除所有无关 subpackages（file: app.json）
- [ ] **T04** — 删除无关页面目录：`pages/message`、`pages/chat`、`pages/release`、`pages/search`、`pages/dataCenter`、`pages/setting`、`pages/login`、`pages/loginCode`、`pages/my/info-edit`、`pages/my`（保留空目录或一并删除）
- [ ] **T05** — `app.less` 增加全局变量：主色 `#a67c52`、底色 `#f5f1eb`、文字色 `#2c2825`、灰文 `#6b5b4d`；从 `variable.less` 同步抽出（file: app.less, variable.less）

---

## 阶段 B：云数据库与 CMS 建模

- [ ] **T06** — 在云开发数据库创建集合：`profile`、`home_articles`、`sample_categories`、`samples`、`schedule`（depends on T01）
- [ ] **T07** — 配置各集合权限：所有用户可读，仅创建者可写（depends on T06）
- [ ] **T08** — 在云存储创建目录结构：`/avatar/`、`/home-articles/`、`/samples/`（depends on T01）
- [ ] **T09** — 在 CMS 控制台创建模型「首页简介」对应 `profile`：图片字段 `avatarFileId`、文本 `nickname`、文本 `slogan`（depends on T06）
- [ ] **T10** — 在 CMS 创建模型「首页文案」对应 `home_articles`：富文本 `content`、多图片 `imageFileIds`、标签 `tags`、数字 `order`、开关 `visible`（depends on T06）
- [ ] **T11** — 在 CMS 创建模型「样片分类」对应 `sample_categories`：文本 `name`、数字 `order`、开关 `visible`（depends on T06）
- [ ] **T12** — 在 CMS 创建模型「作品样片」对应 `samples`：关联字段 `categoryId` → 样片分类、图片 `imageFileId`、图片 `thumbFileId`、文本 `caption`、数字 `order`、开关 `visible`（depends on T06, T11）
- [ ] **T13** — 在 CMS 创建模型「日程安排」对应 `schedule`：日期 `date`、文本 `city`、多选/自定义 `slots`、开关 `available`、文本 `note`（depends on T06）
- [ ] **T14** — 通过 CMS 录入测试数据：1 条 profile（昵称「三水 Trifluis」）、2 篇 home_articles、4 个分类、每分类 4~6 张 samples、5~8 条 schedule（含可约 / 不可约 / 已过期三种状态）

---

## 阶段 C：通用层（API / 工具 / 组件）

- [ ] **T15** — 新建 `api/home.js`：导出 `getProfile()`、`getHomeArticles()` 两个查询函数，封装 `wx.cloud.database()` 查询（file: api/home.js）
- [ ] **T16** — 新建 `api/samples.js`：导出 `getCategories()`、`getSamplesByCategory(categoryId, page)`（file: api/samples.js）
- [ ] **T17** — 新建 `api/schedule.js`：导出 `getScheduleByMonthRange(startYM, endYM)`（file: api/schedule.js）
- [ ] **T18** — 新建 `utils/date.js`：导出 `formatYMD(date)`、`isSameDay(a,b)`、`getMonthMatrix(year, month)` 月历矩阵工具（file: utils/date.js）
- [ ] **T19** — 新建 `components/portfolio-card/index.{js,wxml,less,json}` 组件：接受 `article` 属性，渲染标题 / 元信息 / 富文本 / 标签 / 图片（file: components/portfolio-card/index.*）
- [ ] **T20** — 新建 `components/sample-grid/index.*` 组件：接受 `samples` 数组，2 列 grid，点击触发 `bindpreview` 事件传出当前索引（file: components/sample-grid/index.*）
- [ ] **T21** — 新建 `components/calendar-month/index.*` 组件：接受 `yearMonth`、`scheduleMap`、`selectedDate`，渲染月历矩阵；对外发射 `binddayselect` 事件（file: components/calendar-month/index.*）
- [ ] **T22** — 新建 `components/empty-state/index.*` 组件：接受 `text` 属性，统一空状态展示（file: components/empty-state/index.*）

---

## 阶段 D：自定义 Tabbar 重构

- [ ] **T23** — 重写 `custom-tab-bar/index.js`：data.list = [首页 / 样片 / 日程] 三个对象，含 pagePath、text、iconKey（file: custom-tab-bar/index.js）
- [ ] **T24** — 重写 `custom-tab-bar/index.wxml`：三 Tab 等宽布局，激活态主色填充（file: custom-tab-bar/index.wxml）
- [ ] **T25** — 重写 `custom-tab-bar/index.less`：底色 #fff、顶部 1px 边框、底部留 `safe-area-inset-bottom`（file: custom-tab-bar/index.less）
- [ ] **T26** — 在 `pages/home/index.{js,wxml}` `onShow` 中调用 `this.getTabBar().setData({ selected: 0 })`（file: pages/home/index.js）

---

## 阶段 E：首页开发

- [ ] **T27** — 新建 `pages/home/index.json`：开启 `pullDownRefresh: true`，引用 `portfolio-card`、`empty-state` 组件（file: pages/home/index.json）
- [ ] **T28** — 实现 `pages/home/index.js`：`onLoad` 并发 `getProfile + getHomeArticles`，`onPullDownRefresh` 重新拉取（file: pages/home/index.js）
- [ ] **T29** — 实现 `pages/home/index.wxml`：顶部 hero 卡片（头像 + 昵称 + Slogan）+ 文章流（map portfolio-card）+ 底部联系 CTA 卡片（file: pages/home/index.wxml）
- [ ] **T30** — 实现 `pages/home/index.less`：胶片暖棕主题，骨架占位样式（file: pages/home/index.less）
- [ ] **T31** — 「联系约拍」CTA 点击：`wx.setClipboardData` 复制微信号 + toast 反馈（file: pages/home/index.js）（spec Q2 处理：先用复制方案）

---

## 阶段 F：样片页开发

- [ ] **T32** — 新建 `pages/samples/index.json`：引用 `sample-grid`、`empty-state` 组件（file: pages/samples/index.json）
- [ ] **T33** — 实现 `pages/samples/index.js`：`onLoad` 拉取 `getCategories`，默认选第一个并 `getSamplesByCategory`；`onCategoryTap` 切换（file: pages/samples/index.js）
- [ ] **T34** — 实现 `pages/samples/index.wxml`：左侧 90px 侧边栏（v-for categories）+ 右侧 `sample-grid`（file: pages/samples/index.wxml）
- [ ] **T35** — 实现 `pages/samples/index.less`：左右分栏 flex，分类激活态左侧 3px 主色边（file: pages/samples/index.less）
- [ ] **T36** — `sample-grid` `bindpreview` 事件处理：`wx.previewImage({ urls: 当前分类所有图临时链接, current })`（file: pages/samples/index.js）

---

## 阶段 G：日程页开发

- [ ] **T37** — 新建 `pages/schedule/index.json`：引用 `calendar-month`、`empty-state` 组件（file: pages/schedule/index.json）
- [ ] **T38** — 实现 `pages/schedule/index.js`：`onLoad` 拉取当前月 + 后两月 `schedule`，构造 `scheduleMap`；`onMonthChange` 按需拉取；`onDaySelect` 渲染详情（file: pages/schedule/index.js）
- [ ] **T39** — 实现 `pages/schedule/index.wxml`：上方 `calendar-month` + 下方详情卡片（城市 + 时段列表）（file: pages/schedule/index.wxml）
- [ ] **T40** — 实现 `pages/schedule/index.less`：月历 7 列 grid、单元格状态样式（其他月/已过期/今天/可约/不可约/选中）（file: pages/schedule/index.less）

---

## 阶段 H：细节打磨

- [ ] **T41** — 三页统一骨架占位组件：抽到 `components/skeleton/index.*` 复用（depends on T19, T20, T21）
- [ ] **T42** — 三页 `onShareAppMessage` 配置分享：标题用「三水 Trifluis · ${slogan}」，path 回当前页（file: pages/home/index.js, pages/samples/index.js, pages/schedule/index.js）
- [ ] **T43** — `app.less` 增加全局 `.rich-text-content` 样式，统一 `rich-text` 内 p/img/h2 排版（file: app.less）
- [ ] **T44** — `pages/samples` 实现 50 张以上自动分页：`onReachBottom` 加载下一页，`{ hasMore, loading }` 状态控制（file: pages/samples/index.js）

---

## 阶段 I：联调与验证

- [ ] **T45** — 在 CMS 后台修改一条 home_articles 文案 → 小程序首页下拉刷新 → 验证内容实时生效（depends on T28, T10, T14）
- [ ] **T46** — 在 CMS 上传一张新样片关联分类 → 小程序样片页切换分类 → 验证立即可见（depends on T33, T12, T14）
- [ ] **T47** — 在 CMS 修改某日程城市 / 时段 → 小程序日程页点击对应日期 → 验证城市与时段更新（depends on T38, T13, T14）
- [ ] **T48** — 全流程点击测试：Tab 切换 / 分类切换 / 缩略图预览 / 月历切月 / 日期选择 / 联系复制（depends on T23-T40）
- [ ] **T49** — 边界测试：空数据集合时三页空状态展示；过期日期置灰不可点；未来月无日程显示（depends on T45-T47）
- [ ] **T50** — 性能验证：首页首屏 < 1s、样片切分类 < 200ms 出现占位、月历切月 < 500ms 拉取（depends on T45-T47）

---

## 任务依赖关系图

```text
T01 ─┬─ T02 (app.js init)
     ├─ T06 ─┬─ T07 (权限)
     │       ├─ T09 (CMS profile)
     │       ├─ T10 (CMS home_articles)
     │       ├─ T11 ─ T12 (CMS samples 依赖 categories)
     │       └─ T13 (CMS schedule)
     └─ T08 (云存储目录)
T14 (测试数据) depends on T09-T13

T03, T04, T05 (清理 + 配置) ── 独立 ──→ T23-T26 (Tabbar)
                                       ↓
T15-T22 (API + 组件) ──→ T27-T40 (三页)
                          ↓
                       T41-T44 (打磨)
                          ↓
                       T45-T50 (联调验证)
```

---

## 总览

- 总任务数：**50**
- 阶段数：**9**（A 初始化 / B 数据 / C 通用 / D Tabbar / E 首页 / F 样片 / G 日程 / H 打磨 / I 验证）
- 关键路径：T01 → T06 → T09-T13 → T14 → T15-T22 → T27-T40 → T45-T47
