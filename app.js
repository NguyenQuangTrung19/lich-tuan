import {createElement, CircleCheck, CircleQuestionMark, Plus, Download, ChevronLeft, ChevronRight, Upload, Search, Ellipsis, X, MapPin, Pencil, Trash2, CalendarDays, TriangleAlert, FileText, Check, Sun, Sunset, Moon, CalendarPlus, LockKeyhole} from 'lucide'
import {add,display,getDate,iso,local,monday,order,period,plain,similar,weekdays,weekNumber} from './schedule.js'
import {planImports,mergeImports} from './imports.js'
import {exportPdf} from './export-pdf.js'
import {meetingTitle,pairLetterCopies,statusKey,statusLabels,statusText,vietnamDate as today} from './schedule.js'
import {extract,exportWeek,previewPDF} from './documents.js'
import {checkScan} from './scan-numbers.js'
import {setupCatalogs} from './catalogs.js'
import {normalizeTime,setupTimes} from './time-field.js'
import {setupAdmin} from './admin.js'
import {Clock,LogOut,Globe,RefreshCw,ChevronDown,ListChecks,Table2,Rows3,FileUp} from 'lucide'

const $=s=>document.querySelector(s)
const icons={Clock,LogOut,Globe,RefreshCw,Table2,Rows3,FileUp,ChevronDown,ListChecks,CircleCheck,CircleQuestionMark,Plus,Download,ChevronLeft,ChevronRight,Upload,Search,Ellipsis,X,MapPin,Pencil,Trash2,CalendarDays,TriangleAlert,FileText,Check,Sun,Sunset,Moon,CalendarPlus,LockKeyhole}
const icon=name=>createElement(icons[name],{width:18,height:18,'stroke-width':1.8,'aria-hidden':true}).outerHTML
for(const i of document.querySelectorAll('[data-icon]')) i.outerHTML=icon(i.dataset.icon)
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const seed=SEED
const web=location.protocol==='https:'
const viewing=web&&location.hash!=='#soan'
const editing=web&&!viewing
let admin
const key='lich-tuan-hoa-hoi-v1'+(seed.length?'-local':'')
let data,failed=false
if(!viewing){
  try{data=JSON.parse(localStorage.getItem(key))}catch{failed=true}
}
data??={events:seed.map(e=>({...e,id:crypto.randomUUID()})),numbers:{},start:monday(seed[0]?.date||today())}
const drafts=editing?{catalogs:data.catalogs,events:data.events,numbers:data.numbers,migrated:data.migrated||[]}:null
if(editing){
  data.catalogs={}
  data.events=[]
  data.numbers={}
  document.body.classList.add('locked')
}
let start=data.start, month=start.slice(0,7)+'-01', focusDate='', busy=false, timer
const weekEvents=()=>data.events.filter(e=>e.date>=start && e.date<=add(start,6)).sort(order)
const number=()=>data.numbers[start]||weekNumber(start)
const range=()=>display(start)+' – '+display(add(start,6))
function storageStatus(){
  if(web)return
  $('#saved').classList.toggle('error',failed)
  $('#saved').innerHTML=failed?icon('TriangleAlert')+'Chưa lưu được trên máy':icon('CircleCheck')+'Đã lưu trên máy'
}
function save(){
  if(viewing)return
  data.start=start
  // Keep unsent legacy records separate from server data.
  try{localStorage.setItem(key,JSON.stringify(editing?{...data,...drafts}:data));failed=false}catch{
    if(editing&&!failed)toast('Không lưu được tùy chọn trên máy này.')
    failed=true
  }
  storageStatus()
}
function toast(text){
  clearTimeout(timer)
  $('#toast').textContent=text
  $('#toast').hidden=false
  timer=setTimeout(()=>$('#toast').hidden=true,4000)
}
function changeWeek(date,focus=false){
  start=monday(date)
  month=date.slice(0,7)+'-01'
  focusDate=focus?date:''
  $('#query').value=''
  $('#searchBox').classList.remove('expanded')
  $('#list').scrollTop=0
  save()
  render()
  if(viewing){
    initial=false
    history.replaceState(null,'',publicURL(start))
    $('#export').disabled=true
    $('#saved').textContent='Đang kiểm tra…'
    refreshPublic()
  }
}
function renderCalendar(){
  const m=local(month)
  $('#month').textContent=`Tháng ${m.getMonth()+1}, ${m.getFullYear()}`
  const days=new Set(data.events.map(e=>e.date))
  if(viewing)for(const w of publishedWeeks)days.add(w.start)
  let html=['T2','T3','T4','T5','T6','T7','CN'].map(x=>`<span>${x}</span>`).join('')
  const first=monday(month)
  for(let n=0;n<42;n++){
    const d=add(first,n)
    if(n>=28 && n%7===0 && d.slice(0,7)!==month.slice(0,7))break
    const active=monday(d)===start, selected=focusDate===d || !focusDate && d===today() && active
    html+=`<button data-day="${d}" aria-label="${display(d)}" aria-pressed="${selected}" class="${active?'active':''} ${d===today()?'now':''} ${d.slice(0,7)!==month.slice(0,7)?'dim':''}"><b class="${days.has(d)?'dot':''}">${Number(d.slice(-2))}</b></button>`
  }
  $('#dates').innerHTML=html
}
const narrow=matchMedia('(max-width:760px)')
const indexText=s=>plain(s).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d')
const shortDay=['T2','T3','T4','T5','T6','T7','CN']
const sessions=['Sáng','Chiều','Tối']
const marks=['Sun','Sunset','Moon']
const weekDays=()=>weekdays.map((_,i)=>add(start,i))
const dayLabel=display
const list=$('#list')
let detail=data.detail??false
function renderNav(events,full){
  const now=today()
  $('#gridView').setAttribute('aria-pressed',String(!full))
  $('#fullView').setAttribute('aria-pressed',String(full))
  $('#days').innerHTML=`<button data-date="" aria-label="Xem cả tuần" aria-pressed="${!focusDate}"><span>Cả tuần</span><b>Tuần</b></button>`+weekDays().map((d,i)=>{
    const count=events.filter(e=>e.date===d).length
    return `<button data-date="${d}" aria-label="${weekdays[i]} ${display(d)}, ${count} lịch" title="${weekdays[i]} · ${count} lịch" aria-pressed="${d===focusDate}" class="${d===now?'now':''} ${count?'has-events':''}">${shortDay[i]}<b>${d.slice(-2)}</b></button>`
  }).join('')
}
function badge(e){
  const key=statusKey(e)
  return `<span class="event-status ${key}" data-meeting="${escape(e.id)}" title="Trạng thái">${statusLabels[key]}</span>`
}
function entry(e){
  const j=e.allDay?0:sessions.indexOf(period(e.time))
  return `<button class="entry session${j} ${e.status==='postponed'?'postponed':''}" data-id="${escape(e.id)}">
    ${e.time?`<span class="time">${escape(e.time)}</span>`:''}
    <span class="details"><strong>${escape(meetingTitle(e))}</strong>${e.place?`<small>${icon('MapPin')}${escape(e.place)}</small>`:''}</span>
    ${badge(e)}<span class="edit">${icon('Pencil')}</span></button>`
}
function dayButton(date,i){
  return `<button class="date-label" data-focus="${date}" title="Xem lịch ${weekdays[i]}" aria-label="Xem ngày ${display(date)}">
    <strong>${weekdays[i]}</strong><span>${dayLabel(date)}</span></button>`
}
function grid(events){
  const columns=events.some(e=>!e.allDay&&period(e.time)==='Tối')?sessions:sessions.slice(0,2)
  const head=columns.map((session,j)=>`<div class="session${j}">${icon(marks[j])}${session}<span>${events.filter(e=>e.allDay?j<2:period(e.time)===session).length}</span><small class="status-label">Trạng thái</small></div>`).join('')
  const rows=weekDays().map((d,i)=>{
    const daily=events.filter(e=>e.date===d)
    const allDay=daily.filter(e=>e.allDay)
    const spanning=allDay.length?`<div class="slot all-day-slot">${allDay.map(entry).join('')}</div>`:''
    const cells=columns.map((session,j)=>{
      const meetings=daily.filter(e=>!e.allDay&&period(e.time)===session)
      const title=`Thêm lịch ${session.toLowerCase()} ${dayLabel(d)}`
      return `<div class="slot session${j} ${meetings.length?'':'vacant'}">
        ${meetings.map(entry).join('')}
        <button data-new="${d}" data-hour="${['08:00','14:00','19:00'][j]}" aria-label="${title}" title="${title}" class="slot-add">${icon('Plus')}</button></div>`
    }).join('')
    return `<div class="calendar-row ${d===today()?'current':''} ${i>4?'weekend':''}">${dayButton(d,i)}${spanning}${cells}</div>`
  }).join('')
  return `<div class="matrix" style="--cols:${columns.length}"><div class="matrix-head"><div>Thứ / Ngày</div>${head}</div>${rows}</div>`
}
function agenda(events){
  return weekDays().map((date,i)=>{
    const group=events.filter(e=>e.date===date)
    if(!group.length)return ''
    return `<div class="day ${date===today()?'current':''}"><h3>${weekdays[i]}, ${dayLabel(date)}</h3>
      ${date===today()?'<small>Hôm nay</small>':''}<span class="push"></span><span>${group.length} lịch</span>
      <span class="status-label">Trạng thái</span><button class="icon" data-new="${date}" aria-label="Thêm lịch ngày ${display(date)}">${icon('Plus')}</button></div>${group.map(entry).join('')}`
  }).join('')
}
function fitGrid(){
  const matrix=list.querySelector('.matrix')
  if(!matrix)return
  // First keep venues and wrapping. Only tighten rows if the week overflows.
  for(const level of ['roomy','wrap','compact','dense']){
    matrix.dataset.size=level
    if(list.scrollHeight<=list.clientHeight+1)break
  }
}
new ResizeObserver(fitGrid).observe(list)
document.fonts.ready.then(fitGrid)
function renderList(){
  hidePreview()
  const term=indexText($('#query').value)
  const all=weekEvents()
  const events=all.filter(e=>(!focusDate||e.date===focusDate) && (!term ||
    indexText([e.time,display(e.date),meetingTitle(e),statusText(e),e.guests,e.place,e.lead,e.staff,e.prepare,e.chair].join(' ')).includes(term)))
  const full=Boolean(detail||focusDate||term)
  renderNav(all,full)
  $('#total').textContent=`${events.length} lịch`
  const table=!full&&!narrow.matches
  list.className=table?'board':full?'full':'compact'
  $('#tip').textContent=viewing?'Lịch công khai · Bấm vào cuộc họp để xem chi tiết':events.length?(table?'Trỏ vào lịch để xem nhanh · Bấm để chỉnh sửa':'Bấm vào lịch để chỉnh sửa hoặc phân công'):'Tài liệu được xử lý ngay trên máy'
  if(!events.length){
    const day=focusDate?weekdays[weekDays().indexOf(focusDate)]+' '+dayLabel(focusDate):'Tuần này'
    if(viewing&&!term){
      list.innerHTML=`<div class="empty">${$('#art').innerHTML}<h2>${publicMessage||day+' chưa có lịch'}</h2>
        <p>${publicMessage?'Lịch công khai · Đảng ủy xã Hòa Hội':publishedWeeks.length?'Lịch sẽ tự cập nhật khi có thay đổi.':'Chọn Soạn lịch để đăng nhập quản trị và thêm lịch.'}</p>
        <div class="flex">${focusDate?'<button data-action="clear">Cả tuần</button>':''}
        ${publishedWeeks.length?'<button class="primary" data-action="published">Chọn tuần có lịch</button>':''}</div></div>`
      return
    }
    list.innerHTML=`<div class="empty">
      ${term?icon('Search'):$('#art').innerHTML}
      <h2>${term?'Không tìm thấy lịch phù hợp':day+' chưa có lịch'}</h2>
      <p>${term?'Thử từ khóa khác hoặc tìm trong cả tuần.':'Kéo thả giấy mời, công văn Word hoặc PDF vào đây.<br>Ứng dụng tự đọc tiêu đề và thời gian họp.'}</p>
      <div class="flex">${term?'<button data-action="clear">Xóa bộ lọc</button>':`<button class="primary" data-action="import">${icon('Upload')}Chọn tệp</button><button data-new="${focusDate||(monday(today())===start?today():start)}">${icon('Plus')}Thêm lịch</button>`}</div>
      ${term?'':'<small>DOCX, PDF và PDF scan · Tối đa 30 MB mỗi tệp</small>'}</div>`
  }else{
    list.innerHTML=table?grid(events):agenda(events)
    fitGrid()
  }
}
function render(){
  $('#week').textContent='Tuần '+number()
  $('#range').textContent=range()
  renderCalendar()
  renderList()
}
function changeDay(d){
  focusDate=focusDate===d?'':d
  list.scrollTop=0
  render()
}
$('#days').onclick=event=>{
  const b=event.target.closest('[data-date]')
  if(b)changeDay(b.dataset.date)
}
function setMode(full){
  detail=data.detail=full
  if(!full){
    focusDate=''
    $('#query').value=''
    $('#searchBox').classList.remove('expanded')
  }
  list.scrollTop=0
  save()
  render()
}
$('#gridView').onclick=()=>setMode(false)
$('#fullView').onclick=()=>setMode(true)
narrow.onchange=renderList
for(const [id,trigger] of [['picker','chooseDate'],['ocrMenu','ocrOptions']]){
  const panel=$('#'+id)
  const position=()=>{
    const r=$('#'+trigger).getBoundingClientRect()
    panel.style.left=Math.max(8,Math.min(innerWidth-panel.offsetWidth-8,r.left))+'px'
    panel.style.top=Math.min(innerHeight-panel.offsetHeight-6,r.bottom+8)+'px'
  }
  panel.ontoggle=()=>{if(panel.matches(':popover-open'))position()}
  window.addEventListener('resize',()=>{if(panel.matches(':popover-open'))position()})
}

