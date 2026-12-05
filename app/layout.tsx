import type { Metadata } from 'next';
export const metadata: Metadata = { title:'映相 · AI 美学分析', description:'上传照片，获取个性化五官观察与风格建议。' };
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="zh-CN"><body>{children}</body></html>}
