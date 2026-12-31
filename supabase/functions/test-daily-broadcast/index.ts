import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3.25.76';
import { hasCelebrationStaffRole } from '../_shared/celebrationSocial.ts';
import { schoolDate, occasionsForDate, type DailyCategory, type DailyOccasion } from '../_shared/dailyOccasions.ts';
import { broadcastTimeLabel } from '../_shared/dailyBroadcastTime.ts';
import { checkMetaAccess, type TestCheck } from './checks.ts';
const respond=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...corsHeaders,'Content-Type':'application/json','Cache-Control':'no-store'}});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders});
 if(req.method!=='POST')return respond({error:'Method not allowed'},405);
 const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!url||!key)return respond({error:'Test service unavailable'},503);
 const admin=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 try{
  const bearer=req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if(!bearer)return respond({error:'Staff sign-in required'},401);
  const {data:user,error:authError}=await admin.auth.getUser(bearer);
  if(authError||!user.user)return respond({error:'Staff sign-in required'},401);
  const {data:roles,error:roleError}=await admin.from('user_roles').select('role').eq('user_id',user.user.id);
  if(roleError||!hasCelebrationStaffRole((roles??[]).map(r=>r.role)))return respond({error:'School staff permission required'},403);
  const text=await req.text();if(text.length>128)return respond({error:'Request too large'},413);
  let body:unknown;try{body=JSON.parse(text);}catch{return respond({error:'Invalid test request'},400);}
  if(!z.object({action:z.literal('test')}).strict().safeParse(body).success)return respond({error:'Invalid test request'},400);
  const {data:settings,error}=await admin.from('celebration_automation_settings').select('*').eq('id',true).single();
  if(error||!settings)throw new Error('Could not read saved daily schedule');
  const date=schoolDate();
  const {data:custom,error:calendarError}=await admin.from('celebration_calendar_entries').select('*').eq('occasion_date',date);
  if(calendarError)throw new Error('Could not read today’s occasions');
  const extras:DailyOccasion[]=(custom??[]).map(c=>({id:c.id,monthDay:date.slice(5),title:c.title,category:c.category as DailyCategory,description:c.description,source:c.source_url}));
  const occasions=occasionsForDate(date,settings.categories as DailyCategory[],extras);
  const {data:runs,error:runError}=await admin.from('celebration_daily_runs').select('status,message').eq('school_date',date).limit(1);
  if(runError)throw new Error('Could not read today’s delivery history');
  const {data:ownerRoles,error:ownerError}=await admin.from('user_roles').select('role').eq('user_id',settings.owner_id??'00000000-0000-0000-0000-000000000000');
  const checks:TestCheck[]=[
   {label:'Saved schedule',status:settings.pause_reason?'fail':settings.enabled?'pass':'warning',detail:settings.pause_reason?'Schedule is paused. Check the pause reason below.':`${settings.enabled?'ON':'OFF'} • ${broadcastTimeLabel(settings.broadcast_hour??0)} IST. Testing does not change it.`},
   {label:'Schedule owner',status:!ownerError&&hasCelebrationStaffRole((ownerRoles??[]).map(r=>r.role))?'pass':'fail',detail:!ownerError&&hasCelebrationStaffRole((ownerRoles??[]).map(r=>r.role))?'Saved schedule owner has staff permission.':'A staff member must save the schedule before automatic publishing.'},
   {label:'Today’s poster',status:occasions.length?'pass':'warning',detail:occasions.length?occasions.map(o=>o.title).join(' • '):'No occasion matches the saved categories. Enable Daily School Life for everyday posts.'},
   {label:'Today’s run',status:'warning',detail:runs?.length?`Already attempted: ${runs[0].status}. Test does not retry or replace it.`:'Not attempted yet. Test does not trigger a scheduled run.'},
   {label:'Destinations',status:settings.website||settings.platforms.length?'pass':'fail',detail:[settings.website?'Website':'',...settings.platforms].filter(Boolean).join(', ')||'No saved destination selected.'},
  ];
  const token=Deno.env.get('META_PAGE_ACCESS_TOKEN')??'';
  checks.push(...await Promise.all((settings.platforms as ('facebook'|'instagram')[]).map(p=>checkMetaAccess(p,Deno.env.get(p==='facebook'?'META_FACEBOOK_PAGE_ID':'META_INSTAGRAM_ACCOUNT_ID')??'',token))));
  return respond({checkedAt:new Date().toISOString(),date,checks,message:'Testing only — nothing published, no schedule changes, no AI credits used. This checks readiness and account access, not actual delivery or the scheduler trigger.'});
 }catch{return respond({error:'Could not complete the daily broadcast test. Try again.'},500);}
});
