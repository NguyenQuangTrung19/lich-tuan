import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {fixture} from './sync-test.mjs'

// Exercise two browsers against a private, in-memory copy of the Worker.
const {serve,sql,code}=fixture()
const site='https://nguyenquangtrung19.github.io/lich-tuan/'
const api='https://lich-tuan-ad06580b6e.lichtuan.workers.dev'
const browser=await chromium.launch({channel:'msedge'})
const errors=[]
let offline=false,catalogOffline=false
try{
  async function open(url,liveClock=false){
    const p=await browser.newPage({locale:'vi-VN',viewport:{width:1366,height:768}})
    if(liveClock){
      await p.clock.install({time:new Date('2027-01-04T07:28:00+07:00')})
      await p.clock.pauseAt(new Date('2027-01-04T07:29:59+07:00'))
    }else await p.clock.setFixedTime(new Date('2027-01-04T07:00:00+07:00'))
    p.on('pageerror',e=>errors.push(e.message))
    p.on('dialog',d=>d.accept())
    p.setDefaultTimeout(7000)
    await p.route('**/*',async r=>{
      const req=r.request()
      if(req.url().startsWith(site))return r.fulfill({path:'dist/LichTuan.html',contentType:'text/html;charset=utf-8'})
      if(!req.url().startsWith(api+'/'))return r.abort()
      if(catalogOffline&&req.url()===api+'/catalogs'&&req.method()==='POST')return r.abort()
      if(offline&&req.url()===api+'/sync')return r.abort()
      const body=req.postData()||undefined
      const result=await serve(new Request(req.url(),{method:req.method(),headers:{...req.headers(),'content-length':String(Buffer.byteLength(body||''))},body}))
      await r.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:await result.text()})
    })
    await p.goto(url)
    return p
  }
  const snap=async(p,name)=>{if(process.env.SCREENSHOTS)await p.screenshot({path:'tmp/'+name+'.png'})}
  const day='2027-01-04',date='04/01/2027'
  const editor=await open(site+'#soan')
  const reader=await open(site+'?tuan='+day)
  const primary='#modal .footer .primary'
  await editor.evaluate(start=>{
    const local={start,numbers:{},catalogs:{place:['Hội trường A','Phòng máy A']},events:[{id:'legacy',date:start,time:'07:30',title:'Họp đầu tuần',file:'secret.pdf',evidence:'ocr text'}]}
    localStorage.setItem('lich-tuan-hoa-hoi-v1',JSON.stringify(local))
  },day)
  await editor.reload()
  await editor.waitForSelector('#adminCode')
  await snap(editor,'login')
  await editor.fill('#adminCode','f'.repeat(64))
  await editor.click(primary)
  await editor.waitForSelector('#syncError:text("chưa đúng")')
  await editor.fill('#adminCode',code)
  await editor.click(primary)
  await editor.waitForSelector('#legacy')
  assert.equal(await editor.locator('.entry').count(),0)
  assert.equal(sql.prepare('SELECT count(*) AS n FROM publications').get().n,0)
  assert.ok(!await editor.evaluate(key=>JSON.stringify(localStorage).includes(key),code))
  await editor.reload()
  await editor.waitForSelector('#logout')
  await editor.click('#legacy')
  await editor.selectOption('article:visible [name=status]','upcoming')
  await editor.check('article:visible [name=allDay]')
  await editor.click(primary)
  await editor.waitForSelector('.entry')
  await editor.waitForSelector('#legacy',{state:'hidden'})
  assert.doesNotMatch(sql.prepare('SELECT schedule FROM publications').get().schedule,/secret|ocr text|file|evidence/)
  await reader.waitForSelector('.entry',{timeout:14500})
  assert.match(await reader.innerText('.entry'),/Họp đầu tuần/)
  assert.equal(await reader.innerText('.entry .event-status'),'Sắp diễn ra')
  // Mixed batches update existing meetings once, even on retry.
  const doc=await browser.newPage({offline:true})
  await doc.setContent('<meta charset="utf-8"><p>Số: 25-CV/ĐU</p><h2>Giấy mời họp đầu tuần</h2><p>Thời gian: 7 giờ 30 phút, ngày 04/01/2027</p>')
  const pdf={name:'signed.pdf',mimeType:'application/pdf',buffer:await doc.pdf()}
  await doc.close()
  await editor.setInputFiles('#files',[pdf,pdf])
  await editor.waitForSelector('article:visible .ref-update')
  assert.equal(await editor.locator('article input:checked').count(),1)
  assert.equal(await editor.inputValue('article:visible [name=reference]'),'25-CV/ĐU')
  offline=true
  await editor.click(primary)
  await editor.waitForSelector('#syncError:text("Kiểm tra mạng")')
  assert.doesNotMatch(sql.prepare('SELECT schedule FROM publications').get().schedule,/25-CV/)
  offline=false
  await editor.click(primary)
  await editor.waitForSelector('#modal',{state:'hidden'})
  await reader.click('#refresh')
  await reader.waitForSelector('.entry:has-text("Theo 25-CV/ĐU")')
  assert.match(await reader.innerText('.all-day-slot strong'),/Họp đầu tuần \(Theo 25-CV\/ĐU\) \(Cả ngày\)$/)
  assert.equal(await reader.innerText('.entry .event-status'),'Sắp diễn ra')
  assert.equal(await reader.locator('.entry').count(),1)
  assert.doesNotMatch(sql.prepare('SELECT schedule FROM publications').get().schedule,/signed\.pdf|evidence/)
  await editor.click('#create')
  await editor.fill('[name=title]','Thảo luận')
  await editor.fill('[name=reference]','123/GM-UBND')
  await editor.selectOption('[name=status]','postponed')
  await editor.fill('[name=date]',date)
  await editor.fill('[name=time]','09:00')
  offline=true
  await editor.click(primary)
  await editor.waitForSelector('#syncError:text("Kiểm tra mạng")')
  assert.equal(await editor.inputValue('[name=title]'),'Thảo luận')
  offline=false
  await editor.click(primary)
  await editor.waitForSelector('#modal',{state:'hidden'})
  await reader.click('#refresh')
  await reader.waitForSelector('.entry:has-text("Thảo luận")')
  assert.match(await reader.innerText('.entry.postponed'),/Thảo luận \(Theo 123\/GM-UBND\)/)
  assert.match(await reader.innerText('.entry.postponed .event-status'),/Tạm hoãn/)
  assert.equal(await reader.locator('.entry').count(),2)
  const watch=await open(site+'?tuan='+day,true)
  await watch.click('.all-day-slot .entry')
  assert.equal(await watch.innerText('.meeting .event-status'),'Sắp diễn ra')
  await watch.clock.fastForward(1000)
  assert.equal(await watch.innerText('.meeting .event-status'),'Đang diễn ra')
  assert.equal(await watch.innerText('.all-day-slot .event-status'),'Đang diễn ra')
  await watch.clock.fastForward(90*60000)
  assert.equal(await watch.innerText('.entry.postponed .event-status'),'Tạm hoãn')
  await watch.clock.fastForward(15*3600000-1000)
  assert.equal(await watch.innerText('.meeting .event-status'),'Đang diễn ra')
  await watch.clock.fastForward(1000)
  assert.equal(await watch.innerText('.meeting .event-status'),'Đã diễn ra')
  assert.equal(await watch.innerText('.all-day-slot .event-status.completed'),'Đã diễn ra')
  assert.equal(await watch.innerText('.entry.postponed .event-status'),'Tạm hoãn')
  assert.equal(await watch.innerText('.calendar-row.current .date-label span'),'05/01/2027')
  await watch.close()
  const other=await open(site+'?tuan='+day+'#soan')
  await other.evaluate(()=>localStorage.setItem('lich-tuan-hoa-hoi-v1',JSON.stringify({
    start:'2027-01-04',numbers:{},events:[],catalogs:{place:['Hội trường A','Hội trường B','Phòng máy B']}
  })))
  await other.reload()
  await other.fill('#adminCode',code)
  await other.click(primary)
  await other.waitForSelector('.entry')
  await other.click('#catalogs')
  const items='#catalogManager #items'
  const done='#catalogManager .footer button'
  await other.waitForSelector(items+' span:text("Phòng máy A")')
  assert.doesNotMatch(await other.innerText(items),/Hội trường B/)
  await editor.click('#catalogs')
  await editor.waitForSelector(items+' span:text("Phòng máy B")')
  const addName=async(p,value)=>{
    await p.fill('#itemName',value)
    await p.click('#itemForm .primary')
    await p.getByText(value,{exact:true}).first().waitFor()
  }
  catalogOffline=true
  await editor.fill('#itemName','Chờ đồng bộ')
  await editor.click('#itemForm .primary')
  await editor.waitForSelector('#catalogManager .catalog-feedback.error')
  assert.equal(await editor.inputValue('#itemName'),'Chờ đồng bộ')
  assert.doesNotMatch(await editor.innerText(items),/Chờ đồng bộ/)
  catalogOffline=false
  for(const key of ['place','chair','guests','prepare','lead','staff']){
    await editor.selectOption('#category',key)
    await addName(editor,'Chung '+key)
  }
  await other.waitForSelector(items+' span:text("Chung place")',{timeout:14500})
  for(const key of ['place','chair','guests','prepare','lead','staff']){
    await other.selectOption('#category',key)
    await other.waitForSelector(items+' span:text("Chung '+key+'")',{timeout:14500})
  }
  await other.click('.catalog-item:has-text("Chung staff") [data-edit]')
  await addName(other,'Đổi tên CVVP')
  await other.selectOption('#category','place')
  await other.click('.catalog-item:has-text("Phòng máy A") [data-remove]')
  await other.waitForSelector('.catalog-item:has-text("Phòng máy A")',{state:'detached'})
  await other.click(done)
  await editor.click(done)
  await editor.reload()
  await editor.waitForSelector('#logout')
  await editor.click('#catalogs')
  assert.doesNotMatch(await editor.innerText(items),/Phòng máy A/)
  await editor.selectOption('#category','staff')
  assert.match(await editor.innerText(items),/Đổi tên CVVP/)
  await editor.click(done)
  await editor.click('#create')
  await editor.click('[data-pick=place]')
  await editor.fill('#choices input','Thêm nhanh')
  await editor.click('#choices .add-choice')
  await editor.waitForSelector('#choices:popover-open',{state:'hidden'})
  assert.equal(await editor.inputValue('[name=place]'),'Thêm nhanh')
  await editor.click('.modalHead .cancel')
  await other.click('#create')
  await other.click('[data-pick=place]')
  await other.waitForSelector('.option:has-text("Thêm nhanh")')
  await other.click('#choices .done')
  await other.click('.modalHead .cancel')
  assert.doesNotMatch(await reader.innerText('body'),/Đổi tên CVVP|Phòng máy B|Thêm nhanh/)
  console.log('OK: two editors, legacy merge, six live lists, rename, deletion, failed save, inline creation, private catalogs')
  await other.locator('.entry').first().click()
  await editor.locator('.entry').first().click()
  await editor.fill('[name=date]','11/01/2027')
  await editor.click(primary)
  await editor.waitForSelector('#modal',{state:'hidden'})
  assert.equal(sql.prepare('SELECT count(*) AS n FROM publications').get().n,2)
  await other.click(primary)
  await other.waitForSelector('#syncError:text("máy khác")')
  await other.close()
  await editor.click('.entry')
  await editor.click('#delete')
  await editor.waitForSelector('#modal',{state:'hidden'})
  assert.equal(sql.prepare('SELECT count(*) AS n FROM publications').get().n,1)
  for(const width of [1366,981,761,390,320]){
    await editor.setViewportSize({width,height:768})
    await editor.waitForTimeout(80)
    assert.equal(await editor.evaluate(()=>document.documentElement.scrollWidth),width)
    await snap(editor,'admin-'+width)
  }
  await editor.click('#logout')
  await editor.waitForSelector('#refresh')
  await editor.click('#mode')
  await editor.waitForSelector('#adminCode')
  assert.deepEqual(errors,[])
  console.log('OK: admin login, persistence, legacy review, public refresh, offline retry, cross-week edits, conflict, deletion, logout')
}finally{await browser.close();sql.close()}
