---
name: yeelabs-slides-upload
description: Upload an HTML document to the user's personal slides.yeelabs.ai library and optionally create a timed share or permanent public short link. Use when the user asks to upload, publish, or share a generated HTML document with this site; ordinary document drafting does not trigger an upload.
---

# YeeLabs Slides 上传

将独立 HTML 上传到个人站点 `https://slides.yeelabs.ai`。Claude Code 和 Codex 使用同一个 Node.js 上传脚本。

从当前 Skill 的安装目录定位 [scripts/upload.mjs](scripts/upload.mjs)，使用 Node.js 20 或更高版本运行。HTML 可以位于任意项目。若 `node` 不在 PATH，使用运行环境提供的 Node 可执行文件。若当前项目明确指定了上传入口，沿用项目约定。

用户指定要上传 / 分享的 HTML 后，使用现有文件的绝对路径调用脚本；如果正在生成方案，先完成独立 HTML。沿用该文档的版本，不因上传另升版本。标题、版本可传入 `--title`、`--version`；说明使用 `--description`。

```sh
# 在本 Skill 目录下运行，HTML 使用绝对路径
node scripts/upload.mjs "/完整路径/方案.html" --title "方案标题" --version V1 --share 7d
```

- 只要求上传时省略 `--share`。要求分享但未给时限时使用 `--share 7d`；指定时限时沿用用户要求，可用 `1h`、`24h`、`7d`、`30d`，范围 2 分钟至 90 天。分享用途可写入 `--label`，仅管理员可见。
- 临时分享自动返回本站 `/s/<16位随机短码>` 链接，区分大小写；无需调用第三方短网址服务。旧 22 位短码和 64 位长链接仍按原有有效期与撤销状态使用，上传参数不变。
- 明确要求永久公开时使用 `--public <短名>`，例如 `--public haoyousheng-mrd`，不与 `--share` 同用。沿用用户指定的短名；未指定时按文档主题选简短、有含义的英文 / 拼音，3–48 位小写字母、数字、单个连字符。生成 `https://slides.yeelabs.ai/p/<短名>`，无到期时间，可从管理台下架。短名始终保留且不能复用，链接对应本次上传的版本。普通分享仍默认限时，不自动公开。
- 文件须为单个完整 `.html` / `.htm`，不超过 10 MB。样式、脚本、图片内联；跨文档相对链接和外部脚本不受支持。生成手机 slides 时，不使用新增历史记录的翻页方式，使用 `location.replace('#页码')` 或不改 URL。
- 随附脚本读取环境变量 `SLIDES_ADMIN_SECRET_FILE` 指向的本机密钥文件，也支持已设置的 `SLIDES_ADMIN_SECRET`。不要读取或打印密钥内容，不把密钥放进命令行、HTML 或 Skill，不要求用户将密钥贴到聊天。
- 成功后根据 JSON 返回标题、版本、分享链接与本地时区截止时间；`mode: public` 且 `expiresAt: null` 表示永久公开，注明无到期时间。只上传时返回文档 ID 和管理台地址。
- 网络失败不自动重复上传。若提示文档已上传、分享失败，保留返回的文档 ID，使用管理台补建链接；不要重新上传来重试分享。
- 网站每小时清理全部链接过期或撤销的 HTML 文件，仍有有效链接 / 永久公开或从未分享的文档保留。若文件已经被自动清理，须重新上传本地原文件才能再次分享；访问记录仍保留 90 天，公开短名始终保留。

此入口是当前个人模式，使用管理员接口。其他用户接入时应通过独立账号与令牌授权，不分发此本机管理员密钥；用户申请、管理员审批、配额和多用户 MCP 属于后续服务端能力。
