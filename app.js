import {createElement, CircleCheck, CircleQuestionMark, Plus, Download, ChevronLeft, ChevronRight, Upload, Search, Ellipsis, X, MapPin, Pencil, Trash2, CalendarDays, TriangleAlert, FileText, Check, Sun, Sunset, Moon, CalendarPlus, LockKeyhole} from 'lucide'
import {add,display,iso,local,monday,order,period,plain,similar,weekdays,weekNumber} from './schedule.js'
import {extract,exportWeek} from './documents.js'
import {setupCatalogs} from './catalogs.js'
import {ChevronDown,ListChecks,Table2,Rows3,FileUp} from 'lucide'

const $=s=>document.querySelector(s)
const icons={Table2,Rows3,FileUp,ChevronDown,ListChecks,CircleCheck,CircleQuestionMark,Plus,Download,ChevronLeft,ChevronRight,Upload,Search,Ellipsis,X,MapPin,Pencil,Trash2,CalendarDays,TriangleAlert,FileText,Check,Sun,Sunset,Moon,CalendarPlus,LockKeyhole}
const icon=name=>createElement(icons[name],{width:18,height:18,'stroke-width':1.8,'aria-hidden':true}).outerHTML
for(const i of document.querySelectorAll('[data-icon]')) i.outerHTML=icon(i.dataset.icon)
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const today=()=>iso(new Date())
const seed=SEED
const key='lich-tuan-hoa-hoi-v1'+(seed.length?'-local':'')
let data,failed=false
try{data=JSON.parse(localStorage.getItem(key))}catch{failed=true}
data??={events:seed.map(e=>({...e,id:crypto.randomUUID()})),numbers:{},start:monday(seed[0]?.date||today())}
let start=data.start, month=start.slice(0,7)+'-01', focusDate='', busy=false, timer
const weekEvents=()=>data.events.filter(e=>e.date>=start && e.date<=add(start,6)).sort(order)
const number=()=>data.numbers[start]||weekNumber(start)
const range=()=>display(start)+' – '+display(add(start,6))
function storageStatus(){
  $('#saved').classList.toggle('error',failed)
  $('#saved').innerHTML=failed?icon('TriangleAlert')+'Chưa lưu được trên máy':icon('CircleCheck')+'Đã lưu trên máy'
}
function save(){
  data.start=start
  try{localStorage.setItem(key,JSON.stringify(data));failed=false}catch{failed=true}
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
}
function renderCalendar(){
  const m=local(month)
  $('#month').textContent=`Tháng ${m.getMonth()+1}, ${m.getFullYear()}`
  const days=new Set(data.events.map(e=>e.date))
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
const dayLabel=d=>display(d).slice(0,5)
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
function entry(e){
  const j=sessions.indexOf(period(e.time))
  return `<button class="entry session${j}" data-id="${escape(e.id)}">
    <span class="time">${e.time}</span>
    <span class="details"><strong>${escape(e.title)}</strong>${e.place?`<small>${icon('MapPin')}${escape(e.place)}</small>`:''}</span>
    <span class="edit">${icon('Pencil')}</span></button>`
}
function dayButton(date,i){
  return `<button class="date-label" data-focus="${date}" title="Xem lịch ${weekdays[i]}" aria-label="Xem ngày ${display(date)}">
    <strong>${weekdays[i]}</strong><span>${dayLabel(date)}</span></button>`
}
function grid(events){
  const columns=events.some(e=>period(e.time)==='Tối')?sessions:sessions.slice(0,2)
  const head=columns.map((session,j)=>`<div class="session${j}">${icon(marks[j])}${session}<span>${events.filter(e=>period(e.time)===session).length}</span></div>`).join('')
  const rows=weekDays().map((d,i)=>{
    const daily=events.filter(e=>e.date===d)
    const cells=columns.map((session,j)=>{
      const meetings=daily.filter(e=>period(e.time)===session)
      const title=`Thêm lịch ${session.toLowerCase()} ${dayLabel(d)}`
      return `<div class="slot session${j} ${meetings.length?'':'vacant'}">
        ${meetings.map(entry).join('')}
        <button data-new="${d}" data-hour="${['08:00','14:00','19:00'][j]}" aria-label="${title}" title="${title}" class="slot-add">${icon('Plus')}</button></div>`
    }).join('')
    return `<div class="calendar-row ${d===today()?'current':''} ${i>4?'weekend':''}">${dayButton(d,i)}${cells}</div>`
  }).join('')
  return `<div class="matrix" style="--cols:${columns.length}"><div class="matrix-head"><div>Thứ / Ngày</div>${head}</div>${rows}</div>`
}
function agenda(events){
  return weekDays().map((date,i)=>{
    const group=events.filter(e=>e.date===date)
    if(!group.length)return ''
    return `<div class="day ${date===today()?'current':''}"><h3>${weekdays[i]}, ${dayLabel(date)}</h3>
      ${date===today()?'<small>Hôm nay</small>':''}<span class="push"></span><span>${group.length} lịch</span>
      <button class="icon" data-new="${date}" aria-label="Thêm lịch ngày ${display(date)}">${icon('Plus')}</button></div>${group.map(entry).join('')}`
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
    indexText([e.time,display(e.date),e.title,e.guests,e.place,e.lead,e.staff,e.prepare,e.chair].join(' ')).includes(term)))
  const full=Boolean(detail||focusDate||term)
  renderNav(all,full)
  $('#total').textContent=`${events.length} lịch`
  const table=!full&&!narrow.matches
  list.className=table?'board':full?'full':'compact'
  $('#tip').textContent=events.length?(table?'Trỏ vào lịch để xem nhanh · Bấm để chỉnh sửa':'Bấm vào lịch để chỉnh sửa hoặc phân công'):'Tài liệu được xử lý ngay trên máy'
  if(!events.length){
    const day=focusDate?weekdays[weekDays().indexOf(focusDate)]+' '+dayLabel(focusDate):'Tuần này'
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
  const end=add(start,6)
  const first=start.slice(0,7)===end.slice(0,7)?start.slice(-2):start.slice(0,4)===end.slice(0,4)?dayLabel(start):display(start)
  $('#range').textContent=first+' – '+display(end)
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
    preview.innerHTML=`<b>${e.time} · ${display(e.date)}</b><strong>${escape(e.title)}</strong>`+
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
  if(b.dataset.id)edit(data.events.find(x=>x.id===b.dataset.id))
  if(b.dataset.new)edit({date:b.dataset.new,time:b.dataset.hour})
  if(b.dataset.focus)changeDay(b.dataset.focus)
  if(b.dataset.action==='import')$('#files').click()
  if(b.dataset.action==='clear')changeWeek(start)
}
const modal=$('#modal')
const choice=setupCatalogs({data,save,icon,escape,modal})
const close=()=>modal.close()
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
    if(action)action(new FormData(e.target))
    else close()
  }
  if(!modal.open)modal.showModal()
  $('.body').scrollTop=0
}
const field=(key,label,value='',type='text',required=false)=>`<label>${label}<input name="${key}" type="${type}" value="${escape(value)}" ${required?'required':''} ${type==='date'?'min="1900-01-01" max="9999-12-31"':''}></label>`
const area=(key,label,value,required=false)=>`<label>${label}<textarea name="${key}" rows="${required?3:2}" ${required?'required':''}>${escape(value)}</textarea></label>`
function basics(e){
  return area('title','Nội dung công tác',e.title,true)+`<div class="pair">${field('date','Ngày',e.date,'date',true)}${field('time','Giờ bắt đầu',e.time,'time',true)}</div>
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
function edit(e){
  dialog(e.id?'Chỉnh sửa lịch':'Thêm lịch',basics(e),'Lưu lịch',form=>{
    if(!validTitle(modal))return
    const event=Object.fromEntries(form)
    event.title=plain(event.title)
    if(data.events.some(x=>x.id!==e.id && similar(x,event)) && !confirm('Đã có lịch tương tự cùng giờ. Vẫn lưu mục này?'))return
    if(e.id)Object.assign(e,event)
    else data.events.push({...event,id:crypto.randomUUID()})
    close()
    if(monday(event.date)===start && (!focusDate || focusDate===event.date)){
      const scroll=list.scrollTop
      save()
      render()
      list.scrollTop=scroll
    }else changeWeek(event.date)
    toast('Đã cập nhật lịch ngày '+display(event.date))
  },e.id?`<button type="button" class="danger" id="delete">${icon('Trash2')}Xóa</button>`:'')
  if(e.id)$('#delete').onclick=()=>{
    if(!confirm('Xóa lịch này khỏi tuần?'))return
    data.events=data.events.filter(x=>x.id!==e.id)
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
    <p>Thay đổi số tuần trên giao diện và tệp xuất. Ngày công tác vẫn giữ nguyên.</p>`,'Lưu',form=>{
      data.numbers[start]=Number(form.get('week'))
      save()
      render()
      close()
    },'<button type="button" class="danger" id="clearWeek">Xóa lịch tuần</button>')
  $('#clearWeek').onclick=()=>{
    if(!confirm(`Xóa toàn bộ ${weekEvents().length} lịch từ ${range()} trên máy? Hãy xuất Word trước nếu cần giữ bản sao.`))return
    data.events=data.events.filter(e=>monday(e.date)!==start)
    changeWeek(start)
    close()
  }
}
$('#export').onclick=()=>{
  const list=weekEvents()
  dialog('Xuất lịch tuần',`<div class="summary">${icon('FileText')}<div><strong>${range()} · ${list.length} lịch</strong><p>Word (.docx) · Khổ A4 ngang · 9 cột</p></div></div>
    <p>Xuất toàn bộ tuần, kể cả các mục đang ẩn khi lọc.</p>
    <div class="pair">${weekField()}${field('issue','Ngày lập lịch',today(),'date')}</div>
    ${field('signer','Họ tên người ký (có thể để trống)')}
    <p>Mẫu Đảng ủy xã Hòa Hội · Phó Chánh Văn phòng</p>`,icon('Download')+'Tải Word',form=>{
      const n=Number(form.get('week'))
      const blob=exportWeek(list,start,n,form.get('issue'),form.get('signer'))
      const link=document.createElement('a')
      link.href=URL.createObjectURL(blob)
      link.download=`Lich-cong-tac-tuan-${n}-${start}.docx`
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),60000)
      data.numbers[start]=n
      save()
      render()
      close()
  })
}
$('#help').onclick=()=>dialog('Hướng dẫn lập lịch',`<div class="instructions">
  <h3>1. Chọn tệp</h3><p>Thả công văn, giấy mời Word (.docx) hoặc PDF vào trang. Với PDF scan, ứng dụng tự nhận dạng chữ tiếng Việt ngay trên máy. Nếu PDF có lớp chữ bị lỗi, bấm mũi tên cạnh Nhập tệp, chọn “Luôn dùng OCR cho PDF” rồi nhập lại. Nên dùng bản quét rõ, đúng chiều. Với bảng lịch 9 cột, ưu tiên nhập Word.</p>
  <h3>2. Kiểm tra thông tin</h3><p>Đối chiếu tiêu đề, ngày và giờ với văn bản gốc. Phần mềm nhận dạng theo mẫu câu nên có thể bỏ sót hoặc đọc nhầm. Chọn từng mục trong danh sách để xem và sửa. Đánh dấu các mục muốn nhập. Mốc chuẩn bị và mục nghi trùng được bỏ chọn sẵn.</p>
  <h3>3. Hoàn thiện lịch</h3><p>Bảng tuần chia lịch theo buổi. Trỏ chuột vào một mục để xem nhanh, bấm để sửa. Chọn Danh sách để đọc đầy đủ. Bấm ngày để lọc hoặc bấm số tuần để mở lịch tháng. Dùng nút ba chấm để đổi số tuần hay xóa lịch tuần.</p>
  <p>Bấm mũi tên bên phải mỗi ô để chọn từ danh sách hoặc gõ trực tiếp. Mở Phân công và thành phần tham dự để chọn người, đơn vị. Với ô nhiều dòng, bấm lại để bỏ chọn. Vào Danh mục để thêm, sửa hoặc xóa lựa chọn cho các lần sau.</p>
  <h3>4. Xuất Word</h3><p>Chọn Xuất Word để tải bảng cả tuần. Để tạo PDF, mở kết quả bằng Word rồi chọn Lưu dưới dạng PDF.</p>
  <div class="summary">${icon('LockKeyhole')}<p>Dữ liệu lưu trong trình duyệt trên máy này. Khi chuyển máy, đổi tên tệp hoặc xóa dữ liệu trình duyệt, hãy xuất Word trước.${seed.length?' Bản nội bộ chứa sẵn lịch mẫu, chỉ dùng trong cơ quan.':''}</p></div></div>`,'Đã hiểu')


