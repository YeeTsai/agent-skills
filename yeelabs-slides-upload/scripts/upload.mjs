import { readFile, stat } from 'node:fs/promises';
import { basename, resolve } from 'node:path';

const HELP = `将独立 HTML 上传到 YeeLabs Slides。

用法（脚本路径相对于 Skill 目录）：
  node scripts/upload.mjs docs/方案.html --title "产品方案" --version V1
  node scripts/upload.mjs docs/方案.html --share 7d --label "产品讨论"
  node scripts/upload.mjs docs/方案.html --public product-plan

选项：
  --title <标题>         默认读取 HTML title 或文件名
  --version <版本>       默认从 title 或文件名识别 V数字，无法识别时用 V1
  --description <说明>   文档说明，可选
  --share <时长>         上传后创建本站限时短链接，例如 1h、24h、7d、30d（最多 90d）
  --public <短名>        上传后永久公开，地址 /p/短名；与 --share 互斥，可下架
  --label <备注>         分享备注，仅管理员可见
  --help                显示说明

使用 SLIDES_ADMIN_SECRET_FILE 指向本机私有密钥文件，或使用已配置的
SLIDES_ADMIN_SECRET 环境变量。密钥不接受命令行参数，不写入输出。
不指定 --share 或 --public 时只上传。短名为 3–48 位小写英文、数字、单个连字符。
不自动重试上传，避免生成重复版本。
`;

function parseArgs(args) {
  const options = {};
  const names = new Set(['title', 'version', 'description', 'share', 'public', 'label']);
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--help' || arg === '-h') { options.help = true; continue; }
    if (arg.startsWith('--')) {
      const name = arg.slice(2);
      if (!names.has(name)) throw new Error(`未知选项：${arg}。使用 --help 查看说明。`);
      const value = args[++index];
      if (!value || value.startsWith('--')) throw new Error(`${arg} 缺少值。`);
      if (options[name] !== undefined) throw new Error(`${arg} 不能重复指定。`);
      options[name] = value;
    } else {
      if (options.file) throw new Error('每次只上传一个 HTML 文件。');
      options.file = arg;
    }
  }
  if (!options.help && !options.file) throw new Error('请指定 HTML 文件；使用 --help 查看说明。');
  if (options.share !== undefined && options.public !== undefined) throw new Error('--public 与 --share 不能同时使用。');
  if (options.label && !options.share && !options.public) throw new Error('--label 需要同时指定 --share 或 --public。');
  return options;
}

function duration(value) {
  if (value === undefined) return null;
  const match = /^(\d+)(m|h|d)$/.exec(value);
  const milliseconds = match && Number(match[1]) * { m: 60000, h: 3600000, d: 86400000 }[match[2]];
  if (!milliseconds || milliseconds < 120000 || milliseconds > 90 * 86400000) {
    throw new Error('--share 须为 2 分钟至 90 天的时长，例如 1h、7d。');
  }
  return milliseconds;
}
function text(value, name, max, required = true) {
  const result = (value || '').trim();
  if ((required && !result) || result.length > max) throw new Error(`${name}须${required ? '为 1' : '为 0'} 至 ${max} 字符。`);
  return result;
}
function plainTitle(value) {
  return value.replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot|apos|#39);/g,
    (_, entity) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'" })[entity]).trim();
}
async function post(origin, pathname, secret, body, fetchImpl) {
  let response;
  try {
    response = await fetchImpl(new URL(pathname, origin), {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(60000),
      headers: { Authorization: `Bearer ${secret}`, ...(typeof body === 'string' ? { 'Content-Type': 'application/json' } : {}) }, body
    });
  } catch { throw new Error('网络请求未完成；请先到管理台核对是否已上传成功，再决定是否重试。'); }
  let data;
  try { data = await response.json(); } catch { throw new Error(`服务返回非预期响应（HTTP ${response.status}）。`); }
  if (!response.ok) throw new Error(`HTTP ${response.status}：${data.error || '请求失败。'}`);
  return { data, response };
}

