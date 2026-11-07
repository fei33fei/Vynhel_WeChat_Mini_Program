# 本地作品集（PC 端镜像）

这个目录是**云开发 `sample_works` 集合在本机的完整镜像**：一份 `works.json` 清单 + `images/` 里的原图。

- 云端是唯一数据源（管理员在小程序里发布 → 写入云开发）
- 本机留一份镜像，作用是：备份、批量整理（改标题/删图/换顺序）、以及换设备时能一键还原
- 两者靠 `scripts/sync-portfolio.mjs` 双向同步：

```bash
npm run sync:status          # 对比云端与本地的差异
npm run sync:pull            # 云端 → 本地（下载图片，刷新 works.json）
npm run sync:push            # 本地 → 云端（上传图片，更新云端记录）
npm run sync:migrate-legacy  # 旧 samples 集合（分类样片）→ 作品组
```

首次使用需要在项目根目录准备密钥：

```bash
copy .env.example .env        # Windows
# 然后填入 TENCENTCLOUD_SECRETID / TENCENTCLOUD_SECRETKEY
```

> `.env` 属于机密文件，不要提交到 git，也不要发给任何人。

### works.json 结构

```json
{
  "version": 1,
  "collection": "sample_works",
  "env": "cloud1-d8gmzkxz71524019e",
  "syncedAt": "2026-11-04T08:00:00.000Z",
  "works": [
    {
      "id": "云端记录 _id",
      "title": "午后花园 · 复古胶片",
      "ratio": 0.75,
      "order": 1760000000000,
      "visible": true,
      "createdAt": "2026-10-15T00:00:00.000Z",
      "images": [{ "file": "images/<记录id>-0.jpg", "fileID": "cloud://..." }]
    }
  ]
}
```

`ratio` 是封面宽高比（宽/高）：`1` = 1:1，`0.75` = 3:4。小程序瀑布流按它算卡片高度，**改成和图片实际比例一致，瀑布流才会整齐**。