function review(entries,errors,scans){
  const checked=[]
  const rows=[]
  const cards=entries.map(({event:e,file},i)=>{
    const duplicate=[...data.events,...checked].some(x=>similar(x,e))
    const sameTime=data.events.some(x=>x.date===e.date && x.time===e.time)
    const select=!duplicate && !e.skip && !entries[i].uncertain
    if(select)checked.push(e)
    const warning=duplicate?'Có thể trùng lịch':sameTime?'Cùng giờ với lịch khác':''
    const info=warning||e.note||(entries[i].uncertain?'OCR chưa rõ':'')
    rows.push(`<div class="review-line">
      <input type="checkbox" aria-label="Thêm mục ${i+1}" ${select?'checked':''}>
      <button type="button" data-item="${i}"><span>${e.date?escape(display(e.date)):'Thiếu ngày'} · ${escape(e.time||'Thiếu giờ')}</span>
      ${info?`<small>${escape(info)}</small>`:''}<strong>${escape(e.title||'Thiếu nội dung')}</strong></button></div>`)
    return `<article hidden>
      <label class="check"><input type="checkbox" ${select?'checked':''}>${i+1}. ${escape(e.note||'Lịch công tác')}${e.date&&e.time?' · '+escape(e.time)+' ngày '+escape(display(e.date)):''}
      ${warning?`<small>${warning}</small>`:''}</label>
      <div class="file">${icon('FileText')}${escape(file)}${entries[i].uncertain?' · OCR chưa rõ, cần đối chiếu':''}</div>
      ${e.evidence?`<blockquote>${escape(e.evidence)}</blockquote>`:''}
      <fieldset>${basics(e)}</fieldset></article>`
  }).join('')
  const warnings=errors.map(t=>`<p class="error">${escape(t)}</p>`).join('')
  const transcript=scans.length ? `<details class="transcript"><summary>Văn bản OCR · ${scans.length} trang</summary>${scans.map(s=>
    `<h3>${escape(s.file)} · Trang ${s.page}</h3><pre>${escape(s.text)}</pre>`).join('')}</details>` : ''
  if(!entries.length)return dialog('Chưa nhập được lịch',warnings,'Đóng')
  dialog('Kiểm tra lịch nhập',`<div class="review-layout">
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
    'Thêm vào lịch',()=>{
      const pending=[]
      for(const [i,card] of articles.entries()){
        if(!card.querySelector('input').checked)continue
        const invalid=card.querySelector('fieldset :invalid')
        if(invalid||!card.querySelector('[name=title]').value.trim()){
          showItem(i)
          if(invalid)invalid.reportValidity()
          else validTitle(card)
          return
        }
        const {note,skip,evidence,...event}=entries[i].event
        for(const t of card.querySelectorAll('[name]'))event[t.name]=t.value.trim()
        pending.push({...event,id:crypto.randomUUID()})
      }
      const duplicates=pending.filter((e,i)=>[...data.events,...pending.slice(0,i)].some(x=>similar(x,e)))
      if(duplicates.length && !confirm(`${duplicates.length} mục có thể trùng lịch. Vẫn thêm các mục này?`))return
      if(!pending.length)return
      data.events.push(...pending)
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
    line.querySelector('button').onclick=()=>showItem(i)
    line.querySelector('input').onchange=event=>{
      articles[i].querySelector('input').checked=event.target.checked
      showItem(i)
      update()
    }
    articles[i].oninput=()=>{
      const value=name=>articles[i].querySelector('[name='+name+']').value
      line.querySelector('span').textContent=(value('date')?display(value('date')):'Thiếu ngày')+' · '+(value('time')||'Thiếu giờ')
      line.querySelector('strong').textContent=value('title')||'Thiếu nội dung'
    }
  })
  showItem(Math.max(0,articles.findIndex(a=>a.querySelector('input').checked)))
  function update(){
    let count=0
    for(const [i,a] of articles.entries()){
      const selected=a.querySelector('input').checked
      lines[i].querySelector('input').checked=selected
      a.querySelector('fieldset').disabled=!selected
      a.classList.toggle('off',!selected)
      if(selected)count++
    }
    $('#all').indeterminate=count>0 && count<articles.length
    $('#all').checked=count===articles.length
    $('.footer .primary').disabled=!count
    $('.footer .primary').textContent=`Thêm vào lịch (${count})`
  }
  $('#all').onchange=()=>{
    for(const a of articles)a.querySelector('input').checked=$('#all').checked
    update()
  }
  for(const a of articles)a.querySelector('input').onchange=update
  update()
}
async function importFiles(files){
  if(busy||modal.open||$('#catalogManager').open||!files.length)return
  busy=true
  $('#drop').disabled=true
  const entries=[], errors=[],scans=[]
  const reading=$('#reading'),bar=$('#progress')
  const controller=new AbortController()
  const {signal}=controller
  const cancel=()=>{controller.abort();reading.close()}
  $('#stop').onclick=reading.oncancel=cancel
  const forceOCR=$('#forceOCR').checked
  reading.showModal()
  try{
    for(const [index,file] of files.entries()){
      $('#readingFile').textContent=file.name
      $('#status').textContent='Đang mở tệp '+(index+1)+'/'+files.length
      bar.removeAttribute('value')
      const pages=[]
      try{
        const events=await extract(file,{
          signal,forceOCR,onScan:s=>pages.push({...s,file:file.name}),
          progress:(n,total,ocr,percent)=>{
            $('#status').textContent=(ocr?'Nhận dạng chữ tiếng Việt':'Đọc PDF')+' · Trang '+n+'/'+total
            bar.max=total
            bar.value=n-1+Math.min(.99,percent/100)
          }
        })
        scans.push(...pages)
        const uncertain=pages.some(p=>p.confidence<65)
        for(const event of events)entries.push({event,file:file.name,uncertain})
      }catch(e){if(!signal.aborted)errors.push(file.name+' — '+e.message)}
      if(signal.aborted)return
    }
    reading.close()
    review(entries,errors,scans)
  }finally{
    reading.close()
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
    if(!busy && !modal.open && !$('#catalogManager').open)$('#drag').hidden=false
  }
}
document.ondragleave=e=>{if(!e.relatedTarget)$('#drag').hidden=true}
document.ondrop=e=>{
  e.preventDefault()
  $('#drag').hidden=true
  importFiles([...e.dataTransfer.files])
}
storageStatus()
render()
