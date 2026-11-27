import {json,enabled,env,db} from '../lib/db.ts';
export default async(req:Request)=>{
 if(req.method!=='GET')return json({error:'method'},405);
 const configured=!!(env('SUPABASE_URL')&&env('SUPABASE_SERVICE_ROLE_KEY'));
 let databaseReady=false;
 if(configured){try{const result=await db().from('research_budget').select('id',{head:true}).limit(1).abortSignal(AbortSignal.timeout(3000));databaseReady=!result.error}catch{databaseReady=false}}
 return json({database_configured:configured,database_ready:databaseReady,research_configured:enabled()&&databaseReady});
};
