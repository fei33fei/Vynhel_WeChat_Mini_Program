# 个人陪拍作品展示小程序 技术规范（Spec）

| 文档属性 | 内容 |
| --- | --- |
| 文档名称 | 个人陪拍作品展示小程序 技术规范 |
| 文档版本 | v1.1 |
| 创建日期 | 2026-08-18 |
| 最后评审 | 2026-08-25 |
| 对应 PRD | [docs/prd.md](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/docs/prd.md) |
| 对应 UI | [docs/ui_design.html](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/docs/ui_design.html) |
| 文档状态 | 已评审，待审批 |

---

## 一、 概述

基于微信小程序原生框架与微信云开发（云数据库 + 云存储 + 云开发内容管理 CMS）构建面向甲方（访客）的摄影师个人品牌作品展示工具。访客**无需登录**即可浏览首页约拍文案、样片作品与可约日程；管理员通过独立 CMS 后台实时维护内容，前端刷新即生效，无需提交审核。

本规范在 PRD 基础上补充实现层面细节，包括技术选型、目录结构、数据模型、页面规格、CMS 模型设计与非功能要求。

---

## 二、 技术栈

| 层级 | 选型 | 说明 |
| --- | --- | --- |
| 前端框架 | 微信小程序原生 | 既有项目骨架已采用原生 + less；保留以贴合 TDesign 组件库 |
| UI 组件库 | tdesign-miniprogram ^1.11.2 | 复用骨架已引入的依赖；日历、Toast 等组件直接使用 |
| 样式预处理 | Less | 项目 `project.config.json` 已配置 `useCompilerPlugins: ["less"]` |
| 数据层 | 微信云开发 - 云数据库 | 文档型 NoSQL；按业务集合划分 |
| 文件存储 | 微信云开发 - 云存储 | 上传后返回 FileID 与 CDN 加速链接 |
| 后台管理 | 云开发内容管理 CMS | 通过 `cloudbaseCMS` 控制台可视化建模，无需独立开发 B 端 |
| 网络请求 | wx.cloud.callFunction / wx.cloud.database | 直接调用云开发能力，无需自建 HTTP 服务 |
| 自定义 Tabbar | custom-tab-bar | 沿用骨架已有自定义 tabbar，改为三 Tab：首页 / 样片 / 日程 |

---

## 三、 架构

### 3.1 模块树

```text
Trifluis/
├── app.js                       // 云开发初始化
├── app.json                     // pages + tabBar 配置
├── app.less                     // 全局样式 + 全局变量
├── config/
│   └── index.js                 // 环境配置（云环境 ID）
├── custom-tab-bar/
│   ├── index.js / .wxml / .less // 三 Tab 自定义
├── pages/
│   ├── home/                    // 首页（瀑布流文案）
│   ├── samples/                 // 样片页（双列瀑布流 + 左上角发布占位格）
│   ├── sample-edit/             // 发布样片（选图 + 标题 + 上传，管理员）
│   ├── sample-detail/           // 作品详情（整组图片 + 全屏预览）
│   └── schedule/                // 日程页（月历 + 详情）
├── components/
│   ├── portfolio-card/          // 文案卡片（首页用）
│   ├── work-waterfall/          // 双列瀑布流 + 发布占位格（样片页用）
│   ├── work-card/               // 作品卡片（封面 + 标题 + 张数角标）
│   └── calendar-month/          // 月历（日程页用，封装 tdesign calendar 或自实现）
├── api/
│   ├── request.js               // 既有通用请求封装（保留）
│   ├── home.js                  // 首页文案查询
│   ├── samples.js               // 旧方案：样片分类与作品查询（迁移后废弃）
│   ├── works.js                 // 作品组查询 / 新建 / 删除 / 图片上传
│   └── schedule.js              // 日程查询
├── utils/
│   ├── eventBus.js              // 既有
│   ├── util.js                  // 既有
│   └── date.js                  // 日期格式化工具（日程页用）
├── behaviors/
│   └── useToast.js              // 既有
└── docs/                        // 文档目录（不动）
```

### 3.2 数据流向

```text
管理员在 CMS 后台编辑 → 写入云数据库 / 上传云存储
                                  ↓
              （保存瞬间生效，无需提交微信审核）
                                  ↓
访客打开小程序 → wx.cloud.database 查询 → 渲染页面
                                  ↓
        下拉刷新 / 切换 Tab → 重新查询最新数据
```