const preview=$('#preview')
let previewTimer
function hidePreview(){
  clearTimeout(previewTimer)
  preview.hidden=true
}
function previewEntry(button){
  hidePreview()
  if(!button || !button.closest('.matrix,.compact'))return
  previewTimer=setTimeout(()=>{
    if(!button.isConnected||modal.open)return
    const e=data.events.find(x=>x.id===button.dataset.id)
    if(!e)return
    preview.innerHTML=`${badge(e)}<b>${e.time?escape(e.time)+' · ':''}${display(e.date)}</b><strong>${escape(meetingTitle(e))}</strong>`+
      [['Địa điểm',e.place],['Chủ trì',e.chair],['Tham dự',e.guests],['Chuẩn bị',e.prepare],['LĐVP',e.lead],['CVVP',e.staff]]
        .filter(([,v])=>v).map(([label,value])=>`<p><b>${label}</b><span>${escape(value)}</span></p>`).join('')
    preview.hidden=false
    const r=button.getBoundingClientRect()
    preview.style.left=Math.max(8,Math.min(innerWidth-preview.offsetWidth-8,r.left+12))+'px'
    const h=preview.offsetHeight
    preview.style.top=Math.max(8,r.bottom+h+10<innerHeight?r.bottom+5:r.top-h-5)+'px'
  },260)
}
list.onpointerover=e=>{
  const b=e.target.closest('.entry')
  if(e.pointerType==='mouse' && b && !b.contains(e.relatedTarget))previewEntry(b)
}
list.onpointerout=e=>{
  const b=e.target.closest('.entry')
  if(b&&!b.contains(e.relatedTarget))hidePreview()
}
list.onfocusin=e=>{if(e.target.matches('.entry:focus-visible'))previewEntry(e.target)}
list.onfocusout=list.onscroll=hidePreview
$('#dates').onclick=e=>{
  const date=e.target.closest('[data-day]')?.dataset.day
  if(date){$('#picker').hidePopover();changeWeek(date,date!==focusDate)}
}
function turnMonth(n){
  const d=local(month)
  d.setMonth(d.getMonth()+n)
  month=iso(d)
  renderCalendar()
}
$('#backMonth').onclick=()=>turnMonth(-1)
$('#nextMonth').onclick=()=>turnMonth(1)
$('#prev').onclick=()=>changeWeek(add(start,-7))
$('#next').onclick=()=>changeWeek(add(start,7))
$('#today').onclick=()=>changeWeek(today())
function search(){
  $('#searchBox').classList.add('expanded')
  $('#query').focus()
}
function stopSearch(){
  $('#query').value=''
  $('#searchBox').classList.remove('expanded')
  $('#query').blur()
  renderList()
}
$('#search').onclick=search
$('#closeSearch').onclick=stopSearch
$('#query').oninput=()=>{list.scrollTop=0;renderList()}
document.addEventListener('keydown',event=>{
  if(document.querySelector('dialog[open]'))return
  if(event.key==='Escape'){
    hidePreview()
    if(document.activeElement===$('#query'))stopSearch()
  }
  if(event.key==='/' && !event.ctrlKey&&!event.metaKey&&!event.target.matches('input,textarea,select')){
    event.preventDefault()
    search()
  }
})
list.onclick=e=>{
  hidePreview()
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.action==='published')return pickPublished()
  if(viewing&&b.dataset.id)return showMeeting(data.events.find(x=>x.id===b.dataset.id))
  if(viewing&&b.dataset.new)return
  if(b.dataset.id)edit(data.events.find(x=>x.id===b.dataset.id))
  if(b.dataset.new)edit({date:b.dataset.new,time:b.dataset.hour})
  if(b.dataset.focus)changeDay(b.dataset.focus)
  if(b.dataset.action==='import')$('#files').click()
  if(b.dataset.action==='clear')changeWeek(start)
}
const modal=$('#modal')
function updateStatusField(select){
  const box=select.closest('fieldset,form')
  const automatic=statusKey({
    date:getDate(box.querySelector('[name=date]').value),
    time:normalizeTime(box.querySelector('[name=time]').value),
    allDay:box.querySelector('[name=allDay]').checked
  })
  const paused=select.value==='postponed'
  for(const option of select.options)option.disabled=option.value!=='postponed'&&option.value!==automatic
  select.value=paused?'postponed':automatic
}
modal.addEventListener('input',({target})=>{
  if(!target.matches('[name=date],[name=time],[name=allDay]'))return
  const select=target.closest('fieldset,form').querySelector('[name=status]')
  if(select)updateStatusField(select)
})
// Meetings have minute precision. Refresh open views even when the week version stays the same.
let statusTimer,displayedDay=today()
function refreshStatuses(){
  clearTimeout(statusTimer)
  if(document.hidden)return
  if(displayedDay!==today()){
    displayedDay=today()
    render()
  }else if($('#query').value.trim())renderList()
  const events=new Map(weekEvents().map(e=>[e.id,e]))
  for(const label of document.querySelectorAll('.event-status')){
    const e=events.get(label.dataset.meeting)
    if(!e)continue
    const key=statusKey(e)
    if(!label.classList.contains(key)){
      label.className='event-status '+key
      label.textContent=statusLabels[key]
    }
  }
  modal.querySelectorAll('[name=status]').forEach(updateStatusField)
  statusTimer=setTimeout(refreshStatuses,60000-Date.now()%60000)
}
document.addEventListener('visibilitychange',refreshStatuses)
window.addEventListener('pageshow',refreshStatuses)
const prepareTimes=setupTimes(modal)
const catalogs=setupCatalogs({data,save,icon,escape,modal,sync:editing?change=>admin.updateCatalog(change):null})
const {choice}=catalogs
const close=()=>modal.close()
modal.addEventListener('close',()=>{if(!modal.open)modal.replaceChildren()})
function dialog(title,content,submit,action,extra='',wide=false){
  modal.classList.toggle('wide',wide)
  modal.classList.toggle('editor',!wide&&content.includes('class="assign"'))
  modal.innerHTML=`<form><div class="flex modalHead"><h2 id="modalTitle">${title}</h2><span class="push"></span><button class="icon cancel" aria-label="Đóng" type="button">${icon('X')}</button></div>
    <div class="body">${content}</div><div class="flex footer">${extra}<span class="push"></span>
    ${action?'<button type="button" class="cancel">Hủy</button>':''}
    <button class="primary" type="submit">${submit}</button></div></form>`
  modal.querySelectorAll('.cancel').forEach(b=>b.onclick=close)
  modal.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    const form=new FormData(e.target)
    if(!wide)for(const input of modal.querySelectorAll('.vn-date'))form.set(input.name,getDate(input.value))
    if(!wide&&form.has('time'))form.set('time',normalizeTime(form.get('time')))
    if(action)action(form,e.submitter)
    else close()
  }
  for(const input of modal.querySelectorAll('.vn-date')){
    const picker=input.parentElement.querySelector('input[type=date]')
    const check=()=>{
      const date=getDate(input.value)
      const ok=!input.value||date>='1900-01-01'&&date<='9999-12-31'&&display(date)===input.value
      input.setCustomValidity(ok?'':'Nhập ngày hợp lệ theo dd/mm/yyyy, ví dụ 25/12/2026.')
      picker.value=ok?date:''
    }
    input.oninput=()=>{
      if(/^\d{8}$/.test(input.value))input.value=input.value.replace(/^(..)(..)(....)$/,'$1/$2/$3')
      check()
    }
    picker.oninput=()=>{
      input.value=display(picker.value)
      input.dispatchEvent(new Event('input',{bubbles:true}))
    }
    input.parentElement.querySelector('button').onclick=()=>picker.showPicker()
    check()
  }
  prepareTimes()
  modal.querySelectorAll('[name=status]').forEach(updateStatusField)
  if(!modal.open)modal.showModal()
  $('.body').scrollTop=0
}
function field(key,label,value='',type='text',required=false){
  if(type==='time')return `<label>${label}<span class="date-box">
    <input class="time24" name="${key}" type="text" inputmode="numeric" maxlength="5" placeholder="HH:mm" autocomplete="off" value="${escape(value)}" required title="00:00 – 23:59">
    <button type="button" class="icon" aria-expanded="false" aria-label="Chọn giờ và phút" title="Chọn giờ và phút">${icon('Clock')}</button>
    </span></label>`
  if(type==='date')return `<label>${label}<span class="date-box">
    <input class="vn-date" name="${key}" type="text" maxlength="10" placeholder="dd/mm/yyyy" autocomplete="off" value="${escape(display(value))}" ${required?'required':''}>
    <input type="date" tabindex="-1" aria-hidden="true" min="1900-01-01" max="9999-12-31">
    <button type="button" class="icon" aria-label="Chọn ngày" title="Chọn ngày">${icon('CalendarDays')}</button>
    </span></label>`
  return `<label>${label}<input name="${key}" type="${type}" value="${escape(value)}" ${required?'required':''}></label>`
}
function basics(e){
  return `<div class="meeting-head">
    <div class="meeting-subject">
      <label>Nội dung công tác<textarea name="title" rows="3" required>${escape(e.title)}</textarea></label>
      <label class="check" title="Hội nghị diễn ra cả sáng và chiều"><input type="checkbox" name="allDay" ${e.allDay?'checked':''}>Cả ngày</label>
    </div>
    <div class="meeting-meta">
      <label>Số công văn<input name="reference" maxlength="96" autocomplete="off" placeholder="Số và ký hiệu" value="${escape(e.reference)}"></label>
      <label>Trạng thái<select name="status" title="Tự động theo giờ họp ở Việt Nam, trừ khi chọn Tạm hoãn">
        ${Object.entries(statusLabels).map(([key,label])=>`<option value="${key}" ${e.status===key?'selected':''}>${label}</option>`).join('')}
      </select></label>
    </div></div>
    <div class="pair">${field('date','Ngày',e.date,'date',true)}${field('time','Giờ bắt đầu',e.time,'time',true)}</div>
    ${choice(e,'place')}
    <details class="assign" ${e.id?'open':''}><summary>Phân công và thành phần tham dự</summary>
      <div class="assign-fields">
        ${choice(e,'chair')}${choice(e,'guests')}${choice(e,'prepare')}
        <div class="pair">${choice(e,'lead')}${choice(e,'staff')}</div>
      </div>
    </details>`
}
function validTitle(box){
  const input=box.querySelector('[name=title]')
  if(input.value.trim())return true
  input.setCustomValidity('Vui lòng nhập nội dung.')
  input.oninput=()=>input.setCustomValidity('')
  input.reportValidity()
  return false
}
async function commit(events,dates,numbers=data.numbers){
  if(editing&&!await admin.sync(events,dates,numbers))return false
  data.events=events
  data.numbers=numbers
  return true
}
function edit(e){
  dialog(e.id?'Chỉnh sửa lịch':'Thêm lịch',basics(e),'Lưu lịch',async form=>{
    if(!validTitle(modal))return
    const event=Object.fromEntries(form)
    event.allDay=form.has('allDay')
    event.title=plain(event.title)
    event.reference=plain(event.reference)
    if(data.events.some(x=>x.id!==e.id && similar(x,event)) && !confirm('Đã có lịch tương tự cùng giờ. Vẫn lưu mục này?'))return
    const entry={...event,id:e.id||crypto.randomUUID()}
    const events=e.id?data.events.map(x=>x.id===e.id?entry:x):[...data.events,entry]
    if(!await commit(events,[event.date,e.date].filter(Boolean)))return
    close()
    if(monday(event.date)===start && (!focusDate || focusDate===event.date)){
      const scroll=list.scrollTop
      save()
      render()
      list.scrollTop=scroll
    }else changeWeek(event.date)
    toast((editing?'Đã lưu lên lịch chung ngày ':'Đã cập nhật lịch ngày ')+display(event.date))
  },e.id?`<button type="button" class="danger" id="delete">${icon('Trash2')}Xóa</button>`:'')
  if(e.id)$('#delete').onclick=async()=>{
    if(!confirm(editing?'Xóa cuộc họp khỏi lịch chung cho mọi người?':'Xóa lịch này khỏi tuần?'))return
    if(!await commit(data.events.filter(x=>x.id!==e.id),[e.date]))return
    save()
    render()
    close()
  }
}
$('#create').onclick=()=>edit({date:focusDate||(monday(today())===start?today():start)})
function weekField(){
  return `<label>Số tuần<input type="number" min="1" max="53" value="${number()}" name="week" required></label>`
}
$('#more').onclick=()=>{
  dialog('Tùy chọn tuần',`<p>${range()} · ${weekEvents().length} lịch</p>${weekField()}
    <p>Thay đổi số tuần trên giao diện và tệp xuất. Ngày công tác vẫn giữ nguyên.</p>`,'Lưu',async form=>{
      if(!await commit(data.events,[start],{...data.numbers,[start]:Number(form.get('week'))}))return
      save()
      render()
      close()
    },'<button type="button" class="danger" id="clearWeek">Xóa lịch tuần</button>')
  $('#clearWeek').onclick=async()=>{
    if(!confirm(`Xóa toàn bộ ${weekEvents().length} lịch từ ${range()} ${editing?'trên lịch chung cho mọi người':'trên máy'}? Hãy xuất Word trước nếu cần giữ bản sao.`))return
    if(!await commit(data.events.filter(e=>monday(e.date)!==start),[start]))return
    changeWeek(start)
    close()
  }
}
$('#export').onclick=()=>{
  const list=weekEvents()
  dialog('Xuất lịch tuần',`<div class="summary">${icon('FileText')}<div><strong>${range()} · ${list.length} lịch</strong><p>Word hoặc PDF · A4 ngang · 9 cột</p></div></div>
    <p>Xuất toàn bộ tuần, kể cả các mục đang ẩn khi lọc. Chỉ lịch tạm hoãn có chữ đỏ trên nền đỏ nhạt. Các lịch khác dùng chữ đen trên nền trắng.</p>
    <div class="pair">${weekField()}${field('issue','Ngày lập lịch',today(),'date')}</div>
    ${field('signer','Họ tên người ký (có thể để trống)')}
    <p>Mẫu Đảng ủy xã Hòa Hội · Phó Chánh Văn phòng</p>`,icon('Download')+'Tải Word',async (form,button)=>{
      const n=Number(form.get('week'))
      const pdf=button?.id==='pdfExport'
      const formEl=modal.querySelector('form')
      let blob
      formEl.inert=true
      modal.oncancel=e=>e.preventDefault()
      try{
        const create=pdf?exportPdf:exportWeek
        blob=await create(list,start,n,form.get('issue'),form.get('signer'))
      }catch(error){
        console.error(error)
        alert('Chưa xuất được tệp. Hãy kiểm tra lại nội dung và thử lại.')
        return
      }finally{
        formEl.inert=false
        modal.oncancel=null
      }
      const link=document.createElement('a')
      link.href=URL.createObjectURL(blob)
      link.download=`Lich-cong-tac-tuan-${n}-${start}.${pdf?'pdf':'docx'}`
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),60000)
      if(!web)data.numbers[start]=n
      save()
      render()
      close()
  })
  modal.querySelector('.footer .primary').insertAdjacentHTML('afterend',`<button type="submit" id="pdfExport">${icon('Download')}Tải PDF</button>`)
}
$('#help').onclick=()=>dialog('Hướng dẫn lập lịch',`<div class="instructions">
  ${web?'<h3>Lịch công khai</h3><p>Mọi người đều xem được lịch đã công bố. Chọn Soạn lịch và đăng nhập quản trị. Khi bấm Lưu, xác nhận nhập hoặc xóa, thay đổi được áp dụng cho mọi người. Chọn Lịch cũ để duyệt bản nháp đã lưu trên máy trước đây. Tệp nguồn chỉ được đọc trên máy.</p>':''}
  <h3>1. Chọn tệp</h3><p>Chọn nhiều tệp cùng lúc bằng Ctrl hoặc Shift, hoặc kéo thả các tệp Word (.docx) và PDF vào trang. Với PDF scan, ứng dụng tự nhận dạng chữ tiếng Việt ngay trên máy. Nếu PDF có lớp chữ bị lỗi, bấm mũi tên cạnh Nhập tệp, chọn “Luôn dùng OCR cho PDF” rồi nhập lại. Nên dùng bản quét rõ, đúng chiều. Với bảng lịch 9 cột, ưu tiên nhập Word.</p>
  <p>Nếu số công văn, ngày hoặc giờ được viết tay, bấm mũi tên cạnh Nhập tệp và chọn <b>PDF có số viết tay</b>. Phần mềm đọc hai lần và hỗ trợ tách chữ số viết bằng bút xanh. Nét dính, mờ hoặc bị dấu mộc che có thể bị đọc sai. Chọn <b>Xem PDF gốc</b> để phóng to và đối chiếu. Tích chọn từng mục cần nhập rồi sửa thông tin trước khi lưu.</p>
  <h3>2. Kiểm tra thông tin</h3><p>Đối chiếu tiêu đề, số công văn, ngày và giờ với văn bản gốc. Nếu Word chưa có số, hãy chọn bản PDF đã đóng dấu hoặc nhập cả hai tệp cùng lúc. Có thể điền hoặc sửa số và ký hiệu trước khi lưu. Phần mềm nhận dạng theo mẫu câu nên có thể bỏ sót hoặc đọc nhầm. Chọn từng mục trong danh sách để xem và sửa. Đánh dấu các mục muốn nhập. Khi khớp ngày, giờ và tiêu đề, mục Bổ sung số CV chỉ điền số còn thiếu vào lịch cũ. Các bản trùng không tạo thêm cuộc họp. Mốc chuẩn bị và mục chưa rõ được bỏ chọn sẵn.</p>
  <h3>3. Hoàn thiện lịch</h3><p>Nhập giờ từ 00:00 đến 23:59 hoặc bấm biểu tượng đồng hồ. Ví dụ, 2 giờ chiều nhập 14:00 hoặc 1400. Bảng tuần chia lịch theo buổi. Trỏ chuột vào một mục để xem nhanh, bấm để sửa. Chọn Danh sách để đọc đầy đủ. Bấm ngày để lọc hoặc bấm số tuần để mở lịch tháng. Dùng nút ba chấm để đổi số tuần hay xóa lịch tuần.</p>
  <p>Lịch mặc định là <b>Sắp diễn ra</b>, tự chuyển sang <b>Đang diễn ra</b> khi đến giờ họp và <b>Đã diễn ra</b> lúc 00:00 ngày hôm sau theo giờ Việt Nam. Hội nghị cả ngày không ghi giờ khai mạc bắt đầu lúc 00:00 ngày họp. Nếu chọn <b>Tạm hoãn</b>, lịch giữ nguyên cho đến khi bạn bỏ hoãn và lưu.</p>
  <p>Nếu hội nghị diễn ra cả sáng và chiều, đánh dấu <b>Cả ngày</b>. Có thể để trống giờ bắt đầu hoặc nhập giờ khai mạc. Word và PDF chỉ ghi hội nghị một lần, thêm “(Cả ngày)” cuối nội dung công tác, sau số công văn nếu có.</p>
  <p>Bấm mũi tên bên phải mỗi ô để chọn từ danh sách hoặc gõ trực tiếp. Mở Phân công và thành phần tham dự để chọn người, đơn vị. Với ô nhiều dòng, bấm lại để bỏ chọn. Vào Danh mục để thêm, sửa hoặc xóa lựa chọn cho các lần sau.</p>
  <h3>4. Xuất lịch</h3><p>Chọn Xuất lịch rồi bấm Tải Word hoặc Tải PDF. Cả hai bản đều giữ 9 cột. Chỉ lịch tạm hoãn có chữ đỏ trên nền đỏ nhạt. Các lịch khác dùng chữ đen trên nền trắng.</p>
  <div class="summary">${icon('LockKeyhole')}<p>${web?'Lịch đã lưu là lịch công khai. Hãy đăng xuất khi dùng xong trên máy chung. Sáu danh mục được đồng bộ giữa các máy đã đăng nhập quản trị.':'Dữ liệu lưu trên máy này. Hãy xuất Word trước khi chuyển máy.'}${seed.length?' Bản nội bộ chứa sẵn lịch mẫu, chỉ dùng trong cơ quan.':''}</p></div></div>`,'Đã hiểu')


