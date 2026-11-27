import {db,json} from '../lib/db.ts';
import {pushKeys,sendPush} from '../lib/push.ts';
import {allowedPushEndpoint,validPushKey} from '../../core/push-policy.ts';
export default async function(req:Request){
 try{const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];if(!token)return json({error:'unauthenticated'},401);const client=db();const {data:{user},error}=await client.auth.getUser(token);if(error||!user)return json({error:'unauthenticated'},401);
 if(req.method==='GET'){const k=await pushKeys(client,true);return json({publicKey:k?.public_key})}
 if(req.method!=='POST')return json({error:'method'},405);
 const raw=await req.text();if(raw.length>5000)return json({error:'invalid_input'},400);const body=JSON.parse(raw);if(!allowedPushEndpoint(body.endpoint))return json({error:'invalid_endpoint'},400);
 if(body.action==='status'){const r=await client.from('push_subscriptions').select('id').eq('user_id',user.id).eq('endpoint',body.endpoint).maybeSingle();return r.error?json({error:'subscription_read'},503):json({registered:!!r.data})}
 if(body.action==='unsubscribe'){const r=await client.from('push_subscriptions').delete().eq('user_id',user.id).eq('endpoint',body.endpoint);return r.error?json({error:'unsubscribe_failed'},503):json({ok:true})}
 if(body.action==='test'){
 const cutoff=new Date(Date.now()-60000).toISOString();const r=await client.from('push_subscriptions').update({last_test_at:new Date().toISOString()}).eq('user_id',user.id).eq('endpoint',body.endpoint).or('last_test_at.is.null,last_test_at.lt.'+cutoff).select('id,endpoint,p256dh,auth_key').maybeSingle();if(r.error||!r.data)return json({error:'test_rate_limit_or_missing'},429);
 try{await sendPush(client,r.data,true);return json({ok:true})}catch(e){const code=(e as {statusCode?:number}).statusCode;if(code===404||code===410)await client.from('push_subscriptions').delete().eq('id',r.data.id);return json({error:'delivery_failed'},503)}
 }
 if(body.action!=='subscribe'||!validPushKey(body.p256dh,80,100)||!validPushKey(body.auth,16,40))return json({error:'invalid_input'},400);
 const old=await client.from('push_subscriptions').select('id,user_id').eq('endpoint',body.endpoint).maybeSingle();if(old.error)return json({error:'subscription_read'},503);
 if(old.data){if(old.data.user_id!==user.id)return json({error:'device_already_registered'},409);const r=await client.from('push_subscriptions').update({p256dh:body.p256dh,auth_key:body.auth}).eq('id',old.data.id).eq('user_id',user.id);return r.error?json({error:'subscription_write'},503):json({ok:true})}
 const count=await client.from('push_subscriptions').select('id',{head:true,count:'exact'}).eq('user_id',user.id);if(count.error||Number(count.count)>=5)return json({error:'device_limit'},429);
 const saved=await client.from('push_subscriptions').insert({user_id:user.id,endpoint:body.endpoint,p256dh:body.p256dh,auth_key:body.auth});return saved.error?json({error:'subscription_write'},503):json({ok:true});
 }catch(e){const code=e instanceof Error&&/^push_config_(read|write)$/.test(e.message)?e.message:'push_unavailable';console.error(code);return json({error:code},503)}
}
