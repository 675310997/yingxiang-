import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core';
export const analysisUsage=sqliteTable('analysis_usage',{key:text('key').primaryKey(),count:integer('count').notNull().default(0)});
