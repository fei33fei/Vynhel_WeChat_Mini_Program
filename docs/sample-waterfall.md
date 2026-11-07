# 样片页 · 小红书式瀑布流改造（v2）

> 2026-11-04 实施。取代原「左侧分类栏 + 右侧 2 列 grid」方案（spec §6.2 旧版、checklist §二 旧版）。

---

## 一、 这次改了什么

| 项 | 旧方案 | 新方案 |
| --- | --- | --- |
| 布局 | 左右分栏，右侧固定 2 列 grid | **整屏双列瀑布流**，卡片高度按图片真实比例自适应 |
| 分类 | 左侧分类栏（复古风 / 日系 / 胶片…） | **取消分类**，所有作品混排（不再区分照片风格） |
| 一个格子 | 一张图 | **一组照片 = 一个作品**（标题 + N 张图） |
| 顶部 | 无 | **左上角「发布样片」占位格**：1:1 正方形（面积≈全屏 1/4），底色比页面底色深一档，中间一个加号 |
| 上传 | 只能去 CMS 后台传 | **管理员在小程序里直接发**：选图 → 起标题 → 上传云存储 → 入库 |
| 权限 | CMS 账号鉴权 | 开发期谁都能发；**上线后只有管理员 openid 能发**，其他人只看 |

新增文件：

```
pages/sample-edit/index.*        发布页（选图 + 标题 + 提交）
pages/sample-detail/index.*       作品详情页（整组图片纵向展示 + 全屏预览）
components/work-waterfall/*       双列瀑布流（含左上角发布占位格）
components/work-card/*            作品卡片（封面 + 标题 + 张数角标 + 日期）
api/works.js                      作品组 CRUD + 图片上传
utils/admin.js                    管理员身份判定
cloudfunctions/getOpenId/         取当前用户 openid（正式版鉴权用）
```

---

## 二、 瀑布流是怎么算出来的

小程序没有原生 masonry（CSS `column-count` 会把顺序竖着排，不符合瀑布流直觉），这里用「两列 + 按卡片高度贪心分配」：

1. **封面高度**：上传时用 `wx.getImageInfo` 读到图片真实宽高，存进 `coverRatio`（宽/高，`1` = 1:1，`0.75` = 3:4）。卡片封面高度 = 列宽 ÷ ratio。
2. **文字区固定高度**：标题钳制 2 行（72rpx）+ 日期行（30rpx）+ 内边距（26rpx）= 132rpx。固定住之后卡片总高可以精确预估，不需要等渲染完再测量。
3. **分配**：依次把作品放进当前累计高度更矮的一列，形成交错感。
4. **比例兜底**：`coverRatio` 会被钳制在 `0.6 ~ 1.8` 之间，防止超宽图把卡片压扁、超长图把卡片撑太高。

相关常量集中在 `components/work-waterfall/index.js` 顶部（`PAGE_PADDING_RPX` / `COLUMN_GAP_RPX` / `CARD_GAP_RPX` / `TEXT_BLOCK_RPX`），**改样式时记得同步改这几个值**，否则瀑布流高度会和实际渲染对不上。

> 想让每张卡片高度严格跟随上传图片：发布页已经把 `ratio` 存进数据库了，瀑布流直接用它，不用再改代码。

---

## 三、 数据模型：`sample_works`（作品组集合）

云开发控制台 → 数据库 → 新建集合 `sample_works`，字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `title` | string | 标题（必填） |
| `imageFileIds` | string[] | 这一组作品的全部图片 FileID |
| `coverFileId` | string | 封面 = `imageFileIds[0]` |
| `coverRatio` | number | 封面宽高比（宽/高），瀑布流算高度用 |
| `count` | number | 图片数量 |
| `order` | number | 排序，新建时写时间戳 → 越新越靠前 |
| `visible` | boolean | 是否展示，默认 true |
| `createdAt` / `updatedAt` | date | 时间戳 |

集合权限：**所有用户可读，仅创建者可写**（和其它集合一致，见 spec §4.6）。

> ⚠️ 新集合还没建时，`api/works.js` 会自动回退到 mock 数据，页面照样能跑（控制台有 warn 日志）。建好集合后自动切到真数据。

