import {changeCatalog,defaults} from './catalog-data.js'
import {statusKey,statusLabels} from './schedule.js'
// Only structured meeting fields may cross the upload boundary.
const keys=['date','time','title','status','reference','place','chair','guests','prepare','lead','staff']
const dayMs=86400000
const validDate=s=>typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s
export function validWeek(start,body){
  if(!validDate(start)||new Date(start).getUTCDay()!==1||
    !body||!Number.isInteger(body.number)||body.number<1||body.number>53||
    !Array.isArray(body.events)||body.events.length>500||
    Object.keys(body).some(k=>!['events','number'].includes(k)))return false
  return body.events.every(e=>e&&typeof e==='object'&&
    Object.entries(e).every(([k,v])=>k==='allDay'?typeof v==='boolean':keys.includes(k)&&typeof v==='string'&&v.length<=8192)&&
    (e.status===undefined||Object.hasOwn(statusLabels,e.status))&&
    (e.reference===undefined||e.reference.length<=96)&&
    validDate(e.date)&&e.date>=start&&Date.parse(e.date)-Date.parse(start)<7*dayMs&&
    typeof e.time==='string'&&((e.allDay&&e.time==='')||/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(e.time))&&e.title?.trim())
}
// Compute statuses on read without changing the version of a published week.
function readSchedule(schedule,now=Date.now()){
  const week=JSON.parse(schedule)
  for(const e of week.events)e.status=statusKey(e,now)
  return week
}
async function digest(value){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
const headers={
  'Access-Control-Allow-Origin':'https://nguyenquangtrung19.github.io',
  'Access-Control-Allow-Methods':'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers':'Authorization, Content-Type, If-Match',
  'Access-Control-Max-Age':'3600',
  'Cache-Control':'no-store',
  'X-Content-Type-Options':'nosniff'
}
const reply=(status,body)=>body===undefined?new Response(null,{status,headers}):Response.json(body,{status,headers})
const lifetime=30*dayMs
const newToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')
async function catalogs(request,db){
  const read=request.method==='GET'
  if(!read&&request.method!=='POST')return reply(405)
  let change
  if(!read){
    if(request.headers.get('content-type')!=='application/json')return reply(415)
    const size=Number(request.headers.get('content-length'))
    if(!size||size>900000)return reply(413)
    change=await request.json().catch(()=>null)
  }
  // Retry independent changes on the newest snapshot, never replace a list
  // with a stale copy from an editor. Updates identify the original value.
  for(let attempt=0;attempt<4;attempt++){
    const row=await db.prepare('SELECT version,contents FROM shared_catalogs WHERE id=1').first()
    const version=row?.version||'defaults'
    if(read&&version===request.headers.get('if-match'))return reply(204)
    const state=row?JSON.parse(row.contents):{lists:defaults(),touched:{}}
    const status=read?204:changeCatalog(state,change)
    if(status===204)return reply(200,{version,lists:state.lists})
    if(status!==200)return reply(status)
    const contents=JSON.stringify(state)
    if(new TextEncoder().encode(contents).length>1800000)return reply(413)
    const next=crypto.randomUUID()
    const write=row?db.prepare('UPDATE shared_catalogs SET version=?,contents=? WHERE id=1 AND version=?').bind(next,contents,version)
      :db.prepare('INSERT OR IGNORE INTO shared_catalogs(id,version,contents) VALUES(1,?,?)').bind(next,contents)
    if((await write.run()).meta.changes)return reply(200,{version:next,lists:state.lists})
  }
  return reply(409)
}
async function admin(request,env,path){
  const db=env.DB
  const token=/^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('authorization'))?.[1]
  if(!token)return reply(403)
  const hash=await digest(token)
  const now=Date.now()
  if(path==='/session'&&request.method==='POST'){
    if(hash!==env.ADMIN_SHA256)return reply(403)
    const session=newToken()
    await db.batch([
      db.prepare('DELETE FROM admin_sessions WHERE expires<=? OR owner_hash<>?').bind(now,hash),
      db.prepare('INSERT INTO admin_sessions VALUES(?,?,?)').bind(await digest(session),hash,now+lifetime)
    ])
    return reply(200,{session})
  }
  if(path==='/session'&&request.method==='DELETE'){
    await db.prepare('DELETE FROM admin_sessions WHERE token_hash=?').bind(hash).run()
    return reply(204)
  }
  const session=await db.prepare('SELECT expires FROM admin_sessions WHERE token_hash=? AND owner_hash=? AND expires>?').bind(hash,env.ADMIN_SHA256,now).first()
  if(!session)return reply(401)
  if(session.expires<now+29*dayMs){
    await db.prepare('UPDATE admin_sessions SET expires=? WHERE token_hash=?').bind(now+lifetime,hash).run()
  }
  if(path==='/catalogs')return catalogs(request,db)
  if(path==='/editor'&&request.method==='GET'){
    const rows=await db.prepare('SELECT start,version,schedule FROM publications').all()
    return reply(200,rows.results.map(({start,version,schedule})=>({start,version,...readSchedule(schedule,now)})))
  }
  if(path!=='/sync'||request.method!=='POST')return reply(405)
  if(request.headers.get('content-type')!=='application/json')return reply(415)
  const length=Number(request.headers.get('content-length'))
  if(!length||length>2000000)return reply(413)
  const edits=await request.json().catch(()=>null)
  if(!Array.isArray(edits)||!edits.length||edits.length>104)return reply(400)
  const changes={}
  for(const edit of edits){
    if(!edit||typeof edit!=='object'||Object.keys(edit).some(k=>!['start','version','schedule'].includes(k)))return reply(400)
    const {start,version,schedule}=edit
    if(typeof version!=='string'||version.length>80||!validWeek(start,schedule)||changes[start])return reply(400)
    if(new TextEncoder().encode(JSON.stringify(schedule)).length>512000)return reply(413)
    changes[start]={version,schedule}
  }
  // The uncorrelated version check gates the whole INSERT. D1 runs both
  // statements in one transaction, including moves and last-item removals.
  const v=crypto.randomUUID()
  const write=db.prepare(`INSERT INTO publications(start,version,modified,schedule)
    SELECT e.key,?1,?2,json_extract(e.value,'$.schedule') FROM json_each(?3) AS e
    WHERE NOT EXISTS (
      SELECT 1 FROM json_each(?3) AS c LEFT JOIN publications AS p ON c.key=p.start
      WHERE coalesce(p.version,'')<>json_extract(c.value,'$.version')
    )
    ON CONFLICT(start) DO UPDATE SET version=excluded.version,
      modified=excluded.modified,schedule=excluded.schedule`).bind(v,now,JSON.stringify(changes))
  const remove=db.prepare("DELETE FROM publications WHERE version=? AND json_array_length(schedule,'$.events')=0").bind(v)
  const [result]=await db.batch([write,remove])
  return result.meta.changes===edits.length?reply(200,{version:v}):reply(409)
}
async function handle(request,env){
  const {method}=request
  const path=new URL(request.url).pathname
  if(method==='OPTIONS')return reply(204)
  if(['/session','/editor','/sync','/catalogs'].includes(path))return admin(request,env,path)
  const db=env.DB
  const version=request.headers.get('if-match')
  if(method==='GET'&&path==='/weeks'){
    return reply(200,(await db.prepare('SELECT start,version,modified FROM publications ORDER BY start').all()).results)
  }
  const start=path.slice(1)
  if(!validDate(start)||new Date(start).getUTCDay()!==1)return reply(400)
  if(method==='GET'){
    const row=await db.prepare('SELECT start,version,modified,schedule FROM publications WHERE start=?').bind(start).first()
    return row?reply(200,{start,version:row.version,modified:row.modified,...readSchedule(row.schedule)}):reply(404)
  }
  const token=/^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('authorization'))?.[1]
  if(!token||await digest(token)!==env.ADMIN_SHA256)return reply(403)
  if(method==='DELETE'){
    const r=await db.prepare('DELETE FROM publications WHERE start=? AND version=?').bind(start,version).run()
    return reply(r.meta.changes?204:409)
  }
  if(method!=='PUT')return reply(405)
  if(request.headers.get('content-type')!=='application/json')return reply(415)
  const length=Number(request.headers.get('content-length'))
  if(!length||length>512000)return reply(413)
  const body=await request.json().catch(()=>null)
  if(!validWeek(start,body))return reply(400)
  const values=[crypto.randomUUID(),Date.now(),JSON.stringify(body),start]
  const row=version?
    await db.prepare('UPDATE publications SET version=?,modified=?,schedule=? WHERE start=? AND version=? RETURNING version,modified').bind(...values,version).first():
    await db.prepare('INSERT INTO publications(version,modified,schedule,start) VALUES(?,?,?,?) ON CONFLICT(start) DO NOTHING RETURNING version,modified').bind(...values).first()
  return row?reply(200,row):reply(409)
}
export default {async fetch(request,env){
  try{return await handle(request,env)}catch{return reply(500)}
}}