async function publishHtml(options, { origin, secret, fetchImpl = fetch } = {}) {
  const target = new URL(origin);
  if (target.protocol !== 'https:' || target.username || target.password || target.pathname !== '/' || target.search || target.hash) {
    throw new Error('站点地址须为不含路径和凭据的 HTTPS 域名。');
  }
  if (typeof secret !== 'string' || secret.trim().length < 32) throw new Error('缺少有效管理员密钥。');
  if (options.share !== undefined && options.public !== undefined) throw new Error('--public 与 --share 不能同时使用。');
  const isPublic = options.public !== undefined;
  if (isPublic && (typeof options.public !== 'string' || options.public.length < 3 || options.public.length > 48 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(options.public))) {
    throw new Error('--public 短名须为 3–48 位小写英文、数字、单个连字符，例如 product-plan。');
  }
  const ttl = duration(options.share);
  const label = text(options.label, '分享备注', 100, false);
  const filePath = resolve(options.file);
  if (!/\.html?$/i.test(filePath)) throw new Error('只能上传 .html 或 .htm 文件。');
  const info = await stat(filePath);
  if (!info.isFile() || info.size < 1 || info.size > 10 * 1024 * 1024) throw new Error('文件须为 1 字节至 10 MB 的完整 HTML。');
  const content = await readFile(filePath);
  const html = content.toString('utf8');
  if (!/<html[\s>]/i.test(html) || !/<body[\s>]/i.test(html)) throw new Error('文件须包含 html 与 body 元素。');
  const htmlTitle = plainTitle(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '');
  const filename = basename(filePath).replace(/\.html?$/i, '');
  const version = text(options.version || htmlTitle.match(/\bV\d+\b/i)?.[0]?.toUpperCase() || filename.match(/(?:^|[_\s-])(V\d+)(?:$|[_\s-])/i)?.[1]?.toUpperCase() || 'V1', '版本', 32);
  const title = text(options.title || (htmlTitle || filename).replace(/(?:\s+|[_-])V\d+$/i, ''), '标题', 120);
  const description = text(options.description, '说明', 500, false);
  const form = new FormData();
  form.set('file', new File([content], basename(filePath), { type: 'text/html' }));
  form.set('title', title); form.set('version', version); form.set('description', description);
  const uploaded = await post(target, '/api/admin/documents', secret.trim(), form, fetchImpl);
  const documentId = uploaded.data.id;
  if (typeof documentId !== 'string' || !/^[a-f0-9-]{36}$/.test(documentId)) throw new Error('上传响应缺少文档 ID；请到管理台核对结果，不要直接重传。');
  const result = { documentId, title, version, site: target.origin };
  if (ttl !== null || isPublic) {
    try {
      const serverDate = Date.parse(uploaded.response.headers.get('Date'));
      const now = Number.isFinite(serverDate) ? serverDate : Date.now();
      const sharing = isPublic ? { mode: 'public', slug: options.public } : { expiresAt: now + ttl };
      const shared = await post(target, '/api/admin/shares', secret.trim(), JSON.stringify({ documentId, label, ...sharing }), fetchImpl);
      const url = new URL(shared.data.url);
      const valid = isPublic ? url.pathname === `/p/${options.public}` && shared.data.mode === 'public' && shared.data.expiresAt === null
        : /^\/s\/(?:[A-Za-z0-9_-]{16}|[A-Za-z0-9_-]{22}|[a-f0-9]{64})$/.test(url.pathname) && Number.isSafeInteger(shared.data.expiresAt);
      if (url.origin !== target.origin || url.search || url.hash || url.username || url.password || !valid) throw new Error('分享响应格式不正确。');
      result.share = { id: shared.data.id, url: url.href, expiresAt: shared.data.expiresAt, mode: isPublic ? 'public' : 'timed' };
    } catch (error) {
      throw new Error(`文档已上传成功（ID：${documentId}），但分享步骤未完成：${error.message} 请在管理台为这份文档创建链接，无需重新上传。`);
    }
  }
  return result;
}

async function main() {
  try {
    const options = parseArgs(process.argv.slice(2));
    if (options.help) { console.log(HELP); return; }
    const secretFile = process.env.SLIDES_ADMIN_SECRET_FILE;
    if (!process.env.SLIDES_ADMIN_SECRET && !secretFile) {
      throw new Error('请设置 SLIDES_ADMIN_SECRET_FILE，指向本机的 YeeLabs Slides 管理员密钥文件。');
    }
    const secret = process.env.SLIDES_ADMIN_SECRET || await readFile(secretFile, 'utf8');
    const result = await publishHtml(options, { origin: 'https://slides.yeelabs.ai', secret });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    const message = error.code === 'ENOENT' ? '找不到 HTML 或管理员密钥文件。请核对文件路径和本机密钥配置。' : error.message;
    console.error(`上传失败：${message}`);
    process.exitCode = 1;
  }
}
await main();
