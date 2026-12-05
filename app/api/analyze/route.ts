import {env} from 'cloudflare:workers';
import {generateReport,inputSchema} from '../../../lib/analyze.mjs';
export const dynamic='force-dynamic';
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:Request){
 const origin=request.headers.get('origin');const siteOrigin='https://face-aura-chenyu.gladfairy2.chatgpt.site';
 if(origin!==siteOrigin && origin!==new URL(request.url).origin)return json({error:'请从网站页面发起分析。'},403);
 const runtime=env as unknown as {DEEPSEEK_API_KEY?:string;DB:D1Database};
 if(!runtime.DEEPSEEK_API_KEY)return json({error:'分析服务尚未配置，请联系站长。'},503);
 try{
 if(Number(request.headers.get('content-length')||0)>3100000)return json({error:'图片过大，请缩小图片。'},413);
 const reader=request.body?.getReader();if(!reader)return json({error:'请选择照片。'},400);let bytes=0;const chunks:Uint8Array[]=[];
 while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.length;if(bytes>3100000){await reader.cancel();return json({error:'图片过大，请缩小图片。'},413)}chunks.push(value)}
 const joined=new Uint8Array(bytes);let pos=0;for(const c of chunks){joined.set(c,pos);pos+=c.length}
 let raw;try{raw=JSON.parse(new TextDecoder().decode(joined))}catch{return json({error:'请求格式无效。'},400)}
 const parsed=inputSchema.safeParse(raw);if(!parsed.success)return json({error:'请选择有效照片，并同意发送给 DeepSeek 分析。'},400);
 const day=new Date().toISOString().slice(0,10);const ip=request.headers.get('cf-connecting-ip')||request.headers.get('oai-authenticated-user-id')||'anonymous';
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(day+ip+runtime.DEEPSEEK_API_KEY));const userKey=day+':'+Array.from(new Uint8Array(hash)).map(x=>x.toString(16).padStart(2,'0')).join('');
 const reserve=async(key:string,max:number)=>runtime.DB.prepare('INSERT INTO analysis_usage (key,count) VALUES (?,1) ON CONFLICT(key) DO UPDATE SET count=count+1 WHERE count < ? RETURNING count').bind(key,max).first();
 if(!await reserve(userKey,5))return json({error:'当前网络今天已使用 5 次分析，请明天再试。'},429);
 if(!await reserve(day+':global',50))return json({error:'网站今日 50 次分析额度已用完，请明天再试。'},429);
 const report=await generateReport(parsed.data.image,runtime.DEEPSEEK_API_KEY);return json(report,report.valid?200:422);
 }catch(error){const msg=error instanceof Error?error.message:'';if(/abort|timeout/i.test(msg))return json({error:'分析超时，请稍后重试。'},504);const safe=/^(分析|模型|图片分析)/.test(msg)?msg:'分析暂时失败，请稍后重试。';return json({error:safe},502)}
}
