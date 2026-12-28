import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {createHash,randomBytes} from 'node:crypto'
import worker from './share-worker.mjs'

export function fixture(){
  const sql=new DatabaseSync(':memory:')
  sql.exec(readFileSync('share-schema.sql','utf8'))
  const code=randomBytes(32).toString('hex')
  const DB={
    prepare(query){
      const st=sql.prepare(query)
      let args=[]
      return {
        bind(...values){args=values;return this},
        all(){return {results:st.all(...args)}},
        first(){return st.get(...args)},
        run(){return {meta:st.run(...args)}}
      }
    },
    batch(statements){
      sql.exec('BEGIN')
      try{
        const result=statements.map(st=>st.run())
        sql.exec('COMMIT')
        return result
      }catch(e){sql.exec('ROLLBACK');throw e}
    }
  }
  const env={DB,ADMIN_SHA256:createHash('sha256').update(code).digest('hex')}
  return {code,sql,serve:req=>worker.fetch(req,env)}
}

if(process.argv[1].endsWith('sync-test.mjs'))test('Đăng nhập, lưu nhiều tuần cùng lúc, tránh ghi đè và đăng xuất',async()=>{
  const {code,sql,serve}=fixture()
  function send(path,token,body,method=body?'POST':'GET'){
    const payload=JSON.stringify(body)
    return serve(new Request('https://example.org/'+path,{
      method,body:payload,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','Content-Length':String(Buffer.byteLength(payload||''))}
    }))
  }
  assert.equal((await send('session','0'.repeat(64),null,'POST')).status,403)
  const {session}=await (await send('session',code,null,'POST')).json()
  assert.ok(session&&session!==code)
  const catalog=async (change,token=session)=>send('catalogs',token,change)
  assert.equal((await catalog(undefined,code)).status,401)
  assert.equal((await catalog({op:'add',key:'staff',name:'A',file:'bad'})).status,400)
  assert.equal((await catalog({op:'add',key:'no',name:'x'})).status,400)
  assert.equal((await catalog({op:'add',key:'staff',name:' '})).status,400)
  const old={op:'merge',lists:{place:['Hội trường A','Nhà văn hóa'],staff:['Tổ một']}}
  let snapshot=await (await catalog(old)).json()
  assert.deepEqual(snapshot.lists.place,['Hội trường A','Nhà văn hóa'])
  assert.equal((await catalog({op:'add',key:'staff',name:'TỔ MỘT'})).status,409)
  assert.equal((await catalog({op:'edit',key:'staff',old:'Tổ một',name:'Tổ hai'})).status,200)
  assert.equal((await catalog({op:'edit',key:'staff',old:'Tổ một',name:'Tổ ba'})).status,409)
  assert.equal((await catalog({op:'remove',key:'place',old:'Nhà văn hóa'})).status,200)
  snapshot=await (await catalog(old)).json()
  assert.deepEqual(snapshot.lists.place,['Hội trường A'])
  assert.deepEqual(snapshot.lists.staff,['Tổ hai'])
  assert.equal(snapshot.touched,undefined)
  assert.equal((await send('weeks')).status,200)
  assert.equal(sql.prepare('SELECT count(*) AS n FROM publications').get().n,0)
  const week=(start,version='',empty=false)=>({start,version,schedule:{number:3,events:empty?[]:[{title:'Đánh giá',date:start,time:'08:00'}]}})
  const a='2027-01-04',b='2027-01-11'
  assert.equal((await send('sync',code,[week(a)])).status,401)
  assert.equal((await send('sync',session,[{...week(a),file:'test.pdf'}])).status,400)
  const saved=await send('sync',session,[week(a),week(b)])
  assert.equal(saved.status,200)
  const {version}=await saved.json()
  assert.equal((await (await send('editor',session)).json()).length,2)
  // Existing records may have an obsolete status. Reading must not change the version.
  const current=await (await send(a)).json()
  const now=Date.now()
  assert.equal(current.events[0].status,now>=Date.parse('2027-01-05T00:00:00+07:00')?'completed':
    now>=Date.parse(a+'T08:00:00+07:00')?'active':'upcoming')
  assert.equal(current.version,version)
  assert.equal((await send('sync',session,[week(a,version,true),week(b,'old')])).status,409)
  assert.equal((await (await send('weeks')).json()).length,2)
  assert.equal((await send('sync',session,[week(a,version,true),week(b,version)])).status,200)
  assert.deepEqual((await (await send('weeks')).json()).map(w=>w.start),[b])
  const past=week('2020-01-06'),future=week('2099-01-05')
  past.schedule.events[0].status='upcoming'
  past.schedule.events.push({...past.schedule.events[0],status:'postponed'})
  future.schedule.events[0].status='completed'
  assert.equal((await send('sync',session,[past,future])).status,200)
  assert.deepEqual((await (await send(past.start)).json()).events.map(e=>e.status),['completed','postponed'])
  const records=await (await send('editor',session)).json()
  assert.equal(records.find(w=>w.start===future.start).events[0].status,'upcoming')
  assert.equal((await send('session',session,null,'DELETE')).status,204)
  assert.equal((await send('editor',session)).status,401)
  assert.equal((await catalog()).status,401)
  sql.close()
})
