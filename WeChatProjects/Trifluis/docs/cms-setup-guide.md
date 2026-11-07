# 云环境配置与数据录入操作指南（Cloud & CMS Setup Guide）

| 文档属性 | 内容 |
| --- | --- |
| 文档名称 | 云环境配置与数据录入操作指南 |
| 文档版本 | v1.1 |
| 创建日期 | 2026-08-18 |
| 最后评审 | 2026-08-25 |
| 对应规范 | [docs/spec.md](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/docs/spec.md) |
| 对应任务 | [docs/tasks.md](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/docs/tasks.md) T01、T06-T14、T45-T50 |
| 对应验收 | [docs/checklist.md](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/docs/checklist.md) §五 / §八 / §一-§四 / §六 / §七 |
| 适用人群 | 项目管理员（摄影师本人）+ 开发者 |

> 本指南覆盖**代码无法自动完成**的部分：开通云开发环境、创建集合与权限、CMS 建模、录入真实数据，以及按 [checklist.md](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/docs/checklist.md) 逐项验收。
> 代码层任务已全部完成（T02-T05、T15-T44），[config/index.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/config/index.js) 默认 `useMock: true`，**小程序无需云环境即可在开发者工具直接预览全部 UI 与交互**。
> 本指南每一阶段均标注对应的 checklist 验收项，便于边操作边打勾。

---

## 目录

