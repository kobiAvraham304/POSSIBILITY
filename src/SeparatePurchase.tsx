import {useState} from 'react';
import type {SupabaseClient} from '@supabase/supabase-js';
import {separatePurchase} from '../core/separate.ts';
import {quoteDecision, type DealRequest, type DealQuote} from '../core/create.ts';
import type {PlanGoal} from '../core/portfolio.ts';
import type {SavedAsset, SavedCheck, SavedOffer} from '../core/verified.ts';

const money = (value:number) => (value / 100).toLocaleString('he-IL', {style:'currency', currency:'ILS'});
type Snapshot = {offers:SavedOffer[], checks:SavedCheck[], assets:SavedAsset[]};
export function SeparatePurchase({db, owner, request, bids, goals}:{db:SupabaseClient, owner:string, request:DealRequest, bids:DealQuote[], goals:PlanGoal[]}) {
  const [snapshot, setSnapshot] = useState<Snapshot|null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [bidId, select] = useState('');
  async function compare() {
    setBusy(true);
    setSnapshot(null);
    setError(false);
    select('');
    try {
      const [offers, checks, assets] = await Promise.all([
        db.from('confirmed_offers').select('*').eq('user_id',owner).in('intent_id',request.goal_ids).order('checked_at',{ascending:false}).limit(200),
        db.from('offer_voucher_checks').select('*').eq('user_id',owner).order('checked_at',{ascending:false}).limit(400),
        db.from('personal_assets').select('*').eq('user_id',owner).is('used_at',null)
      ]);
      if (offers.error || checks.error || assets.error) throw Error();
      setSnapshot({offers:offers.data, checks:checks.data, assets:assets.data});
    } catch {setError(true)} finally {setBusy(false)}
  }
  const plan = snapshot && separatePurchase(request.goal_ids, goals, snapshot.offers, snapshot.checks, snapshot.assets);
  const live = bids.filter(b => quoteDecision(request,b));
  const bid = live.find(b => b.id === bidId);
  const difference = plan && bid ? plan.total - bid.total : 0;
  return <section className="lab-share">
    <h3>חבילה מהספק או קנייה בנפרד?</h3>
    <p>בדוק כמה יעלו אותם פריטים עם השוברים שכבר יש לך.</p>
    <button className="link" disabled={busy} onClick={()=>void compare()}>{busy?'בודק מחירים ושוברים…':snapshot?'בדוק מחדש':'חשב את החלופה שלי'}</button>
    {error && <p role="alert">טעינת המחירים נכשלה. אפשר לנסות שוב.</p>}
    {snapshot && !plan && <p role="status">כדי להשוות את כל הבקשה נדרשת מטרה פעילה והצעת מחיר שאישרת ב־24 השעות האחרונות לכל פריט, באותו מפרט.</p>}
    {plan && <><p>עלות קנייה בנפרד לפי החלופות שנבדקו <strong>{money(plan.total)}</strong></p>
      <ul>{plan.choices.map(c=><li key={c.goalId}><a href={c.url} target="_blank" rel="noreferrer">{c.label} · {c.merchant}</a> · {money(c.total)} {c.assetName && <small>כולל עלות השובר של {c.assetName}</small>}</li>)}</ul>
      {live.length>0 ? <label>לאחר בדיקת המפרט, האחריות והמשלוח, בחר הצעה עם תנאים זהים
        <select value={bid?.id||''} onChange={e=>select(e.target.value)}><option value="">בחר הצעה להשוואה</option>{live.map(b=><option key={b.id} value={b.id}>{b.seller} · {money(b.total)}</option>)}</select>
      </label> : <p>זה המחיר שספק צריך לשפר. כשתתקבל הצעה פעילה אפשר יהיה להשוות.</p>}
      {bid && <p role="status"><strong>{difference>0?'החבילה זולה ב־'+money(difference):difference<0?'קנייה בנפרד זולה ב־'+money(-difference):'שתי הדרכים עולות אותו סכום'}</strong>{difference<0 && ' · כדי להשתוות לחלופה שלך, בקש מחיר כולל של '+money(plan.total)+' לכל המפרט.'}</p>}
    </>}
  </section>;
}
