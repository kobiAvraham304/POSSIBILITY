import {json,enabled,env} from '../lib/db.ts';export default async()=>json({database_configured:!!(env('SUPABASE_URL')&&env('SUPABASE_SERVICE_ROLE_KEY')),research_configured:enabled()});
