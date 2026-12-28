import {pad} from './schedule.js'

// Native time inputs can display AM/PM even when their value is 14:00.
export function normalizeTime(value){
  const raw=value.trim()
  const parts=raw.match(/^(\d{1,2})[:hg](\d{2})$/i)||raw.match(/^(\d{1,2})(\d{2})?$/)
  if(!parts||Number(parts[1])>23||Number(parts[2]||0)>59)return ''
  return pad(parts[1])+':'+(parts[2]||'00')
}

export function setupTimes(modal){
  let anchor
  const picker=document.createElement('div')
  picker.id='timePicker'
  picker.popover='auto'
  picker.setAttribute('role','group')
  picker.setAttribute('aria-label','Chọn giờ và phút')
  const options=(count,format)=>Array.from({length:count},(_,n)=>format(pad(n))).join('')
  picker.innerHTML=`<div class="clock-heading">Giờ <strong></strong></div>
    <div class="hours">${options(24,h=>`<button type="button" data-clock="${h}">${h}</button>`)}</div>
    <div class="clock-footer"><label>Phút <select aria-label="Phút">${options(60,m=>`<option>${m}</option>`)}</select></label>
      <button type="button" class="primary">Xong</button></div>`
  const minute=picker.querySelector('select')
  function position(){
    if(!picker.matches(':popover-open'))return
    const r=anchor.getBoundingClientRect()
    const top=r.bottom+6+picker.offsetHeight<=innerHeight-6?r.bottom+6:r.top-6-picker.offsetHeight
    picker.style.top=Math.max(6,top)+'px'
    picker.style.left=Math.max(6,Math.min(innerWidth-picker.offsetWidth-6,r.right-picker.offsetWidth))+'px'
  }
  function display(time){
    picker.querySelector('strong').textContent=time
    minute.value=time.slice(3)
    for(const b of picker.querySelectorAll('[data-clock]')){
      b.setAttribute('aria-pressed',String(b.dataset.clock===time.slice(0,2)))
    }
  }
  function setTime(h){
    const input=anchor.previousElementSibling
    input.value=h+':'+minute.value
    input.dispatchEvent(new Event('input',{bubbles:true}))
    display(input.value)
  }
  minute.onchange=()=>setTime(picker.querySelector('[aria-pressed=true]').dataset.clock)
  picker.querySelector('.hours').onclick=e=>{
    if(e.target.dataset.clock)setTime(e.target.dataset.clock)
  }
  picker.querySelector('.primary').onclick=()=>{
    setTime(picker.querySelector('[aria-pressed=true]').dataset.clock)
    picker.hidePopover()
    anchor.focus({preventScroll:true})
  }
  picker.onbeforetoggle=e=>anchor?.setAttribute('aria-expanded',String(e.newState==='open'))
  window.addEventListener('resize',position)
  modal.addEventListener('scroll',e=>{
    if(e.target.matches('.body,.review-form'))position()
  },true)
  modal.addEventListener('close',()=>{
    if(picker.matches(':popover-open'))picker.hidePopover()
    anchor=null
  })
  return ()=>{
    for(const input of modal.querySelectorAll('.time24')){
      const allDay=input.closest('fieldset,form').querySelector('[name=allDay]')
      if(allDay){
        const updateRequired=()=>{
          input.required=!allDay.checked
          input.placeholder=allDay.checked?'Tùy chọn':'HH:mm'
        }
        allDay.onchange=updateRequired
        updateRequired()
      }
      const check=()=>{
        const time=normalizeTime(input.value)
        if(time&&/^\d{4}$/.test(input.value))input.value=time
        input.setCustomValidity(input.value&&!time?'Nhập giờ từ 00:00 đến 23:59, ví dụ 14:00.':'')
      }
      input.oninput=check
      input.onblur=()=>{
        const time=normalizeTime(input.value)
        if(time&&time!==input.value){
          input.value=time
          input.dispatchEvent(new Event('input',{bubbles:true}))
        }
      }
      input.onkeydown=e=>{if(e.key==='Enter')input.onblur()}
      check()
      const trigger=input.nextElementSibling
      trigger.onclick=()=>{
        anchor=trigger
        modal.append(picker)
        display(normalizeTime(input.value)||'08:00')
        picker.showPopover()
        position()
        picker.querySelector('[aria-pressed=true]').focus({preventScroll:true})
      }
    }
  }
}