### 3.3 关键决策

1. **不引入状态管理库**：3 个 Tab 互相独立，每个页面 onShow 时拉取自己的数据即可，避免过度设计。
2. **不写云函数中转**：查询类直接走前端 SDK 的 `wx.cloud.database()`；权限通过集合权限设置控制（仅管理员可写、所有人可读）。
3. **保留既有 `api/request.js`**：用作非云开发场景的兜底（如未来对接微信图文 API），不强制改造。
4. **清理无关业务页**：现有骨架含 `message` / `chat` / `release` / `search` / `dataCenter` / `setting` / `login` / `loginCode` / `my/info-edit` 等社交模板页，与陪拍展示无关，本规范统一**移除**这些子包与主 tab 入口；自定义 tabbar 重新实现为「首页 / 样片 / 日程」。

---

## 四、 数据模型（云数据库集合）

### 4.1 `profile`（首页个人简介）

单条记录，存放摄影师信息。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `_id` | string | 自动 | 文档 ID |
| `avatarFileId` | string | 必填 | 头像云存储 FileID |
| `nickname` | string | 必填，≤16 字 | 昵称 |
| `slogan` | string | 必填，≤30 字 | 一句话简介 |
| `updatedAt` | date | 自动 | 最后更新时间 |

### 4.2 `home_articles`（首页约拍文案）

多条记录，按 `order` 升序展示。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `_id` | string | 自动 | 文档 ID |
| `title` | string | 必填 | 文章标题 |
| `meta` | string | 可选 | 元信息（如日期 / 标签） |
| `content` | rich text / string | 必填 | 富文本 HTML / Markdown，支持图文混排 |
| `tags` | string[] | 可选 | 风格标签数组 |
| `imageFileIds` | string[] | 可选 | 内嵌图片 FileID 数组 |
| `order` | number | 必填 | 排序权重，小在前 |
| `visible` | boolean | 默认 true | 是否展示 |
| `createdAt` | date | 自动 | 创建时间 |
| `updatedAt` | date | 自动 | 更新时间 |

### 4.3 `sample_categories`（样片分类）

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `_id` | string | 自动 | 文档 ID |
| `name` | string | 必填，唯一 | 分类名（如「复古风」） |
| `order` | number | 必填 | 排序权重 |
| `visible` | boolean | 默认 true | 是否在分类栏展示 |
| `updatedAt` | date | 自动 | 更新时间 |

### 4.4 `samples`（作品样片）

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `_id` | string | 自动 | 文档 ID |
| `categoryId` | string | 必填，关联 `sample_categories._id` | 所属分类 |
| `imageFileId` | string | 必填 | 图片云存储 FileID |
| `thumbFileId` | string | 可选 | 缩略图 FileID，缺省用原图 |
| `caption` | string | 可选 | 图片说明 |
| `order` | number | 必填 | 同分类内排序 |
| `visible` | boolean | 默认 true | 是否展示 |
| `createdAt` | date | 自动 | 创建时间 |

### 4.5 `sample_works`（作品组 · 瀑布流主数据源）

