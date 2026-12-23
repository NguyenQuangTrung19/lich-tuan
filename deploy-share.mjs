import {randomBytes,createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
const dir='deployment'
const wrangler=process.env.WRANGLER_JS||'node_modules/wrangler/bin/wrangler.js'
function run(...args){
  const r=spawnSync(process.execPath,[wrangler,...args],{encoding:'utf8',env:{...process.env,WRANGLER_SEND_METRICS:'false'}})
  if(r.status!==0)throw Error(r.stderr||r.stdout||'Wrangler failed')
  return r.stdout
}
mkdirSync(dir,{recursive:true,mode:0o700})
function privateFile(name,generate){
  const path=dir+'/'+name
  if(!existsSync(path))writeFileSync(path,generate(),{flag:'wx',mode:0o600})
  return readFileSync(path,'utf8').trim()
}
const name=privateFile('name.txt',()=>'lich-tuan-'+randomBytes(5).toString('hex'))
const secret=privateFile('ma-quan-tri.txt',()=>randomBytes(32).toString('hex'))
if(!/^[0-9a-f]{64}$/.test(secret))throw Error('Mã quản trị không hợp lệ')
const db=()=>JSON.parse(run('d1','list','--json')).find(d=>d.name===name)
if(!db())run('d1','create',name,'--location','apac')
const id=db()?.uuid
if(!id)throw Error('Chưa tạo được D1')
const config=dir+'/wrangler.json'
writeFileSync(config,JSON.stringify({
  name,main:'../share-worker.mjs',compatibility_date:'2026-12-07',workers_dev:true,preview_urls:false,
  observability:{enabled:false},
  vars:{ADMIN_SHA256:createHash('sha256').update(secret).digest('hex')},
  d1_databases:[{binding:'DB',database_name:name,database_id:id}]
},null,2))
run('d1','execute','DB','--remote','--file',resolve('share-schema.sql'),'--config',config,'--yes')
const result=run('deploy','--config',config)
const endpoint=result.match(/https:\/\/[\w-]+\.[\w-]+\.workers\.dev/i)?.[0]
if(!endpoint)throw Error('Không xác định được địa chỉ Worker')
writeFileSync(dir+'/url.txt',endpoint)
console.log('Worker',endpoint)
