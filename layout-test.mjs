import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'msedge'})
try{
  const page=await browser.newPage({locale:'en-US',offline:true})
  page.setDefaultTimeout(6000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL('dist/LichTuan.html').href)
  assert.equal(await page.locator('.entry').count(),0)
  // Fixed, synthetic week with long titles and locations.
  await page.evaluate(()=>{
    const events=[[3,2],[3,2],[2,0],[2,1],[3,0]].flatMap(([am,pm],d)=>
      Array.from({length:am+pm},(_,i)=>({
        date:'2027-03-'+(15+d),
        time:['07','08','09','14','15'][i<am?i:3+i-am]+':30',
        id:crypto.randomUUID(),title:'Họp đánh giá '+d+'-'+i+' và lập kế hoạch công tác cho tháng tiếp theo cùng các đơn vị liên quan',
        place:'Hội trường '+d
      })))
    localStorage.setItem('lich-tuan-hoa-hoi-v1',JSON.stringify({events,start:events[0].date,numbers:{}}))
  })
  await page.reload()
  async function resize(width,height){
    await page.setViewportSize({width,height})
    await page.evaluate(async()=>{
      await document.fonts.ready
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    })
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight),true,'Page overflow at '+width)
  }
  for(const [w,h] of [[1366,768],[1280,720],[981,800],[820,920],[761,880]]){
    await resize(w,h)
    assert.equal(await page.locator('.matrix .entry').count(),18)
    assert.ok(await page.locator('#list').evaluate(e=>e.scrollHeight<=e.clientHeight+1 && e.scrollWidth<=e.clientWidth),'Board overflow at '+w)
  }
  await resize(1366,768)
  await page.locator('.matrix .entry').first().hover()
  await page.waitForSelector('#preview')
  assert.match(await page.innerText('#preview'),/Hội trường 0/)
  await page.locator('.matrix .entry').first().click()
  assert.ok(await page.locator('.editor .body').evaluate(e=>e.scrollHeight<=e.clientHeight))
  await page.click('.modalHead .cancel')
  await page.click('#days [data-date="2027-03-15"]')
  assert.equal(await page.locator('.full .entry').count(),5)
  await page.click('#days [data-date=""]')
  await page.keyboard.press('/')
  await page.fill('#query','hoi truong 2')
  assert.equal(await page.locator('.full .entry').count(),2)
  await page.keyboard.press('Escape')
  await page.click('#chooseDate')
  await page.click('#dates [data-day="2027-03-16"]')
  assert.equal(await page.locator('.entry').count(),5)
  await page.click('#gridView')
  await page.click('[data-new="2027-03-20"][data-hour="14:00"]')
  assert.equal(await page.inputValue('[name=date]'),'20/03/2027')
  assert.equal(await page.inputValue('[name=time]'),'14:00')
  assert.equal(await page.getAttribute('[name=time]','type'),'text')
  for(const value of ['24:00','15:60']){
    await page.fill('[name=time]',value)
    assert.equal(await page.locator('[name=time]:invalid').count(),1)
  }
  await page.fill('[name=time]','1400')
  assert.equal(await page.inputValue('[name=time]'),'14:00')
  await page.click('.time24 + button')
  assert.equal(await page.locator('#timePicker [data-clock]').count(),24)
  assert.equal(await page.innerText('#timePicker [aria-pressed=true]'),'14')
  if(process.env.SCREENSHOTS)await page.screenshot({path:'tmp/clock.png'})
  await page.click('#timePicker [data-clock="00"]')
  assert.equal(await page.inputValue('[name=time]'),'00:00')
  await page.click('#timePicker [data-clock="23"]')
  await page.selectOption('#timePicker select','59')
  await page.click('#timePicker .primary')
  assert.equal(await page.inputValue('[name=time]'),'23:59')
  await page.fill('[name=time]','19:30')
  await page.fill('[name=title]','Họp tối')
  await page.click('#modal .footer .primary')
  assert.equal(await page.locator('.matrix .entry.session2').count(),1)
  for(const w of [390,360,320]){
    await resize(w,740)
    assert.equal(await page.locator('.compact .entry').count(),19)
    assert.ok(await page.locator('#list').evaluate(e=>e.scrollWidth<=e.clientWidth))
  }
  await page.click('#fullView')
  await page.locator('.entry').last().scrollIntoViewIfNeeded()
  await page.click('#days [data-date="2027-03-15"]')
  assert.equal(await page.locator('.full .entry').count(),5)
  assert.equal(await page.locator('#list').evaluate(e=>e.scrollTop),0)
  assert.deepEqual(errors,[])
  console.log('OK: weekly board, preview, editor, filters, search, calendar, time suggestions, evening, mobile')
}finally{await browser.close()}
