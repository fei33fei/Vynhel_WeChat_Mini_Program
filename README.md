# 三点水 · 个人陪拍作品展示小程序

> 三点水 Trifluis · 个人陪拍作品集展示微信小程序
> 基于 [TDesign 小程序模板](https://github.com/TDesignOteam/tdesign-miniprogram-starter) 改造

个人陪拍师的作品展示小程序：访客浏览瀑布流样片、点开查看整组作品；管理员在小程序内发布与删除作品，云端为唯一数据源，PC 端保留一份本地镜像用于备份与批量整理。

## 功能

| 模块 | 说明 |
|---|---|
| 首页 | 摄影师头像 / 昵称 / Slogan + 作品流 + 底部「联系约拍」CTA |
| 样片页 | 小红书式双列瀑布流，左上角留管理员发布占位格（1:1 正方形） |
| 作品详情 | 整组图片纵向展示，点击全屏预览，管理员可删除 |
| 发布作品 | 多选图 + 标题，串行上传云存储并写入 `sample_works` 集合 |
| 日程 | 约拍日历组件（`calendar-month`） |
| 管理员鉴权 | 开发期 `allowGuestUpload=true`；正式版改为 openid 白名单 |

## 目录结构

```
.
├── WeChatProjects/            # 微信开发者工具打开的项目根
│   ├── project.config.json    # miniprogramRoot 指向 ./Trifluis
│   ├── cloudfunctions/        # 云函数（getOpenId：取当前用户 openid）
│   └── Trifluis/              # 小程序源码（app.json / pages / components / api / utils）
├── scripts/                   # PC 端工具脚本
│   ├── check-miniapp.mjs      # 结构自检：页面齐全 / 组件引用可解析 / 标签闭合
│   ├── check-less.mjs         # less 预编译校验
│   └── sync-portfolio.mjs     # 作品集双向同步 pull / push / status / migrate-legacy
├── portfolio/                 # 云端作品集的本机镜像（works.json + images/）
├── docs/                      # PRD / 规格 / 任务清单 / UI 原型 / 运维说明
└── STATUS.md                  # 项目状态唯一真相源
```

小程序源码目录下的 `docs/` 存放产品与设计文档：

| 文档 | 内容 |
|---|---|
| `prd.md` | 产品需求（功能 / 界面 / 交互） |
| `spec.md` | 技术规格（数据模型、接口、权限） |
| `tasks.md` | 任务拆解与进度 |
| `checklist.md` | 上线前检查清单 |
| `ui_design.html` | UI 原型 |
| `sample-waterfall.md` | 瀑布流样片页设计与运维说明 |
| `cms-setup-guide.md` | 云开发 / 内容管理配置指南 |

## 本地运行

1. 微信开发者工具 → 导入项目 → 选择 `WeChatProjects/` 目录（`miniprogramRoot` 已指向 `./Trifluis`）
2. 工具 → 构建 npm（`tdesign-miniprogram` 需先构建到 `miniprogram_npm/`）
3. 编译预览

云开发环境 ID 填在 `WeChatProjects/Trifluis/config/index.js` 的 `cloudEnvId`；未配置时 `api/*.js` 自动回退 mock 数据。

### PC 端工具

```bash
npm install
npm run check               # 结构自检 + less 编译校验
npm run sync:status         # 对比云端与本地作品集差异
npm run sync:pull           # 云端 → 本地（下载原图，刷新 works.json）
npm run sync:push           # 本地 → 云端（上传原图，更新记录）
npm run sync:migrate-legacy # 旧 samples 集合 → 作品组
```

同步脚本的密钥只从项目根目录的 `.env` 读取（`TENCENTCLOUD_SECRETID` / `TENCENTCLOUD_SECRETKEY`），模板见 `.env.example`。

> `.env`、`.env.*` 属机密文件，已在 `.gitignore` 中排除，请勿提交。

## 待完成

- 云开发建 `sample_works` 集合、部署 `getOpenId` 云函数
- 真机验证发布 → 瀑布流 → 详情 → `sync:pull` 回本地链路
- 上线前把 `config.allowGuestUpload` 改为 `false` 并填写 `config.adminOpenids`

## 开源协议

小程序代码基于 [TDesign 小程序模板](https://github.com/TDesignOteam/tdesign-miniprogram-starter)，遵循 [MIT 协议](LICENSE)。
