import {createClient} from '@supabase/supabase-js';
export const env=(key:string)=>process.env[key]||'';
export function db(){return createClient(env('SUPABASE_URL'),env('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false,autoRefreshToken:false}})}
export function json(body:unknown,status=200){return Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
export function enabled(){return env('RESEARCH_ENABLED')==='true'&&!!env('BRAVE_SEARCH_API_KEY')&&!!env('SUPABASE_URL')&&!!env('SUPABASE_SERVICE_ROLE_KEY')}
