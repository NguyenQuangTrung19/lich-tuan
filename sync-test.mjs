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
  const week=(start,version='',empty=false)=>({start,version,schedule:{number:3,events:empty?[]:[{title:'Đánh giá',date:start,time:'08:00'}]}})
  const a='2027-01-04',b='2027-01-11'
  assert.equal((await send('sync',code,[week(a)])).status,401)
  assert.equal((await send('sync',session,[{...week(a),file:'test.pdf'}])).status,400)
  const saved=await send('sync',session,[week(a),week(b)])
  assert.equal(saved.status,200)
  const {version}=await saved.json()
  assert.equal((await (await send('editor',session)).json()).length,2)
  assert.equal((await send('sync',session,[week(a,version,true),week(b,'old')])).status,409)
  assert.equal((await (await send('weeks')).json()).length,2)
  assert.equal((await send('sync',session,[week(a,version,true),week(b,version)])).status,200)
  assert.deepEqual((await (await send('weeks')).json()).map(w=>w.start),[b])
  assert.equal((await send('session',session,null,'DELETE')).status,204)
  assert.equal((await send('editor',session)).status,401)
  sql.close()
})
