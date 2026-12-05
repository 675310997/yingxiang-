import { env } from 'cloudflare:workers';
import { createAnalyzeHandler } from '../../../lib/analysis-request.mjs';

export const dynamic = 'force-dynamic';

export function POST(request: Request) {
  const { DB } = env as unknown as { DB: D1Database };
  return createAnalyzeHandler({
    db: DB,
    allowedOrigins: [
      'https://face-aura-chenyu.gladfairy2.chatgpt.site',
      'https://chenqiuyugerenwangzhan.asia',
    ],
  })(request);
}
