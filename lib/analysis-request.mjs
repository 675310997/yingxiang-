import { AnalysisError, generateReport, inputSchema } from './analyze.mjs';

const MAX_BODY = 3_100_000;
const keyPattern = /^Bearer (sk-[A-Za-z0-9_-]{9,197})$/i;
const json = (body, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store' },
});
const reserveQuery = 'INSERT INTO analysis_usage (key,count) VALUES (?,1) ON CONFLICT(key) DO UPDATE SET count=count+1 WHERE count < ? RETURNING count';

export function createAnalyzeHandler({ db, allowedOrigins = [], fetcher = fetch, now = () => new Date() }) {
  return async function analyze(request) {
    const origin = request.headers.get('origin');
    if (origin !== new URL(request.url).origin && !allowedOrigins.includes(origin)) {
      return json({ error: '请从网站页面发起分析。' }, 403);
    }
    // Only the current request can supply a key. Never use a server-side fallback.
    const key = keyPattern.exec(request.headers.get('authorization') ?? '')?.[1];
    if (!key) return json({ error: '请先在页面顶部输入有效格式的 DeepSeek API Key（以 sk- 开头）。' }, 401);

    try {
      if (Number(request.headers.get('content-length') || 0) > MAX_BODY) {
        return json({ error: '图片过大，请缩小图片。' }, 413);
      }
      const reader = request.body?.getReader();
      if (!reader) return json({ error: '请选择照片。' }, 400);
      let bytes = 0;
      const chunks = [];
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        bytes += value.length;
        if (bytes > MAX_BODY) {
          await reader.cancel();
          return json({ error: '图片过大，请缩小图片。' }, 413);
        }
        chunks.push(value);
      }
      const joined = new Uint8Array(bytes);
      let offset = 0;
      for (const chunk of chunks) {
        joined.set(chunk, offset);
        offset += chunk.length;
      }
      let raw;
      try {
        raw = JSON.parse(new TextDecoder().decode(joined));
      } catch {
        return json({ error: '请求格式无效。' }, 400);
      }
      const parsed = inputSchema.safeParse(raw);
      if (!parsed.success) return json({ error: '请选择有效照片，并同意发送给 DeepSeek 分析。' }, 400);

      const day = now().toISOString().slice(0, 10);
      const network = request.headers.get('cf-connecting-ip') || request.headers.get('oai-authenticated-user-id') || 'anonymous';
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(['face-aura/network/v2', day, network])));
      const visitor = day + ':' + Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
      const reserve = (bucket, max) => db.prepare(reserveQuery).bind(bucket, max).first();
      if (!await reserve(visitor, 5)) return json({ error: '当前网络今天已使用 5 次分析，请明天再试。' }, 429);
      if (!await reserve(day + ':global', 50)) return json({ error: '网站今日 50 次分析额度已用完，请明天再试。' }, 429);

      const report = await generateReport(parsed.data.image, key, fetcher);
      return json(report, report.valid ? 200 : 422);
    } catch (error) {
      if (error instanceof AnalysisError) return json({ error: error.message }, error.status);
      if (error?.name === 'AbortError' || error?.name === 'TimeoutError') {
        return json({ error: '分析超时，请稍后重试。' }, 504);
      }
      // Never log or echo untrusted exception text or upstream response bodies.
      return json({ error: '分析暂时失败，请稍后重试。' }, 502);
    }
  };
}