1. [阶段一：开通云开发并接入环境](#阶段一开通云开发并接入环境) — checklist §八 Q1 / §六 免登录·安全
2. [阶段二：创建数据库集合与权限](#阶段二创建数据库集合与权限) — checklist §五 / §六 安全
3. [阶段三：开通 CMS 并建模](#阶段三开通-cms-并建模) — checklist §五
4. [阶段四：录入真实数据（可直接复制）](#阶段四录入真实数据可直接复制) — checklist §五 / §一-§三 空状态
5. [阶段五：开放问题逐项决策](#阶段五开放问题逐项决策) — checklist §八 Q1-Q6
6. [阶段六：运行时验收对照（按 checklist 逐条）](#阶段六运行时验收对照按-checklist-逐条) — checklist §一-§四 / §六 / §七
7. [附录：常见问题](#附录常见问题)

---

## 阶段一：开通云开发并接入环境

> 对应 checklist §八 Q1（云环境 ID 确认）、§六 免登录（访客无需登录即可读）、§六 安全（不暴露密钥）。
> 对应任务 T01。

### 1.1 开通云开发环境

1. 打开**微信开发者工具**，导入本项目（appid：`wx816a319e6f06f17b`，见 [project.config.json](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/project.config.json)）。
2. 工具栏点击**「云开发」**图标（或菜单「项目 → 云开发」）。
3. 首次使用弹出开通向导：
   - **环境名称**：建议 `trifluis-prod`（生产）或 `trifluis-dev`（开发）。
   - **计费方式**：个人开发者建议先选「按量付费」，每月有免费额度，足以支撑个人作品展示的访问量。
   - 创建完成后，控制台首页会显示**环境 ID**，形如 `trifluis-prod-0gxxxxxxxxxxxx`。
4. **复制环境 ID**（不要复制环境名称，必须是 ID 字符串）。

### 1.2 写入环境 ID 并关闭 mock

打开 [config/index.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/config/index.js)，把环境 ID 填入 `cloudEnvId`，并把 `useMock` 改为 `false`：

```js
const config = {
  cloudEnvId: 'trifluis-prod-0gxxxxxxxxxxxx', // ← 替换为你的真实环境 ID
  useMock: false, // 接入云开发后改为 false
  baseUrl: '', // 兜底 HTTP 基址（仅 api/request.js 外部接口场景使用，当前业务走云开发/mock）
};
```

> `baseUrl` 为兜底字段，当前业务走云数据库 + 云存储，保持空字符串即可。

### 1.3 验证初始化成功

1. 重新编译小程序（Ctrl/Cmd + B）。
2. 打开调试器 → Console，**不应出现** `cloud init failed` 或 `云开发未初始化` 报错。
3. 进入首页，若集合尚未录入数据，会显示空状态占位（属正常，待阶段四录入后即正常）。

✅ 验收勾选：checklist §八 Q1「已确认云开发环境 ID，写入 config/index.js」。

---

## 阶段二：创建数据库集合与权限

> 对应 checklist §五「5 个模型均创建成功」前置、§六 安全「所有集合读权限对所有用户开放；写权限仅限管理员」。
> 对应任务 T06、T07、T08。

### 2.1 创建 5 个集合

云开发控制台 → **数据库** → 「+」新建集合，依次创建：

| 集合名 | 用途 | 记录条数 | 对应 CMS 模型 |
| --- | --- | --- | --- |
| `profile` | 首页个人简介 | 单条 | 首页简介 |
| `home_articles` | 首页约拍文案 | 多条 | 首页文案 |
| `sample_categories` | 样片分类 | 5 条 | 样片分类 |
| `samples` | 作品样片 | 多条 | 作品样片 |
| `schedule` | 日程安排 | 多条 | 日程安排 |

> ⚠️ 集合名必须**全小写、下划线分隔**，与 [api/home.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/api/home.js) / [api/samples.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/api/samples.js) / [api/schedule.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/api/schedule.js) 中的调用名严格一致，否则查不到数据。

### 2.2 配置集合权限（关键）

每个集合默认权限是「仅创建者可读写」，**必须修改**为「所有用户可读，仅创建者可写」，否则访客打开小程序看不到任何数据。

1. 进入集合详情 → **「权限设置」**标签。
2. 选择「**所有用户可读，仅创建者可写**」。
3. 5 个集合均按此配置。

> 这一步直接满足 PRD §1.2「访客零门槛、无需登录」与 checklist §六 免登录/安全两项验收。

### 2.3 配置云存储权限与目录

1. 云开发控制台 → **存储** → 权限设置 → 同样选「所有用户可读，仅创建者可写」。
2. 在存储根目录新建 3 个文件夹（便于管理）：
   - `avatar/` — 头像
   - `home-articles/` — 首页文案配图
   - `samples/` — 样片原图与缩略图

### 2.4 真机预览的域名配置（上线前必做）

真机预览/正式版需在小程序后台配置 downloadFile 合法域名：

1. 登录 [mp.weixin.qq.com](https://mp.weixin.qq.com) → 开发 → 开发管理 → 服务器域名。
2. 在 **downloadFile 合法域名**添加云存储 CDN 域名（形如 `https://your-env-id-xxxx.cos.ap-shanghai.myqcloud.com`，可在云开发控制台 → 存储 → 概览复制）。
3. 开发期可在开发者工具 → 详情 → 本地设置 → 勾选「**不校验合法域名、web-view、TLS 版本以及 HTTPS 证书**」绕过（仅开发期有效，正式版必须配置域名）。

✅ 验收勾选：checklist §六 安全三项。

---

## 阶段三：开通 CMS 并建模

> 对应 checklist §五「5 个模型均创建成功，字段与 spec §四 一致」「categoryId 关联可选」「date 为日期、slots 支持多值」「图片字段支持多图上传并返回 FileID」。
> 对应任务 T09-T13。

### 3.1 开通内容管理 CMS

1. 云开发控制台 → **「更多」→「内容管理」** → 开通（首次需绑定腾讯云账号并设置管理员密码）。
2. 开通后得到一个 CMS 后台网址（形如 `https://xxx.cms.cloudendpoint.cn`），用管理员账号登录。
3. CMS 内点击「+」新建项目，关联到本项目云环境。

### 3.2 创建 5 个模型

在 CMS 项目内 **「模型」→「新建模型」**。每个模型对应一个集合，**模型标识必须等于集合名**（`profile` / `home_articles` / `sample_categories` / `samples` / `schedule`）。

#### 模型 1：首页简介（`profile`）

| 字段名 | 字段标识 | 类型 | 必填 | 备注 |
| --- | --- | --- | --- | --- |
| 头像 | `avatarFileId` | 图片 | ✅ | 单图；存入 `avatar/` |
| 昵称 | `nickname` | 单行文本 | ✅ | ≤16 字 |
| 一句话简介 | `slogan` | 单行文本 | ✅ | ≤30 字 |

> 此模型限制为单条记录（手动保持只录入 1 条），对应 checklist §五「首页简介仅 1 条记录可编辑」。

#### 模型 2：首页文案（`home_articles`）

| 字段名 | 字段标识 | 类型 | 必填 | 备注 |
| --- | --- | --- | --- | --- |
| 标题 | `title` | 单行文本 | ✅ | |
| 元信息 | `meta` | 单行文本 | | 显示在标题上方小字，如「2026.08.10 · 关于约拍」 |
| 正文 | `content` | 富文本 | ✅ | 输出 HTML，小程序用 `<rich-text>` 渲染 |
| 内嵌图片 | `imageFileIds` | 图片 | | 多选；存入 `home-articles/` |
| 标签 | `tags` | 标签 / 单行文本数组 | | 数组形式 |
| 排序 | `order` | 数字 | ✅ | 小在前 |
| 是否展示 | `visible` | 布尔 | | 默认 true |

#### 模型 3：样片分类（`sample_categories`）

| 字段名 | 字段标识 | 类型 | 必填 | 备注 |
| --- | --- | --- | --- | --- |
| 分类名 | `name` | 单行文本 | ✅ | 唯一 |
| 排序 | `order` | 数字 | ✅ | |
| 是否展示 | `visible` | 布尔 | | 默认 true |

#### 模型 4：作品样片（`samples`）

| 字段名 | 字段标识 | 类型 | 必填 | 备注 |
| --- | --- | --- | --- | --- |
| 所属分类 | `categoryId` | 关联 | ✅ | 关联「样片分类」模型，对应 checklist §五「categoryId 关联可选」 |
| 原图 | `imageFileId` | 图片 | ✅ | 单图，高分辨率；存入 `samples/` |
| 缩略图 | `thumbFileId` | 图片 | | 单图，3:4 比例小图，缺省时前端用原图 |
| 说明 | `caption` | 单行文本 | | |
| 排序 | `order` | 数字 | ✅ | 同分类内排序 |
| 是否展示 | `visible` | 布尔 | | 默认 true |

#### 模型 5：日程安排（`schedule`）

| 字段名 | 字段标识 | 类型 | 必填 | 备注 |
| --- | --- | --- | --- | --- |
| 日期 | `date` | 日期 | ✅ | 唯一；CMS 输出会被 [api/schedule.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/api/schedule.js) 标准化为 `YYYY-MM-DD` |
| 城市 | `city` | 单行文本 | ✅ | |
| 可约时段 | `slots` | 多行文本 / 数组 | ✅ | 见下方兼容说明 |
| 是否可约 | `available` | 布尔 | | false 时前端置灰，默认 true |
| 备注 | `note` | 单行文本 | | 如「外地档期」「当日已满」 |

> **slots 字段兼容说明**：若 CMS 没有「数组」类型，可改用「多行文本」，每行一个时段。此时需在 [api/schedule.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/api/schedule.js) 的数据映射处加一行兼容：
> ```js
> slots: Array.isArray(item.slots) ? item.slots : String(item.slots).split(/\r?\n/).filter(Boolean),
> ```
> 已确认富文本字段输出为 HTML（对应 checklist §八 Q3）。

✅ 验收勾选：checklist §五 全部 7 项。

---

## 阶段四：录入真实数据（可直接复制）

> 对应 checklist §五「图片字段多图上传」「categoryId 关联可选」、§一/§二/§三 各模块空状态验证、§六「代码中无硬编码业务内容」。
> 对应任务 T14。
> 以下文案、分类、日程样本取自 [mock/portfolio.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/mock/portfolio.js)，可直接复制到 CMS。

### 4.1 首页简介（1 条）

进入「首页简介」模型 → 新建记录：

| 字段 | 值 |
| --- | --- |
| 头像 `avatarFileId` | 上传一张摄影师头像（建议方形、≥400×400）到 `avatar/` |
| 昵称 `nickname` | `三水 Trifluis` |
| 一句话简介 `slogan` | `用胶片记录每一个温柔瞬间 · 全国约拍` |

### 4.2 首页文案（2 条）

#### 文案 1

| 字段 | 值 |
| --- | --- |
| 标题 `title` | `嗨，很高兴遇见你。` |
| 元信息 `meta` | `2026.08.10 · 关于约拍` |
| 正文 `content`（复制到富文本编辑器源码模式） | 见下方 HTML |
| 标签 `tags` | `复古风`、`日系`、`新中式` |
| 内嵌图片 `imageFileIds` | 上传 2 张横图到 `home-articles/`（可选） |
| 排序 `order` | `1` |
| 是否展示 `visible` | `true` |

文案 1 正文 HTML：

```html
<p>我是三水，一名独立摄影师，喜欢用胶片记录生活里那些温柔的、不期而遇的瞬间。无论是清新日系、复古胶片，还是新中式的素雅，希望我们能在合适的季节相遇，一起拍下属于你的故事。</p>
```

#### 文案 2

| 字段 | 值 |
| --- | --- |
| 标题 `title` | `约拍流程` |
| 元信息 `meta` | `2026.08.10 · 关于流程` |
| 正文 `content` | 见下方 HTML |
| 标签 `tags` | `流程说明` |
| 内嵌图片 `imageFileIds` | （不传） |
| 排序 `order` | `2` |
| 是否展示 `visible` | `true` |

文案 2 正文 HTML：

```html
<p>约拍流程很简单：在「样片」里挑出你喜欢的风格，再到「日程」里看看有没有合适的时间。看到喜欢的日子，直接通过下方联系方式告诉我，我们一起敲定细节。</p>
<p>每一组作品都会在拍摄后 7-10 个工作日内完成精修交付，电子版与底片均可获得。期待与你的相遇。</p>
```

> 富文本仅支持受支持的 HTML 子集（`<p>` `<img>` `<h2>` `<strong>` `<br>` 等），不要插入 `<style>` `<script>`，否则 [components/portfolio-card](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/components/portfolio-card/index.wxml) 的 `<rich-text>` 会过滤掉。

### 4.3 样片分类（5 条）

进入「样片分类」模型，依次新建：

| 分类名 `name` | 排序 `order` | 是否展示 `visible` |
| --- | --- | --- |
| 复古风 | 1 | true |
| 日系 | 2 | true |
| 胶片 | 3 | true |
| 新中式 | 4 | true |
| 街拍 | 5 | true |

### 4.4 作品样片（每分类 4~6 张）

进入「作品样片」模型，为每个分类上传 4~6 张：

1. **所属分类 `categoryId`**：下拉选择对应分类（关联字段，对应 checklist §五）。
2. **原图 `imageFileId`**：上传高分辨率竖图（3:4 比例，建议 1200×1600 起）。
3. **缩略图 `thumbFileId`**（可选）：上传同图小尺寸版（300×400），缺省时前端用原图。
4. **排序 `order`**：同分类内从 0 递增。
5. **是否展示 `visible`**：true。

> 上传后 CMS 会自动生成 `cloud://` 开头的 FileID，小程序端 `<image>` 组件可直接渲染。
> 建议先用 5~6 张验证分页（[pages/samples/index.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/pages/samples/index.js) 在单分类超过 50 张时触发 `onReachBottom` 分页，对应 checklist §二数据交互末项）。

### 4.5 日程安排（10 条，覆盖三态）

> 对应 checklist §三 单元格状态六态、空状态。
> 以下日期以**今天 2026-08-25**为基准计算。录入时请按**录入当天**重新推算（保留 2 条过期、6 条未来可约、2 条未来不可约的分布即可）。

进入「日程安排」模型，依次新建（日期 `date` 用日期选择器，时段 `slots` 每行一个）：

#### A. 未来可约（6 条）— 验证「可约」态（黑字 + 底部圆点）

| 日期 `date` | 城市 `city` | 可约时段 `slots` | `available` | 备注 `note` |
| --- | --- | --- | --- | --- |
| 2026-08-27 | 北京 | `09:00-12:00` / `14:00-17:00` | true | |
| 2026-08-30 | 上海 | `14:00-17:00` / `18:00-21:00` | true | |
| 2026-09-03 | 北京 | `09:00-12:00` | true | |
| 2026-09-06 | 杭州 | `14:00-17:00` | true | |
| 2026-09-10 | 成都 | `14:00-17:00` / `18:00-21:00` | true | |
| 2026-09-14 | 北京 | `09:00-12:00` / `14:00-17:00` | true | |

#### B. 未来不可约（2 条）— 验证「不可约」态（浅灰 + 斜杠，不可点）

| 日期 `date` | 城市 `city` | 可约时段 `slots` | `available` | 备注 `note` |
| --- | --- | --- | --- | --- |
| 2026-09-01 | 上海 | （留空） | **false** | 当日已满 |
| 2026-09-07 | 杭州 | （留空） | **false** | |

#### C. 已过期（2 条）— 验证「已过期」态（浅灰 + 删除线，不可点）

| 日期 `date` | 城市 `city` | 可约时段 `slots` | `available` | 备注 `note` |
| --- | --- | --- | --- | --- |
| 2026-08-22 | 北京 | `09:00-12:00` | true | （虽可约但已过期） |
| 2026-08-24 | 上海 | （留空） | false | |

> **「今天」态**由前端自动渲染（[calendar-month/index.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/components/calendar-month/index.js) 比较当前日期），无需录入；只要今天日期落在当前月，就会高亮描边。
> **「其他月」态**由月历矩阵自动渲染上下月灰色日期，无需录入。

✅ 验收勾选：checklist §五 数据相关项、§三 单元格状态六态、§一/§二/§三 空状态。

---

## 阶段五：开放问题逐项决策

> 对应 checklist §八 Q1-Q6。以下为推荐答案与对应操作，逐项确认后打勾。

### Q1 云开发环境 ID 是否已创建？

- **答案**：是。已在阶段一开通并填入 [config/index.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/config/index.js) `cloudEnvId`，`useMock` 改为 `false`。
- **操作**：见阶段一。

### Q2 「联系约拍」CTA 的联系方式如何提供？

- **答案**：采用**复制微信号**方案（最简、无需客服会话配置）。
- **现状**：[pages/home/index.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/pages/home/index.js) 顶部 `WECHAT_ID` 常量已实现 `wx.setClipboardData` 复制 + toast 反馈。
- **操作**：把 [pages/home/index.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/pages/home/index.js#L3) 的 `WECHAT_ID = 'san_shui_photo'` 改为你的真实微信号。若日后要改为客服会话，替换为 `wx.openCustomerServiceChat`（需在 mp 后台开通客服）。

### Q3 首页文案富文本用 HTML 还是 Markdown？

- **答案**：**HTML**。CMS 富文本字段默认输出 HTML，小程序用 `<rich-text nodes>` 渲染，无需额外转换。
- **操作**：见阶段四 4.2，直接粘贴 HTML 到富文本源码模式。

### Q4 样片缩略图是否需要后端裁剪？

- **答案**：**管理员上传时同时上传缩略图字段**；缺省时前端用原图（[components/sample-grid](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/components/sample-grid) 优先取 `thumbFileId`，无则取 `imageFileId`）。
- **操作**：见阶段四 4.4。批量上传时可先只填原图，后续为高频访问分类补缩略图以省流量。

### Q5 是否展示过去日期的可约历史？

- **答案**：**不展示为可约**。过期日期即使有数据也置灰不可点（[calendar-month/index.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/components/calendar-month/index.js) `isBeforeToday` 判断），符合 PRD §3.3。
- **操作**：无需额外处理，已由前端实现。阶段四 C 组已验证过期置灰。

### Q6 是否启用分享能力？

- **答案**：**三页均启用**。已实现 `onShareAppMessage`，标题为「三水 Trifluis · ${slogan}」，path 回当前页。
- **操作**：无需额外处理，见 [pages/home/index.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/pages/home/index.js) / [pages/samples/index.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/pages/samples/index.js) / [pages/schedule/index.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/pages/schedule/index.js)。

✅ 验收勾选：checklist §八 全部 6 项。

---

## 阶段六：运行时验收对照（按 checklist 逐条）

> 以下按 [checklist.md](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/docs/checklist.md) 模块顺序，逐条给出**操作路径 → 预期结果**，便于在开发者工具/真机逐项打勾。

### 6.1 首页模块（checklist §一）

#### 布局与渲染

| # | 操作 | 预期结果 |
| --- | --- | --- |
| 1 | 打开小程序，默认进首页 | 顶部 hero 卡片：圆形头像（64px）+ 昵称「三水 Trifluis」+ Slogan |
| 2 | 滚动主体 | 单列纵向文章流，图文混排完整渲染 |
| 3 | 查看富文本 | 标题、段落、图片、标签按 CMS 录入样式呈现 |
| 4 | 滚动到底部 | 「联系约拍」CTA 卡片可见，文案「添加微信沟通详情」 |

#### 数据与交互

| # | 操作 | 预期结果 |
| --- | --- | --- |
| 5 | 切换到其他 Tab 再切回首页 | Tab 默认选中首页，自动加载最新内容 |
| 6 | 首页下拉 | 触发刷新动效，完成后正确停止（无持续转圈） |
| 7 | CMS 修改一条 home_articles → 小程序下拉 | 立即看到新内容，无需重新打开小程序 |
| 8 | 点击「联系我」按钮 | 复制微信号到剪贴板，出现 toast「微信号已复制」 |
| 9 | 观察图片加载 | 所有图片懒加载（滚动到可视区才加载） |

#### 空状态

| # | 操作 | 预期结果 |
| --- | --- | --- |
| 10 | 清空 `profile` 集合 → 进首页 | hero 卡片有占位提示 |
| 11 | 清空 `home_articles` 集合 → 进首页 | 主体显示「暂无文案，敬请期待」 |

### 6.2 样片模块（checklist §二）

#### 布局与渲染

| # | 操作 | 预期结果 |
| --- | --- | --- |
| 12 | 切到样片 Tab | 左右分栏，左侧约 90~100px，右侧约 3/4 |
| 13 | 查看左侧分类 | 垂直陈列 5 个分类，激活态左侧主色边 + 加粗 |
| 14 | 查看右侧网格 | 2 列 grid，缩略图 3:4 竖图比例 |
| 15 | 观察缩略图 | `mode=aspectFill` 无变形 |

#### 数据与交互

| # | 操作 | 预期结果 |
| --- | --- | --- |
| 16 | 首次进入 | 默认选中第一个分类（复古风），展示其下作品 |
| 17 | 点击左侧「日系」 | 右侧立即出现骨架占位图（无白屏），随后渲染 |
| 18 | 点击任一缩略图 | 全屏 `wx.previewImage` 预览 |
| 19 | 预览中左右滑动 | 可浏览该分类所有图片 |
| 20 | 单分类录 >50 张 → 滚动到底 | 自动加载下一页（可选验证，需准备 >50 张数据） |

#### 空状态

| # | 操作 | 预期结果 |
| --- | --- | --- |
| 21 | 清空 `sample_categories` → 进样片页 | 显示「暂无分类」 |
| 22 | 某分类下 `samples` 为空 → 切到该分类 | 显示「该分类下暂无作品」 |

### 6.3 日程模块（checklist §三）

#### 布局与渲染

| # | 操作 | 预期结果 |
| --- | --- | --- |
| 23 | 切到日程 Tab | 上方月历 7 列 grid，行数为当月所需 |
| 24 | 查看标题 | 「YYYY年M月」格式，左右箭头可切换 |
| 25 | 查看下方详情卡 | 至少 140px 高，空数据时不塌陷 |

#### 单元格状态（参考阶段四录入数据）

| # | 状态 | 预期表现 |
| --- | --- | --- |
| 26 | 其他月 | 浅灰文字（`#d4c5b0`） |
| 27 | 已过期（如 8-22） | 浅灰 + 删除线，点击无响应 |
| 28 | 今天 | 主色描边高亮 |
| 29 | 可约（如 8-27） | 黑字 + 底部主色小圆点 |
| 30 | 不可约（如 9-01） | 浅灰 + 斜杠划掉，不可点 |
| 31 | 选中（点击 8-27） | 黑底白字，圆点变白 |

#### 数据与交互

| # | 操作 | 预期结果 |
| --- | --- | --- |
| 32 | 首次进入 | 默认拉取当前月 + 后两个月日程数据 |
| 33 | 点击右箭头切下月 | 若内存无数据则按需拉取，<500ms |
| 34 | 点击可约日期 8-27 | 下方立即显示「城市：北京」+ 时段列表 |
| 35 | 点击不可约日期 9-01 | 无响应或提示「今日暂无可约时段」 |
| 36 | 切换月份 | 详情区重置为「点击上方日期查看可约时段」占位 |
| 37 | CMS 修改某日程城市/时段 → 刷新 | 城市与时段正确更新 |

#### 空状态

| # | 操作 | 预期结果 |
| --- | --- | --- |
| 38 | 选中无 `schedule` 记录的日期 | 显示「今日暂无可约时段」 |

### 6.4 自定义 Tabbar（checklist §四）

| # | 操作 | 预期结果 |
| --- | --- | --- |
| 39 | 查看底部 Tab | 三 Tab 等宽：首页 / 样片 / 日程 |
| 40 | 查看激活态 | 主色 `#a67c52` 填充，非激活灰字 |
| 41 | 点击各 Tab | `wx.switchTab` 切换（非 navigateTo，无页面栈堆积） |
| 42 | 切换后 | 当前页 `onShow` 同步 `selected` 索引到 tabbar |
| 43 | iPhone X 真机 | 底部留 `safe-area-inset-bottom`，无遮挡 |

### 6.5 跨模块通用（checklist §六）

#### 内容动态化

| # | 验证 | 操作 |
| --- | --- | --- |
| 44 | 文案/分类/样片/日程均来自云数据库 | grep 业务代码无硬编码（代码侧已确保，[mock/portfolio.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/mock/portfolio.js) 仅为 mock） |
| 45 | 色值全在 [variable.less](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/variable.less) | 代码侧已确保，无散落品牌 hex |

#### 免登录

| # | 验证 | 操作 |
| --- | --- | --- |
| 46 | 访客全程无需手机号验证 | 三页加载均不触发 `wx.login` / `wx.getUserProfile` |
| 47 | 任意 Tab 加载不触发登录 | 直接渲染数据 |

#### 性能

| # | 验证 | 操作 |
| --- | --- | --- |
| 48 | 首页首屏渲染 <1s | 开发者工具 Performance 面板观察 |
| 49 | 样片分类切换 <200ms 出现占位 | 肉眼无白屏 |
| 50 | 月历切月 <500ms | 切月即出占位 |
| 51 | 缩略图懒加载 | 滚动到可视区才加载 |

#### 兼容性

| # | 验证 | 操作 |
| --- | --- | --- |
| 52 | 基础库 ≥3.7.8 运行 | 开发者工具切换基础库版本测试 |
| 53 | iPhone 安全区底部无遮挡 | 真机预览 |
| 54 | 大字号不溢出 | 系统设置调大字号 |

#### 安全

| # | 验证 | 操作 |
| --- | --- | --- |
| 55 | 集合读权限对所有用户开放 | 阶段二 2.2 已配置 |
| 56 | 写权限仅限管理员 | 同上 |
| 57 | 前端无密钥 | 代码侧已确保 |

#### 分享

| # | 验证 | 操作 |
| --- | --- | --- |
| 58 | 三页均配 `onShareAppMessage` | 右上角胶囊 → 转发 |
| 59 | 分享标题为「三水 Trifluis · ${slogan}」 | 转发卡片预览 |

### 6.6 项目清理核对（checklist §七）

| # | 验证 | 操作 |
| --- | --- | --- |
| 60 | 无关页面目录已删除 | `pages/` 仅剩 home/samples/schedule |
| 61 | `app.json` subpackages 无无关子包 | 见 [app.json](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/app.json) |
| 62 | 编译模式已清理 | [project.config.json](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/project.config.json) `condition` 仅 home/samples/schedule |
| 63 | 通用模块保留可用 | [api/request.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/api/request.js) / [utils/eventBus.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/utils/eventBus.js) / [utils/util.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/utils/util.js) / [behaviors/useToast.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/behaviors/useToast.js) 存在 |

> 60-62 项代码侧已完成（本次评审清理了 mock 脚手架残留与编译模式）；63 项保留可用。

### 6.7 联调闭环验证（checklist 对应 T45-T47）

| # | 操作 | 预期 |
| --- | --- | --- |
| 64 | CMS 改一条 home_articles 文案 → 首页下拉 | 内容实时生效 |
| 65 | CMS 上传新样片关联分类 → 样片页切该分类 | 立即可见 |
| 66 | CMS 改某日程城市/时段 → 日程页点该日期 | 正确更新 |

---

## 附录：常见问题

### Q1 小程序端图片不显示？

- 检查云存储权限是否「所有用户可读」（阶段二 2.3）。
- 开发者工具 → 详情 → 本地设置 → 勾选「不校验合法域名」（仅开发期）。
- 真机预览需在 mp 后台添加云存储 CDN 域名到 downloadFile 合法域名（阶段二 2.4）。

### Q2 CMS 录入的富文本小程序不渲染？

- 确认字段类型是「富文本」，输出格式 HTML。
- 小程序 `<rich-text>` 仅支持受支持 HTML 子集，不支持 `<style>` / `<script>` / `<iframe>` 等。
- 见 [components/portfolio-card/index.wxml](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/components/portfolio-card/index.wxml)。

### Q3 mock 模式下图片不显示？

- mock 用 `picsum.photos` 公开图床模拟。开发者工具需勾选「不校验合法域名」。
- 真机 mock 模式需在 mp 后台 downloadFile 合法域名添加 `https://picsum.photos`（仅 mock 需要，接入云存储后移除）。

### Q4 如何切回 mock 模式？

打开 [config/index.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/config/index.js)：把 `cloudEnvId` 置空、`useMock` 改回 `true`，重新编译。

### Q5 日程 slots 用多行文本后小程序时段不分行？

- 多行文本会在 CMS 存为带换行的字符串，需在 [api/schedule.js](file:///d:/Fey/Desktop/code/WeChatProjects/Trifluis/api/schedule.js) 数据映射处加兼容（见阶段三 3.2 slots 兼容说明）。

### Q6 录入后小程序没变化？

- 小程序端需**下拉刷新**触发重新拉取（首页）或**切 Tab 重新进入**触发 `onShow`（样片/日程）。
- 日程页切月会按需拉取，无需手动刷新。

### Q7 CMS 后台手机端能编辑吗？

- 可以。CMS 后台是响应式网页，手机/PC 浏览器均可登录编辑（PRD §2.2），对应 checklist §五「CMS 后台可通过手机浏览器登录访问」。
