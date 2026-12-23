import {monday,order,weekNumber} from './schedule.js'

const $=s=>document.querySelector(s)
const sessionKey='lich-tuan-session-v1'
const fields=['date','time','title','place','chair','guests','prepare','lead','staff']
const meeting=e=>Object.fromEntries(fields.map(k=>[k,e[k]||'']))
const auth=token=>({Authorization:'Bearer '+token})
const stored=()=>{
  try{return localStorage.getItem(sessionKey)||sessionStorage.getItem(sessionKey)}catch{return null}
}
function remember(token,persist){
  try{
    localStorage.removeItem(sessionKey)
    sessionStorage.removeItem(sessionKey)
    if(token)(persist?localStorage:sessionStorage).setItem(sessionKey,token)
    return true
  }catch{return false}
}
export function setupAdmin({data,drafts,request,icon,dialog,modal,render,review,publicURL,week}){
  let token=stored(),ready=false,versions=new Map(),saving=false,refreshing=false,revision=0
  const home=()=>location.replace(publicURL(week()))
  function status(text,error=false){
    $('#saved').classList.toggle('error',error)
    $('#saved').innerHTML=icon(error?'TriangleAlert':'CircleCheck')+text
  }
  function notice(text,reload=false,progress=false){
    let el=$('#syncError')
    if(!el){
      el=document.createElement('div')
      el.id='syncError'
      el.setAttribute('role','alert')
      $('.footer').before(el)
    }
    el.classList.toggle('pending',progress)
    el.textContent=text
    if(reload){
      const button=document.createElement('button')
      button.type='button'
      button.textContent='Tải lại'
      button.onclick=()=>location.reload()
      el.append(' ',button)
    }
  }
  function showLegacy(){
    const old=drafts.events.filter(e=>!drafts.migrated.includes(e.id)).sort(order)
    $('#legacy').hidden=!old.length
    $('#legacy').textContent='Lịch cũ ('+old.length+')'
    $('#legacy').onclick=()=>review(old.map(e=>({file:'Bản nháp trên máy này',event:{...meeting(e),id:e.id}})),[],[],true)
  }
  function apply(weeks){
    versions=new Map(weeks.map(w=>[w.start,w.version]))
    data.events=weeks.flatMap(w=>w.events.map(e=>({...e,id:crypto.randomUUID()})))
    data.numbers=Object.fromEntries(weeks.map(w=>[w.start,w.number]))
    render()
  }
  const blocked=()=>saving||modal.open||$('#catalogManager').open||$('#reading').open
  async function refresh(){
    if(document.hidden||!ready||refreshing||blocked())return
    refreshing=true
    const before=revision
    try{
      const weeks=await request('weeks')
      if(before!==revision||blocked())return
      if(weeks.length!==versions.size||weeks.some(w=>versions.get(w.start)!==w.version)){
        const records=await request('editor',{headers:auth(token)})
        if(before!==revision||blocked())return
        apply(records)
        status('Đã nhận lịch mới')
      }else if($('#saved').classList.contains('error'))status('Đã kết nối lại')
    }catch(e){
      if(!blocked()&&before===revision){
        if(e.status===401)login('Phiên đã hết hạn. Vui lòng đăng nhập lại.')
        else status('Chưa kết nối · Đang thử lại',true)
      }
    }finally{refreshing=false}
  }
  async function enter(){
    const records=await request('editor',{headers:auth(token)})
    apply(records)
    ready=true
    modal.oncancel=null
    modal.close()
    document.body.classList.remove('locked')
    $('#logout').hidden=false
    showLegacy()
    status('Đã kết nối lịch chung')
  }
  function login(message=''){
    ready=false
    document.body.classList.add('locked')
    dialog('Đăng nhập quản trị',`<div id="loginNotice">
      <div class="summary">${icon('Globe')}<p>Khi bạn lưu, mọi người đều xem được nội dung lịch và phân công. Tệp gốc chỉ được đọc trên máy.</p></div>
      <label>Mã quản trị<input id="adminCode" type="password" autocomplete="current-password" required placeholder="Dán mã quản trị" autofocus></label>
      <label id="rememberLine"><input type="checkbox" id="remember" checked>Ghi nhớ đăng nhập trên máy này</label>
      </div>`,'Đăng nhập',async()=>{
      const code=$('#adminCode').value.trim()
      if(!/^[0-9a-f]{64}$/.test(code))return notice('Vui lòng nhập đúng mã quản trị.')
      const persist=$('#remember').checked
      const form=modal.querySelector('form')
      form.inert=true
      modal.oncancel=e=>e.preventDefault()
      notice('Đang đăng nhập…',false,true)
      try{
        const result=await request('session',{method:'POST',headers:auth(code)})
        token=result.session
        $('#adminCode').value=''
        const ok=remember(token,persist)
        await enter()
        if(!ok)status('Chỉ đăng nhập đến khi tải lại trang',true)
      }catch(e){
        form.inert=false
        modal.oncancel=home
        notice(e.status===403?'Mã quản trị chưa đúng.':'Chưa kết nối được. Kiểm tra mạng rồi thử lại.')
      }
    })
    for(const b of modal.querySelectorAll('.cancel'))b.onclick=home
    $('.footer .cancel').textContent='Xem lịch'
    modal.oncancel=home
    if(message)notice(message)
  }
  async function start(){
    $('#logout').onclick=async()=>{
      if(!confirm('Đăng xuất quản trị trên máy này?'))return
      ready=false
      remember(null)
      document.body.classList.add('locked')
      try{await request('session',{method:'DELETE',headers:auth(token)})}
      catch{alert('Đã xóa phiên trên máy. Chưa xác nhận được việc thu hồi trên máy chủ.')}
      token=null
      home()
    }
    window.addEventListener('storage',e=>{
      if(e.key===sessionKey&&ready&&e.newValue!==token){
        if(!blocked())location.reload()
        else status('Phiên đăng nhập đã thay đổi',true)
      }
    })
    document.addEventListener('visibilitychange',refresh)
    modal.addEventListener('close',()=>{if(ready&&$('#saved').classList.contains('error'))refresh()})
    setInterval(refresh,10000)
    if(!token)return login()
    try{await enter()}
    catch(e){
      if(e.status===401){
        remember(null)
        login('Phiên đã hết hạn. Vui lòng đăng nhập lại.')
      }else login('Chưa kết nối được. Hãy tải lại trang khi có mạng.')
    }
  }
  async function sync(events,dates,numbers){
    if(!ready||saving)return false
    const changes=[...new Set(dates.map(monday))].map(start=>({
      start,version:versions.get(start)||'',
      schedule:{
        number:numbers[start]||weekNumber(start),
        events:events.filter(e=>monday(e.date)===start).sort(order).map(meeting)
      }
    }))
    saving=true
    revision++
    const form=modal.querySelector('form')
    form.inert=true
    modal.oncancel=e=>e.preventDefault()
    notice('Đang lưu lên lịch chung…',false,true)
    try{
      const result=await request('sync',{
        method:'POST',headers:{...auth(token),'Content-Type':'application/json'},body:JSON.stringify(changes)
      })
      for(const c of changes){
        if(c.schedule.events.length)versions.set(c.start,result.version)
        else versions.delete(c.start)
      }
      status('Đã lưu lên lịch chung')
      return true
    }catch(e){
      status('Chưa xác nhận lưu',true)
      if(e.status===401||e.status===409){
        notice(e.message+' Tải lại sẽ bỏ các thay đổi chưa lưu.',true)
      }else notice(e.status?e.message:'Chưa xác nhận lưu. Kiểm tra mạng và bấm lưu lại.')
      return false
    }finally{
      saving=false
      form.inert=false
      modal.oncancel=null
    }
  }
  return {start,sync,showLegacy,get ready(){return ready}}
}
