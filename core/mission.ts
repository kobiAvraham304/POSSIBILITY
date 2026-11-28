import {sourceDomain} from './intelligence.ts';
import {retailer,type Inspection} from './trust.ts';
import {voucherMatches,type SavedAsset} from './verified.ts';
import {domainPlan} from './decision.ts';
import {safeUrl} from './value.ts';
export type MissionGoal={id:string;query:string;requirements:string;budget:number|null;target_price?:number|null;state:string;watch:boolean;consent:boolean;expires_at:string};
export type MissionJob={id:string;intent_id:string;status:string;created_at:string};
export type MissionEvidence={id:string;intent_id:string;job_id:string;title:string;url:string;snippet:string;inspection?:Inspection|null};
export type Route={source:MissionEvidence;asset:SavedAsset;total:number;baseline:number;delta:number;net:number;closesGap:boolean};
export type Mission={goal:MissionGoal;kind:'ready'|'unlock'|'wait'|'review'|'research'|'permission'|'running'|'travel';title:string;detail:string;priority:number;source?:MissionEvidence;route?:Route;amount?:number;sourceCount:number};
const fresh=(s:MissionEvidence,g:MissionGoal,now:number)=>{const i=s.inspection;return !!i&&(i.status==='matched'||i.conditions_passed===true)&&i.requirements===(g.requirements||'').trim().replace(/\s+/g,' ')&&i.budget===g.budget&&i.total!==null&&i.price!==null&&i.shipping!==null&&Number.isSafeInteger(i.total)&&Number.isSafeInteger(i.price)&&Number.isSafeInteger(i.shipping)&&i.price>0&&i.shipping>=0&&i.total===i.price+i.shipping&&Date.parse(i.checked_at)<=now&&now-Date.parse(i.checked_at)<86400000&&retailer(s.url)};
export function missionFor(g:MissionGoal,jobs:MissionJob[],evidence:MissionEvidence[],assets:SavedAsset[],now=Date.now()):Mission{
 const job=jobs.filter(j=>j.intent_id===g.id).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at))[0];
 const rows=job?.status==='done'?evidence.filter(e=>e.job_id===job.id&&e.intent_id===g.id):[];
 const base={goal:g,sourceCount:rows.length};
 const make=(m:Omit<Mission,'goal'|'sourceCount'>)=>({...base,...m});
 if(g.state!=='active'||Date.parse(g.expires_at)<=now)return make({kind:'review',title:'היעד אינו פעיל',detail:'אפשר להפעיל מחדש את המעקב או לעדכן את מועד הסיום.',priority:0});
 if(job?.status==='queued'||job?.status==='running')return make({kind:'running',title:'המחקר בטיפול',detail:'נבדוק מקורות ונחזור עם פעולה שמתאימה ליעד שלך.',priority:35});
 if(!g.consent)return make({kind:'permission',title:'נדרש אישור להתחיל',detail:'הרצון נשמר. אשר מחקר חיצוני כדי שנוכל לחפש עבורך.',priority:25});
 if(!job||job.status!=='done')return make({kind:'research',title:'צריך בדיקה חדשה',detail:job?'הבדיקה האחרונה לא הושלמה. אפשר לנסות שוב.':'הגדרנו יעד; טרם התקבל מחקר.',priority:45});
 if(domainPlan(g.query)==='travel')return make({kind:'travel',title:'להשלים מחיר וזמינות לתאריכים',detail:rows.length?'נמצאו מקורות לחופשה, אך אין חיבור למחירי הזמנות חיים. נדרש מחיר כולל להרכב ולתאריכים.':'לא נמצאו מקורות מתאימים לחופשה. אין כרגע חיבור למחירי הזמנות חיים.',priority:50});
 if(domainPlan(g.query)==='general')return make({kind:'review',title:'בדיקת אפשרות ממקורות',detail:rows.length?'נמצאו מקורות לבדיקה. המערכת עדיין אינה מאמתת זכאות או תוצאות בתחומים כלליים.':'לא נמצאו מקורות מתאימים.',priority:55});
 const checked=rows.filter(r=>fresh(r,g,now)).sort((a,b)=>a.inspection!.total!-b.inspection!.total!);
 const baseline=checked[0];const cap=g.budget;const target=g.target_price??cap;const threshold=target===null?cap:cap===null?target:Math.min(target,cap);
 const normal=checked.find(r=>(cap===null||r.inspection!.total!<=cap)&&(threshold===null||r.inspection!.total!<=threshold));
 let route:Route|undefined;
 if(baseline)for(const s of checked)for(const a of assets){
  if(Date.parse(a.expires_at)<=now||!safeUrl(a.terms_url)||!voucherMatches(a,sourceDomain(s.url),s.url)||!Number.isSafeInteger(a.face)||!Number.isSafeInteger(a.cost)||a.face<=a.cost||a.cost<0||a.face>s.inspection!.price!)continue;
  const total=s.inspection!.total!,net=total-a.face+a.cost,delta=baseline.inspection!.total!-net;
  if(delta<=0||(cap!==null&&net>cap)||(threshold!==null&&net>threshold))continue;
  if(!route||delta>route.delta)route={source:s,asset:a,total,baseline:baseline.inspection!.total!,delta,net,closesGap:threshold!==null&&baseline.inspection!.total!>threshold};
 }
 if(route)return make({kind:'unlock',title:route.closesGap?'נמצאה דרך אפשרית לסגור את הפער':'נמצא שילוב שיכול לשפר את העסקה',detail:'מחיר ותנאי המוצר נמצאו במקור. נותר לאמת את השובר לעסקה המדויקת.',priority:95,source:route.source,route,amount:route.delta});
 if(normal)return make({kind:'ready',title:'נמצאה הצעה במסגרת היעד',detail:'מקור עדכני עבר את בדיקות המחיר, המלאי והתנאים. יש לבדוק בקופה לפני רכישה.',priority:90,source:normal,amount:normal.inspection!.total!});
 if(baseline&&threshold!==null&&baseline.inspection!.total!>threshold)return make({kind:'wait',title:'עדיין לא כדאי לקנות לפי היעד שלך',detail:'נמצא מחיר שעבר בדיקת תנאים, אבל הוא גבוה מהיעד. אפשר להמשיך במעקב.',priority:65,source:baseline,amount:baseline.inspection!.total!-threshold});
 return make({kind:'review',title:'עדיין אין עסקה שאפשר להמליץ עליה',detail:rows.length?'נמצאו מקורות, אך חסר אימות מהותי. נציג רק את הצעד הבא, לא מחיר משוער.':'לא נמצאו מקורות מתאימים בבדיקה האחרונה.',priority:55});
}
export function missions(goals:MissionGoal[],jobs:MissionJob[],evidence:MissionEvidence[],assets:SavedAsset[],now=Date.now()){
 return goals.filter(g=>g.state==='active'&&Date.parse(g.expires_at)>now).map(g=>missionFor(g,jobs,evidence,assets,now)).sort((a,b)=>b.priority-a.priority);
}