> 2026-11-04 新增。样片页改为「一组照片 = 一个作品」的双列瀑布流，本集合是唯一数据源；`samples` / `sample_categories` 为旧方案保留，迁移完可废弃。详见 [docs/sample-waterfall.md](file:///d:/Fey/Desktop/code/陪拍作品展示小程序/WeChatProjects/Trifluis/docs/sample-waterfall.md)。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `_id` | string | 自动 | 文档 ID |
| `title` | string | 必填 | 作品标题 |
| `imageFileIds` | string[] | 必填 | 这一组作品的全部图片 FileID |
| `coverFileId` | string | 必填 | 封面图 = `imageFileIds[0]` |
| `coverRatio` | number | 必填 | 封面宽高比（宽/高），瀑布流按它算卡片高度 |
| `count` | number | 必填 | 图片数量 |
| `order` | number | 必填 | 排序权重，新建时写时间戳（越大越靠前） |
| `visible` | boolean | 默认 true | 是否展示 |
| `createdAt` | date | 自动 | 创建时间 |
| `updatedAt` | date | 自动 | 更新时间 |

### 4.6 `schedule`（日程安排）

按日期为粒度，一条记录代表一天。

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `_id` | string | 自动 | 文档 ID |
| `date` | string | 必填，格式 `YYYY-MM-DD`，唯一 | 日期 |
| `city` | string | 必填 | 所在城市 |
| `slots` | string[] | 必填，元素如 `09:00-12:00` | 可约时段数组；空数组代表全天不可约 |
| `available` | boolean | 默认 true | 是否可约开关；false 时前端置灰 |
| `note` | string | 可选 | 备注（如「外地档期」） |
| `updatedAt` | date | 自动 | 更新时间 |

### 4.7 集合权限设置

| 集合 | 读权限 | 写权限 |
| --- | --- | --- |
| `profile` | 所有用户可读 | 仅创建者可写（管理员） |
| `home_articles` | 所有用户可读 | 仅创建者可写 |
| `sample_categories` | 所有用户可读 | 仅创建者可写 |
| `samples` | 所有用户可读 | 仅创建者可写（旧方案，迁移后可废弃） |
| `sample_works` | 所有用户可读 | 仅创建者可写 |
| `schedule` | 所有用户可读 | 仅创建者可写 |

云存储权限：所有用户可读，仅创建者可写。

---

## 五、 CMS 模型设计

通过云开发控制台 → 内容管理 CMS 创建以下模型，每个模型对应一个集合。模型字段须与第四章数据模型一致。

| CMS 模型名 | 对应集合 | 字段配置要点 |
| --- | --- | --- |
| 首页简介 | `profile` | 单条；`avatarFileId` 用图片字段；其余用文本字段 |
| 首页文案 | `home_articles` | `content` 用富文本字段；`imageFileIds` 用图片字段（多选）；`tags` 用标签字段；`order`/`visible` 用数字/开关 |
| 样片分类 | `sample_categories` | `name` 唯一；`order`/`visible` |
| 作品样片 | `samples` | `categoryId` 用关联字段（关联「样片分类」）；`imageFileId`/`thumbFileId` 用图片字段 |
| 日程安排 | `schedule` | `date` 用日期字段；`slots` 用多选或自定义字段；`available` 用开关；`city` 用文本 |

> 备注：CMS 字段配置在云开发控制台可视化完成，无需写代码。

---

## 六、 页面规格

### 6.1 首页（`pages/home/index`）— 对应 PRD §2.1.1 / §3.1

**布局**：上下结构
- 顶部 hero 卡片：横向布局，左侧头像（圆形，64×64px）+ 右侧昵称 + Slogan。
- 主体文章流：单列纵向滚动，每篇文章渲染为 `portfolio-card` 卡片。
- 底部「联系约拍」CTA 卡片：黑底白字，点击复制微信号或跳转客服会话。

**数据绑定**：
- `profile` 单条记录 → 头像 / 昵称 / Slogan
- `home_articles` 按 `order` 升序且 `visible=true` → 文章列表

**交互规则**：
- `onLoad` 时并发拉取 `profile` + `home_articles`，显示骨架占位。
- `onPullDownRefresh` 触发重新拉取，完成后 `wx.stopPullDownRefresh()`。
- 富文本 `content` 用 `rich-text` 组件渲染；图片走 `imageFileId`。
- 头像/缩略图用 `lazy-load` 减少首屏流量。

**空状态**：若 `home_articles` 为空，显示「暂无文案，敬请期待」占位。

### 6.2 样片页（`pages/samples/index`）— 对应 PRD §2.1.2 / §3.2

> 2026-11-04 改版：取消分类栏，改为**整屏双列瀑布流 + 左上角发布占位格**。完整设计与运维说明见 [docs/sample-waterfall.md](file:///d:/Fey/Desktop/code/陪拍作品展示小程序/WeChatProjects/Trifluis/docs/sample-waterfall.md)。

**布局**：整屏双列瀑布流
- 两列等宽，列间距 12rpx，页面左右内边距 12rpx。
- 一个格子 = **一个作品组**（标题 + N 张图），封面高度按 `coverRatio` 自适应（1:1 / 3:4 混排）。
- 左上角（第一列顶部）固定一个**「发布样片」占位格**：1:1 正方形，面积≈全屏 1/4，底色 `@color-bg-soft`（比页面底色深一档），中间一个加号。仅管理员可见。

**数据绑定**：
- `onLoad` 拉取 `sample_works`（`visible=true`，按 `order` 降序），分页 20 条，滚动到底加载下一页。
- 首屏加载中显示骨架占位（每列 3 个），无白屏。
- 瀑布流高度由 `coverRatio` 精确预估，文字区高度固定，不做渲染后二次测量。

**交互规则**：
- 点击卡片 → 跳转 `pages/sample-detail`，展示整组图片；点击图片调用 `wx.previewImage`，`urls` 传这一组作品的全部图片，支持左右滑动。
- 点击左上角占位格 → 跳转 `pages/sample-edit`（选图 + 标题 + 提交）。
- 下拉刷新（`scroll-view` 的 `refresher-enabled`）重新拉取首屏。

**权限**：`utils/admin.js` 判定管理员 —— 开发期 `config.allowGuestUpload = true` 谁都能发；正式版改为 `false` + `config.adminOpenids` 白名单，靠云函数 `getOpenId` 取当前用户 openid。

**空状态**：无作品时显示「暂无样片」。

### 6.3 日程页（`pages/schedule/index`）— 对应 PRD §2.1.3 / §3.3

**布局**：上下结构
- 上半部分：月历视图，可左右切换月份。
- 下半部分：选中日期的详情卡片。

**数据绑定**：
- 进入页面拉取当前月 + 后两个月（共 3 个月）的 `schedule` 记录，缓存到内存。
- 切换月份时若内存无该月数据，按需拉取。

**月历单元格状态规则**：

| 状态 | 触发条件 | 视觉表现 |
| --- | --- | --- |
| 其他月 | 当月前后灰色日期 | 浅灰文字 |
| 已过期 | 早于今天且非今天 | 浅灰 + 删除线，不可点 |
| 今天 | 等于今天 | 描边高亮 |
| 可约 | `available=true` 且 `slots.length>0` | 文字黑色 + 底部小圆点 |
| 不可约 | `available=false` 或 `slots=[]` | 文字浅灰 + 斜杠划掉，不可点 |
| 选中 | 用户点击 | 黑底白字，圆点变白 |

**交互规则**：
- 点击可约日期：下方卡片展示「城市 + 时段列表」。
- 点击不可约日期：无响应或 toast 提示「今日暂无可约时段」。
- 切换月份后重置下方详情为「点击上方日期查看可约时段」占位。

**空状态**：选中日期无 `schedule` 记录，显示「今日暂无可约时段」。

### 6.4 自定义 Tabbar（`custom-tab-bar/index`）

- 三个 Tab：「首页」「样片」「日程」，对应 `pages/home/index`、`pages/samples/index`、`pages/schedule/index`。
- 图标用 inline SVG 或 base64，激活态填充主色 `#a67c52`。
- 跳转用 `wx.switchTab`，激活态由当前页面 `onShow` 时同步回 tabbar。

---

## 七、 非功能要求

### 7.1 性能

- 首页首屏渲染 < 1s（含骨架）。
- 样片缩略图启用 `lazy-load`；分类切换 < 200ms 出现占位图。
- 月历单元格渲染 < 100ms；切换月份 < 500ms 拉取数据。
- 单分类样片超过 50 张时考虑分页（每页 30 张，滚动到底加载）。

### 7.2 兼容性

- 基础库 ≥ 3.7.8（与 `project.config.json` 一致）。
- 适配 iPhone 安全区（`safe-area-inset-bottom`）。
- 大字号 / 小屏字号自适应（rpx 单位）。

### 7.3 安全

- 所有集合读权限对所有用户开放（PRD §1.2 要求免登录），但写权限仅限管理员。
- 不在前端暴露任何管理员密钥。
- CMS 后台通过云开发控制台账号体系鉴权，不依赖小程序前端登录态。

### 7.4 可维护性

- 所有文案、分类、样片、日程数据均存云数据库，**严禁硬编码于代码**（PRD §6.1）。
- 颜色、间距等抽到 `variable.less` 全局变量。
- 接口层（`api/*.js`）统一封装云数据库查询，便于后续替换为云函数。

### 7.5 视觉规范（Design Tokens）

> 源自 [docs/ui_design.html](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/docs/ui_design.html)，已同步至 `variable.less`；新增样式须复用以下变量，**禁止散落 hex**。

**色板**

| Token | 值 | 用途 |
| --- | --- | --- |
| `--color-primary` | `#a67c52` | 主色：分类激活边、可约圆点、tag/slot 文字、tab 激活填充 |
| `--color-text` | `#2c2825` | 主文字、选中日期底色、联系卡渐变深端 |
| `--color-text-secondary` | `#6b5b4d` | 次文字（昵称副标、日历箭头） |
| `--color-text-muted` | `#8a7d6e` | 弱文字（详情标签） |
| `--color-text-disabled` | `#b0a596` | 占位/元信息/非激活 tab |
| `--color-text-faded` | `#d4c5b0` | 其他月、不可约、已过期日期 |
| `--color-bg` | `#f5f1eb` | 页面底色 |
| `--color-card` | `#fff` | 卡片底色 |
| `--color-tag-bg` | `#f5e9d8` | tag / 时段 pill 底色 |
| `--color-hero-gradient` | `linear-gradient(135deg, #f5e9d8 0%, #e8d4b8 100%)` | 首页 hero 背景 |
| `--color-cta-gradient` | `linear-gradient(135deg, #2c2825 0%, #4a3f35 100%)` | 联系约拍 CTA 背景 |

**尺寸与间距**

| Token | 值 | 用途 |
| --- | --- | --- |
| `--radius-card` | `14px` | 文章卡 / 详情卡 / 联系卡 |
| `--radius-thumb` | `8px` | 缩略图、文章内配图 |
| `--radius-pill` | `16~20px` | tag / 时段 pill / CTA 按钮 |
| `--space-card` | `10px` | 卡片间距、卡片与屏幕边距 |
| `--pad-card` | `16~20px` | 卡片内边距 |
| `--avatar-size` | `64px` | 圆形头像 |
| `--sidebar-width` | `90~100px` | 样片页左侧分类栏 |
| `--thumb-ratio` | `3:4` | 缩略图竖图比例 |
| `--cal-cell-ratio` | `1:1` | 月历单元格比例 |
| `--tabbar-height` | `64px` + `safe-area-inset-bottom` | 自定义 tabbar 高度 |

**组件样式约定**

| 组件 | 关键样式 |
| --- | --- |
| 文章卡 | 白底、`--radius-card`、`18px` 内边距；标题 17px/700，正文 13px/1.85 行高 |
| tag / 时段 pill | `--color-tag-bg` 底 + `--color-primary` 文字，`--radius-pill` |
| 分类激活态 | 白底、左侧 3px `--color-primary` 边、文字加粗 |
| 联系约拍 CTA | `--color-cta-gradient` 底、`--color-tag-bg` 文字与按钮 |
| 月历单元格 | today：1px `--color-primary` 描边；available：底部 5px 圆点；selected：`--color-text` 底 + 白字 + 圆点转白；past：删除线 + `--color-text-faded`；other-month：`--color-text-faded` |

---

## 八、 开放问题

| 编号 | 问题 | 影响范围 | 建议处理 |
| --- | --- | --- | --- |
| Q1 | 微信云开发环境 ID 是否已创建？appid `wx816a319e6f06f17b` 是否开通了云开发？ | app.js 初始化、所有数据查询 | 需用户确认环境 ID，否则开发期可用 mock 数据兜底 |
| Q2 | 「联系约拍」CTA 的联系方式如何提供？复制微信号 / 跳客服会话 / 跳外部链接？ | 首页底部卡片交互 | 建议复制微信号（最简），需用户给出微信号字符串 |
| Q3 | 首页文案富文本是用 HTML 还是 Markdown？CMS 富文本字段默认输出 HTML。 | `portfolio-card` 渲染逻辑 | 建议用 HTML + `rich-text` 组件，CMS 默认即 HTML |
| Q4 | 样片缩略图是否需要后端裁剪，还是直接用原图？ | 云存储成本 / 加载速度 | 建议管理员上传时同时上传缩略图字段；缺省时用原图 |
| Q5 | 日程是否需要展示过去日期的可约历史（用于回顾）？ | 日程页数据范围 | PRD §3.3 倾向不展示，过期日期置灰不可点 |
| Q6 | 是否需要分享（onShareAppMessage）能力？ | 全局 | 建议三页都配置分享，标题用昵称 + Slogan |