### 旧数据怎么办

老的 `samples`（按分类、单图一条）**不会被自动迁移**，需要时跑一次：

```bash
npm run sync:migrate-legacy   # 老 samples 每条 → 一个单图作品组
```

迁移完再 `npm run sync:pull`，图片就落到本机 `portfolio/images/` 了。

---

## 四、 管理员权限

### 开发期（当前默认）

`config/index.js` → `allowGuestUpload: true`：任何人都能看到左上角占位格并发布，方便联调。

### 正式版

1. 开发者工具 → 云开发 → 云函数 → 右键 `cloudfunctions/getOpenId` → **上传并部署：云端安装依赖**。
2. 用自己的微信号打开小程序 → 云开发控制台 → 云函数 → `getOpenId` → 日志里复制返回的 `openid`。
3. `config/index.js` 改成：
   ```js
   allowGuestUpload: false,
   adminOpenids: ['oXXXXXXXXXXXXXXXXXXXX'],
   ```
4. 重新上传体验版验证：你的号能看到发布入口，别人的号看不到。

> 说明：小程序端没有登录态，获取 openid 只能靠云函数，所以 `getOpenId` 是正式版的前置条件。没有它的时候 `utils/admin.js` 会保守判定为「非管理员」（不开放上传），不会出现越权。

---

## 五、 PC 端留一份作品集 + 双向同步

需求是「小程序里发的作品，这台电脑上也要留一份，而且两边能同步」。方案：

- **云端 `sample_works` 是唯一数据源**；本机 `portfolio/` 是它的完整镜像（`works.json` 清单 + `images/` 原图）。
- 同步脚本 `scripts/sync-portfolio.mjs` 用云开发 Node SDK 打通两边：

```bash
npm run sync:status          # 对比两端差异
npm run sync:pull            # 云端 → 本地（下载原图 + 刷新 works.json）
npm run sync:push            # 本地 → 云端（上传原图 + 更新记录）
npm run sync:migrate-legacy  # 旧 samples 集合 → 作品组
```

首次使用：

```bash
copy .env.example .env        # 填 TENCENTCLOUD_SECRETID / TENCENTCLOUD_SECRETKEY
npm install
```

密钥从腾讯云 CAM 控制台申请，只存在本机 `.env`，**不要提交 git、不要外发**。

这样一来，本地可以批量改标题、删图、调顺序，改完 `sync:push` 推回云端；手机端新发的，`sync:pull` 拉回本机。

---

## 六、 上线前检查

- [ ] 云开发里建好 `sample_works` 集合，权限 = 所有用户可读 / 仅创建者可写
- [ ] 云存储根目录建 `samples/` 文件夹，权限 = 所有用户可读 / 仅创建者可写
- [ ] 部署 `cloudfunctions/getOpenId`
- [ ] `config.allowGuestUpload = false` + 填好 `config.adminOpenids`
- [ ] 小程序后台 → 开发管理 → 服务器域名 → `uploadFile` 合法域名加上云存储域名
- [ ] 真机验证：选 9 张图 → 起标题 → 发布 → 回样片页左上角出现占位格，瀑布流出现新卡片
- [ ] 真机验证：点卡片进详情页 → 点图片能全屏预览并左右滑动
- [ ] 正式版验证：非管理员账号看不到发布入口

详细验收项见 [docs/checklist.md](file:///d:/Fey/Desktop/code/陪拍作品展示小程序/WeChatProjects/Trifluis/docs/checklist.md) §二。

---

## 七、 已知取舍

| 取舍 | 说明 |
| --- | --- |
| 文字区固定高度 | 标题恒占 2 行，短标题下方会留白。换成「测量真实高度」可以让瀑布流更紧凑，但要多一次渲染回流，暂不做 |
| 不做缩略图 | 直接用原图 + `lazy-load`。作品多起来后流量会涨，届时再在上传时生成缩略图存 `thumbFileIds` |
| 上传串行 | 一次最多 20 张，逐张上传，避免并发把云存储打满 |
| 排序用时间戳 | `order` 写 `Date.now()`，新的在前。手动调顺序在 PC 端改 `works.json` 后 `sync:push` |