const importLabels={
  update:'Bổ sung số CV',existing:'Đã có trong lịch',repeat:'Trùng trong lần nhập',
  ambiguous:'Khớp nhiều lịch',conflict:'Lịch đã có số CV khác',different:'Các tệp khác số CV'
}
function setupOriginal(panel,file){
  let page=1,total=1,controller
  const view=panel.querySelector('.source-view')
  const label=panel.querySelector('span')
  const [back,next,zoom]=panel.querySelectorAll('button')
  function clear(){
    controller?.abort()
    view.replaceChildren()
  }
  async function show(n){
    clear()
    controller=new AbortController()
    const {signal}=controller
    const canvas=document.createElement('canvas')
    label.textContent='Đang mở…'
    back.disabled=next.disabled=zoom.disabled=true
    try{
      total=await previewPDF(file,n,canvas,signal)
      if(signal.aborted)return
      page=n
      view.replaceChildren(canvas)
      view.scrollTo(0,0)
      label.textContent='Trang '+page+' / '+total
      back.disabled=page===1
      next.disabled=page===total
      zoom.disabled=false
    }catch{
      if(!signal.aborted)label.textContent='Không xem được trang này. Hãy mở PDF gốc.'
    }
  }
  panel.ontoggle=()=>panel.open?show(page):clear()
  back.onclick=()=>show(page-1)
  next.onclick=()=>show(page+1)
  zoom.onclick=()=>{zoom.textContent=view.classList.toggle('zoomed')?'Thu nhỏ':'Phóng to'}
  modal.addEventListener('close',clear,{once:true})
}
function review(entries,errors,scans,legacy=false,fileCount=0){
  const plans=legacy?[]:planImports(data.events,entries)
  const checked=[]
  const rows=[]
  const cards=entries.map(({event:e,file,source,checks},i)=>{
    const duplicate=[...data.events,...checked].some(x=>similar(x,e))
    const sameTime=data.events.some(x=>x.date===e.date && x.time===e.time)
    const {kind,target}=plans[i]||{kind:'add'}
    const select=(kind==='update'||kind==='add'&&!duplicate)&&!e.skip&&!entries[i].uncertain
    if(select)checked.push(e)
    const warning=importLabels[kind]||(duplicate?'Có thể trùng lịch':sameTime?'Cùng giờ với lịch khác':'')
    const info=entries[i].uncertain?'Cần đối chiếu':warning||e.note
    rows.push(`<div class="review-line ${kind==='update'?'with-ref':''} ${(target||e).status==='postponed'?'postponed':''}">
      <input type="checkbox" aria-label="Thêm mục ${i+1}" ${select?'checked':''}>
      <button type="button" data-item="${i}"><span>${e.date?escape(display(e.date)):'Thiếu ngày'} · ${escape(e.time||(e.allDay?'Cả ngày':'Thiếu giờ'))}</span>
      ${info?`<small>${escape(info)}</small>`:''}<strong>${escape(meetingTitle(e)||'Thiếu nội dung')}</strong></button></div>`)
    return `<article hidden>
      <label class="check"><input type="checkbox" ${select?'checked':''}>${i+1}. ${escape(e.note||'Lịch công tác')}<span class="review-when">${e.date&&e.time?' · '+escape(e.time)+' ngày '+escape(display(e.date)):''}</span>
      ${warning?`<small>${warning}</small>`:''}</label>
      <div class="file">${icon('FileText')}${escape(file)}</div>
      ${checks?.length?`<div class="scan-check"><b>Cần đối chiếu</b> ${checks.map(escape).join(' ')} Chọn ô bên trên để sửa và nhập mục này.</div>`:''}
      ${source?`<details class="original"><summary>Xem PDF gốc</summary>
        <div class="flex"><button type="button" aria-label="Trang PDF trước" disabled>${icon('ChevronLeft')}</button><span></span>
        <button type="button" aria-label="Trang PDF sau" disabled>${icon('ChevronRight')}</button>
        <button type="button" disabled>Phóng to</button></div><div class="source-view"></div></details>`:''}
      ${e.referenceSource?`<div class="file">Số công văn lấy từ ${escape(e.referenceSource)}</div>`:
        e.missingNumber?`<p class="error missing-number">Thiếu số trước ${escape(e.missingNumber)}. Hãy nhập bản PDF đã đóng dấu hoặc điền số và ký hiệu bên dưới.</p>`:''}
      ${e.evidence?`<blockquote>${escape(e.evidence)}</blockquote>`:''}
      ${kind==='update'?`<div class="ref-update"><b>${escape(target.title)}</b>
        <p>Chỉ bổ sung số công văn vào lịch đã có. Giữ nguyên trạng thái, địa điểm và phân công.</p></div>
        <fieldset><label>Số công văn<input name="reference" maxlength="96" required autocomplete="off" value="${escape(e.reference)}"></label></fieldset>`:
        `${kind==='conflict'?`<p class="error">Giữ nguyên lịch đã có: ${escape(meetingTitle(target))}</p>`:
           kind==='ambiguous'?'<p class="error">Có nhiều cuộc họp trùng khớp. Hãy mở đúng cuộc họp để bổ sung số công văn.</p>':
           kind==='different'?'<p class="error">Chỉ chọn bản có số công văn đúng để lưu.</p>':''}
        <fieldset>${basics(e)}</fieldset>`}</article>`
  }).join('')
  const warnings=errors.map(t=>`<p class="error">${escape(t)}</p>`).join('')
  const transcript=scans.length ? `<details class="transcript"><summary>Văn bản OCR · ${scans.length} trang</summary>${scans.map(s=>
    `<h3>${escape(s.file)} · Trang ${s.page}</h3><pre>${escape(s.text)}</pre>${s.second?`<h3>Lần đọc tăng tương phản</h3><pre>${escape(s.second.text)}</pre>`:''}`).join('')}</details>` : ''
  if(!entries.length)return dialog('Chưa nhập được lịch',warnings,'Đóng')
  dialog(legacy?'Chọn lịch cũ để lưu lên lịch chung':'Kiểm tra lịch nhập'+(fileCount>1?' · '+fileCount+' tệp':''),`<div class="review-layout">
    <div class="review-panel"><label class="check all"><input type="checkbox" id="all">Chọn tất cả (${entries.length})</label>
      <div class="review-rows">${rows.join('')}</div>
    </div>
    <div class="review-right">
      <div class="flex review-nav">
        <span id="step"></span><span class="push"></span>
        <button id="backItem" class="icon" type="button" aria-label="Mục trước">${icon('ChevronLeft')}</button>
        <button id="nextItem" class="icon" type="button" aria-label="Mục sau">${icon('ChevronRight')}</button>
      </div>
      <div class="review-form">${warnings}${cards}${transcript}</div>
    </div></div>`,
    'Thêm vào lịch',async()=>{
      const pending=[],selectedIds=[]
      for(const [i,card] of articles.entries()){
        if(!card.querySelector('input').checked)continue
        const invalid=card.querySelector('fieldset :invalid')
        if(plans[i]?.kind==='update'){
          const input=card.querySelector('[name=reference]')
          if(!input.value.trim()||invalid){showItem(i);input.focus();input.reportValidity();return}
          pending.push({...plans[i].event,reference:plain(input.value)})
          continue
        }
        if(invalid||!card.querySelector('[name=title]').value.trim()){
          showItem(i)
          if(invalid)invalid.reportValidity()
          else validTitle(card)
          return
        }
        const event={}
        for(const t of card.querySelectorAll('[name]')){
          event[t.name]=t.type==='checkbox'?t.checked:t.name==='date'?getDate(t.value):t.name==='time'?normalizeTime(t.value):t.value.trim()
        }
        if(legacy)selectedIds.push(entries[i].event.id)
        pending.push({...event,id:crypto.randomUUID()})
      }
      if(!pending.length)return
      if(!legacy){
        const actions=planImports(data.events,pending.map(event=>({event})))
        if(actions.some(a=>a.kind==='different')){
          alert('Các tệp cùng cuộc họp có số công văn khác nhau. Hãy chỉ chọn bản có số đúng.')
          return
        }
        const {events,dates,added,updated}=mergeImports(data.events,actions)
        if(dates.length&&!await commit(events,dates))return
        close()
        if(dates.length)changeWeek(dates[0])
        const skipped=pending.length-added-updated
        toast([added&&'Đã thêm '+added+' lịch',updated&&'Đã bổ sung '+updated+' số CV',
          skipped&&'Bỏ qua '+skipped+' mục trùng hoặc chưa rõ'].filter(Boolean).join(' · '))
        return
      }
      const duplicates=pending.filter((e,i)=>[...data.events,...pending.slice(0,i)].some(x=>similar(x,e)))
      if(duplicates.length && !confirm(`${duplicates.length} mục có thể trùng lịch. Vẫn thêm các mục này?`))return
      const numbers={...data.numbers}
      for(const e of pending){
        const d=monday(e.date)
        if(!numbers[d]&&drafts.numbers[d])numbers[d]=drafts.numbers[d]
      }
      if(!await commit([...data.events,...pending],pending.map(e=>e.date),numbers))return
      drafts.migrated.push(...selectedIds)
      admin.showLegacy()
      close()
      changeWeek(pending[0].date)
      const weeks=new Set(pending.map(e=>monday(e.date)))
      toast(`Đã thêm ${pending.length} lịch${weeks.size>1?' vào '+weeks.size+' tuần':''}`)
    },'',true)
  const articles=Array.from(modal.querySelectorAll('article'))
  const lines=Array.from(modal.querySelectorAll('.review-line'))
  let current=0
  modal.querySelector('form').noValidate=true
  function showItem(i){
    current=i
    articles.forEach((a,j)=>{
      a.hidden=i!==j
      const panel=a.querySelector('.original')
      if(panel&&a.hidden)panel.open=false
      lines[j].classList.toggle('active',i===j)
    })
    $('#step').textContent=`Mục ${i+1} / ${articles.length}`
    $('#backItem').disabled=i===0
    $('#nextItem').disabled=i===articles.length-1
    $('.review-form').scrollTop=0
    lines[i].scrollIntoView({block:'nearest'})
  }
  $('#backItem').onclick=()=>showItem(current-1)
  $('#nextItem').onclick=()=>showItem(current+1)
  lines.forEach((line,i)=>{
    if(entries[i].source)setupOriginal(articles[i].querySelector('.original'),entries[i].source)
    line.querySelector('button').onclick=()=>showItem(i)
    line.querySelector('input').onchange=event=>{
      articles[i].querySelector('input').checked=event.target.checked
      showItem(i)
      update()
    }
    articles[i].oninput=()=>{
      const value=name=>articles[i].querySelector('[name='+name+']').value
      if(plans[i]?.kind==='update'){
        line.querySelector('strong').textContent=meetingTitle({...plans[i].target,reference:value('reference')})
        return
      }
      const allDay=articles[i].querySelector('[name=allDay]').checked
      line.querySelector('span').textContent=(value('date')||'Thiếu ngày')+' · '+(value('time')||(allDay?'Cả ngày':'Thiếu giờ'))
      articles[i].querySelector('.review-when').textContent=value('date')&&value('time')?' · '+value('time')+' ngày '+value('date'):''
      const hint=articles[i].querySelector('.missing-number')
      if(hint)hint.hidden=!!value('reference').trim()
      line.classList.toggle('postponed',value('status')==='postponed')
      line.querySelector('strong').textContent=meetingTitle({title:value('title'),reference:value('reference'),allDay})||'Thiếu nội dung'
    }
  })
  showItem(Math.max(0,articles.findIndex(a=>a.querySelector('input').checked)))
  const eligible=i=>legacy||!entries[i].uncertain&&!['repeat','existing','ambiguous','conflict'].includes(plans[i].kind)
  $('#all').disabled=!articles.some((a,i)=>eligible(i))
  function update(){
    let count=0,updates=0
    for(const [i,a] of articles.entries()){
      const selected=a.querySelector('input').checked
      lines[i].querySelector('input').checked=selected
      a.querySelector('fieldset').disabled=!selected
      a.classList.toggle('off',!selected)
      if(selected)count++
      if(selected&&plans[i]?.kind==='update')updates++
    }
    const eligibleChecked=articles.filter((a,i)=>eligible(i)&&a.querySelector('input').checked).length
    const allChecked=articles.every((a,i)=>a.querySelector('input').checked||!eligible(i))
    $('#all').indeterminate=eligibleChecked>0&&!allChecked
    $('#all').checked=eligibleChecked>0&&allChecked
    $('.footer .primary').disabled=!count
    $('.footer .primary').textContent=`${editing?'Lưu lên lịch chung':updates?'Lưu thay đổi':'Thêm vào lịch'} (${count})`
  }
  $('#all').onchange=()=>{
    for(const [i,a] of articles.entries())if(eligible(i))a.querySelector('input').checked=$('#all').checked
    update()
  }
  for(const a of articles)a.querySelector('input').onchange=update
  update()
}
async function importFiles(files){
  if(viewing||(editing&&!admin?.ready)||busy||modal.open||$('#catalogManager').open||!files.length)return
  busy=true
  $('#drop').disabled=true
  const entries=[], errors=[],scans=[]
  const reading=$('#reading'),bar=$('#progress')
  const controller=new AbortController()
  const {signal}=controller
  const cancel=()=>{controller.abort();reading.close()}
  $('#stop').onclick=reading.oncancel=cancel
  const forceOCR=$('#forceOCR').checked
  const handwriting=$('#handwriting').checked
  reading.showModal()
  try{
    for(const [index,file] of files.entries()){
      $('#readingFile').textContent=file.name
      $('#status').textContent='Đang mở tệp '+(index+1)+'/'+files.length
      bar.removeAttribute('value')
      const pages=[]
      try{
        const events=await extract(file,{
          signal,forceOCR,handwriting,onScan:s=>pages.push({...s,file:file.name}),
          progress:(n,total,ocr,percent)=>{
            $('#status').textContent=(files.length>1?'Tệp '+(index+1)+'/'+files.length+' · ':'')+(ocr?'Nhận dạng chữ tiếng Việt':'Đọc PDF')+' · Trang '+n+'/'+total
            bar.max=total
            bar.value=n-1+Math.min(.99,percent/100)
          }
        })
        scans.push(...pages)
        const checks=checkScan(events,pages,handwriting)
        const source=/\.pdf$/i.test(file.name)?file:null
        for(const event of events)entries.push({event,file:file.name,source,checks,uncertain:checks.length>0})
      }catch(e){if(!signal.aborted)errors.push(file.name+' — '+e.message)}
      if(signal.aborted)return
    }
    reading.close()
    pairLetterCopies(entries)
    review(entries,errors,scans,false,files.length)
  }finally{
    reading.close()
    $('#readingFile').textContent=''
    reading.oncancel=$('#stop').onclick=null
    busy=false
    $('#drop').disabled=false
  }
}
$('#drop').onclick=()=>$('#files').click()
$('#files').onchange=e=>{
  importFiles([...e.target.files])
  e.target.value=''
}
document.ondragover=e=>{
  if(e.dataTransfer.types.includes('Files')){
    e.preventDefault()
    if(!viewing && (!editing||admin?.ready) && !busy && !modal.open && !$('#catalogManager').open)$('#drag').hidden=false
  }
}
document.ondragleave=e=>{if(!e.relatedTarget)$('#drag').hidden=true}
document.ondrop=e=>{
  e.preventDefault()
  $('#drag').hidden=true
  importFiles([...e.dataTransfer.files])
}
// Public readers never load or write the private draft stored on this device.
const api='https://lich-tuan-ad06580b6e.lichtuan.workers.dev'
let publishedWeeks=[],publicMessage='',activeVersion='',readId=0
let initial=true
const requested=new URLSearchParams(location.search).get('tuan')
const fixedWeek=/^\d{4}-\d\d-\d\d$/.test(requested)&&getDate(display(requested))===requested&&monday(requested)===requested
const publicURL=date=>location.origin+location.pathname+(date?'?tuan='+date:'')
const asTime=ms=>new Date(ms).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Ho_Chi_Minh'})
const asDate=ms=>new Date(ms).toLocaleDateString('en-GB',{timeZone:'Asia/Ho_Chi_Minh'})
async function request(path,options={}){
  const response=await fetch(api+'/'+path,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000),...options})
  if(!response.ok){
    const message={403:'Mã quản trị chưa đúng.',401:'Phiên đăng nhập đã hết hạn.',409:'Lịch đã thay đổi ở máy khác. Hãy tải lại lịch mới trước khi sửa tiếp.',400:'Kiểm tra lại ngày, giờ và nội dung của lịch.',413:'Dung lượng lịch quá lớn.'}
    throw Object.assign(Error(message[response.status]||'Không tải được lịch. Hãy thử lại.'),{status:response.status})
  }
  return response.status===204?null:response.json()
}
function showMeeting(e){
  const fields=[['Địa điểm',e.place],['Chủ trì',e.chair],['Tham dự',e.guests],['Chuẩn bị',e.prepare],['LĐVP',e.lead],['CVVP',e.staff]]
  dialog('Chi tiết lịch',`<div class="meeting">${badge(e)}<b>${e.time?escape(e.time)+' · ':''}${display(e.date)}</b><h2>${escape(meetingTitle(e))}</h2>${fields.filter(([,v])=>v).map(([label,value])=>`<h3>${label}</h3><p>${escape(value)}</p>`).join('')}</div>`,'Đóng')
}
function pickPublished(){
  dialog('Tuần có lịch',`<div id="publishedList">${publishedWeeks.slice().reverse().map(({start:d})=>`<button type="button" data-start="${d}">${display(d)} – ${display(add(d,6))} ${icon('ChevronRight')}</button>`).join('')||'<p>Chưa có lịch chung.</p>'}</div>`,'Đóng')
  $('#publishedList').onclick=e=>{
    const date=e.target.closest('[data-start]')?.dataset.start
    if(date){close();changeWeek(date)}
  }
}
async function refreshPublic(manual=false){
  const id=++readId
  const status=$('#saved')
  if(manual)status.textContent='Đang kiểm tra…'
  try{
    const weeks=await request('weeks')
    if(id!==readId)return
    const listChanged=publishedWeeks.map(w=>w.start).join()!==weeks.map(w=>w.start).join()
    publishedWeeks=weeks
    if(initial&&!fixedWeek&&weeks.length&&!weeks.some(w=>w.start===start)){
      start=(weeks.find(w=>w.start>=start)||weeks.at(-1)).start
      month=start.slice(0,7)+'-01'
    }
    if(weeks.length)initial=false
    const item=weeks.find(w=>w.start===start)
    const version=start+'-'+(item?.version||'empty')
    if(activeVersion!==version){
      const remote=item?await request(start):null
      if(id!==readId)return
      if(modal.open&&($('.meeting')||$('[name=issue]')))close()
      publicMessage=''
      activeVersion=remote?start+'-'+remote.version:version
      data.events=(remote?.events||[]).map(e=>({...e,id:crypto.randomUUID()}))
      data.numbers=remote?{[start]:remote.number}:{}
      render()
    }else if(listChanged)render()
    $('#export').disabled=!item
    status.classList.remove('error')
    status.textContent=item?'Cập nhật '+asTime(item.modified)+' · '+asDate(item.modified):'Chưa có lịch'
    if(manual)toast('Đã kiểm tra lịch mới nhất')
  }catch{
    if(id!==readId)return
    if(!weekEvents().length){publicMessage='Chưa tải được lịch';activeVersion='';renderList()}
    status.classList.add('error')
    status.textContent='Mất kết nối · Đang thử lại'
  }
}
if(web){
  document.body.classList.add('online')
  document.body.classList.toggle('public',viewing)
  $('#mode').hidden=false
  $('#mode').innerHTML=viewing?icon('Pencil')+'Soạn lịch':icon('Globe')+'Xem lịch'
  $('#mode').onclick=()=>{
    if(!viewing){location.assign(publicURL(start));return}
    location.assign(publicURL(publishedWeeks.length?start:null)+'#soan')
  }
  window.addEventListener('hashchange',()=>location.reload())
}
if(web&&fixedWeek){
  start=requested
  month=start.slice(0,7)+'-01'
  if(!viewing){
    history.replaceState(null,'',publicURL()+'#soan')
    save()
  }
}
if(viewing){
  $('#refresh').hidden=$('#published').hidden=false
  $('#refresh').onclick=()=>refreshPublic(true)
  $('#published').onclick=pickPublished
  $('#export').disabled=true
  publicMessage='Đang tải lịch…'
  setInterval(()=>{if(!document.hidden)refreshPublic()},10000)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshPublic()})
  refreshPublic()
}
storageStatus()
render()
if(editing){
  admin=setupAdmin({data,drafts,catalogs,save,request,icon,dialog,modal,render,review,publicURL,week:()=>start})
  admin.start()
}
