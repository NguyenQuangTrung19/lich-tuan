import {plain} from './schedule.js'
import {categories,cleanItem,normalize,same} from './catalog-data.js'

const searchKey=s=>normalize(s).normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d')
const lines=s=>s.split(/\r?\n/).filter(x=>x.trim())

export function initializeCatalogs(data){
  data.catalogs??={}
  for(const [key,{defaults,multiple}] of Object.entries(categories)){
    // Migrate once. A deleted option must not reappear on the next reload.
    if(Array.isArray(data.catalogs[key]))continue
    const list=data.catalogs[key]=[...defaults]
    for(const e of data.events){
      const raw=e[key]||''
      for(const item of multiple?lines(raw):[raw]){
        const name=cleanItem(item)
        if(name && name.length<=85 && !list.some(x=>same(x,name)))list.push(name)
      }
    }
  }
  return data.catalogs
}

export function toggleLine(text,value){
  const selected=lines(text)
  const keep=selected.filter(line=>!same(line,value))
  if(keep.length===selected.length)keep.push(value)
  return keep.join('\n')
}

export function setupCatalogs({data,save,icon,escape,modal,sync}){
  const lists=initializeCatalogs(data)
  const manager=document.querySelector('#catalogManager')
  const pop=document.createElement('div')
  pop.id='choices'
  pop.popover='auto'
  pop.setAttribute('role','group')
  let current=null
  let serial=0,refreshManager,refreshList,writing=false

  // Retain list references in open pickers. A remote update must not replace
  // the current form values, search text, or in-progress rename.
  function replace(remote){
    for(const key of Object.keys(categories))lists[key].splice(0,lists[key].length,...remote[key])
    if(manager.open)refreshManager?.()
    if(pop.matches(':popover-open'))refreshList?.()
  }
  function feedback(text,error=false){
    const panel=manager.open?manager:pop
    const line=panel.querySelector('.catalog-feedback')
    if(!line)return
    line.hidden=!text
    line.classList.toggle('error',error)
    line.textContent=text
    if(panel===pop)position()
  }
  async function update(change){
    if(writing)return false
    if(!sync){
      const {key,op,old,name}=change
      const list=lists[key]
      if(op==='add')list.push(name)
      else list.splice(list.indexOf(old),1,...(op==='edit'?[name]:[]))
      save()
      return true
    }
    writing=true
    const panel=manager.open?manager:modal
    panel.inert=true
    panel.oncancel=e=>e.preventDefault()
    feedback('Đang lưu danh mục…')
    try{
      await sync(change)
      feedback(manager.open?'Đã đồng bộ danh mục':'')
      return true
    }catch(e){
      feedback(e.message,true)
      return false
    }finally{
      panel.oncancel=null
      panel.inert=false
      writing=false
    }
  }

  function choice(e,key){
    const {label,multiple}=categories[key]
    const id='pick-'+(++serial)
    const value=escape(e[key])
    const multiline=multiple || /[\r\n]/.test(value)
    const hint=multiple?'Chọn nhiều hoặc nhập từng dòng':'Chọn hoặc nhập'
    const attrs=`id="${id}" name="${key}" autocomplete="off" placeholder="${hint}"`
    return `<div class="choice">
      <label for="${id}">${label}</label>
      <div class="pickbox">
        ${multiline?`<textarea ${attrs} rows="2">${value}</textarea>`:`<input ${attrs} value="${value}">`}
        <button type="button" class="icon open-list" data-pick="${key}" aria-label="Chọn ${label}" aria-expanded="false" aria-controls="choices">${icon('ChevronDown')}</button>
      </div>
    </div>`
  }

  function position(){
    if(!pop.matches(':popover-open') || !current)return
    const rect=current.parentElement.getBoundingClientRect()
    const width=Math.min(innerWidth-24,Math.max(330,rect.width))
    const below=innerHeight-rect.bottom-12,above=rect.top-12
    const up=below<270 && above>below
    pop.style.width=width+'px'
    pop.style.left=Math.max(12,Math.min(innerWidth-width-12,rect.left))+'px'
    pop.style.maxHeight=Math.max(150,Math.min(340,up?above:below))+'px'
    pop.style.top=up?'auto':rect.bottom+5+'px'
    pop.style.bottom=up?innerHeight-rect.top+5+'px':'auto'
  }
  function dismiss(){
    if(pop.matches(':popover-open'))pop.hidePopover()
  }
  pop.addEventListener('beforetoggle',event=>{
    current?.setAttribute('aria-expanded',String(event.newState==='open'))
  })
  window.addEventListener('resize',position)
  modal.addEventListener('close',()=>{
    dismiss()
    current=null
  })
  modal.addEventListener('scroll',e=>{
    if(!e.target.matches('.body,.review-form') || !pop.matches(':popover-open'))return
    const bounds=e.target.getBoundingClientRect()
    const anchor=current.getBoundingClientRect()
    if(anchor.bottom<bounds.top || anchor.top>bounds.bottom)dismiss()
    else position()
  },true)
  let toggling=false
  modal.addEventListener('pointerdown',event=>{
    toggling=pop.matches(':popover-open') && event.target.closest('[data-pick]')===current
  },true)
  modal.addEventListener('click',event=>{
    const button=event.target.closest('[data-pick]')
    if(button && (!toggling || !event.detail))openList(button)
    toggling=false
  })
  modal.addEventListener('keydown',event=>{
    if(event.key==='ArrowDown' && event.target.matches('.pickbox input,.pickbox textarea')){
      if(event.target.tagName==='TEXTAREA' && !event.altKey)return
      event.preventDefault()
      openList(event.target.nextElementSibling)
    }
  })

  function openList(button){
    const key=button.dataset.pick
    const {multiple,label}=categories[key]
    const input=button.previousElementSibling
    const list=lists[key]
    current=button
    // A popover belongs to the active modal but stays outside the event form.
    modal.append(pop)
    pop.setAttribute('aria-label',label)
    pop.innerHTML=`<div class="filter-choices">${icon('Search')}<input type="search" maxlength="512" placeholder="Tìm trong danh sách" aria-label="Tìm ${label}"></div>
      <p class="catalog-feedback" role="status" hidden></p><div class="options"></div>
      <div class="pick-actions flex"><button type="button" class="quiet manage-list">${icon('ListChecks')}Quản lý danh sách</button>
        <span class="push"></span><button type="button" class="quiet done">Xong</button></div>`
    const search=pop.querySelector('input')
    const options=pop.querySelector('.options')
    function render(){
      const term=searchKey(search.value)
      const selected=multiple?lines(input.value):[input.value]
      options.innerHTML=list.map((item,i)=>{
        if(!searchKey(item).includes(term))return ''
        const active=selected.some(x=>same(x,item))
        return `<button type="button" class="option" data-index="${i}" aria-pressed="${active}"><span class="tick ${multiple?'box':''}">${active?icon('Check'):''}</span>${escape(item)}</button>`
      }).join('')||'<p>Không có mục phù hợp.</p>'
      if(cleanItem(term) && !list.some(x=>same(x,search.value)))options.innerHTML+=`<button type="button" class="option add-choice">${icon('Plus')}Thêm “${escape(plain(search.value))}”</button>`
    }
    function apply(){
      dismiss()
      button.focus({preventScroll:true})
    }
    search.oninput=render
    options.onclick=async event=>{
      const b=event.target.closest('button')
      if(!b)return
      if(b.matches('.add-choice')){
        const name=plain(search.value)
        if(!await update({op:'add',key,name}))return
        search.value=''
        b.dataset.index=list.indexOf(name)
      }
      const item=list[b.dataset.index]
      input.value=multiple?toggleLine(input.value,item):item
      input.dispatchEvent(new Event('input',{bubbles:true}))
      if(!multiple)return apply()
      const top=options.scrollTop
      render()
      options.scrollTop=top
      options.querySelector(`[data-index="${b.dataset.index}"]`)?.focus({preventScroll:true})
    }
    pop.onkeydown=event=>{
      const buttons=[...options.querySelectorAll('button')]
      const index=buttons.indexOf(event.target)
      if(event.key==='ArrowDown' || event.key==='ArrowUp'){
        event.preventDefault()
        const next=event.key==='ArrowDown'?Math.min(index+1,buttons.length-1):index-1
        const target=buttons[next]||search
        target.focus()
      }else if(event.target===search && event.key==='Enter'){
        event.preventDefault()
        buttons[0]?.click()
      }
    }
    pop.querySelector('.done').onclick=apply
    pop.querySelector('.manage-list').onclick=()=>{
      dismiss()
      manage(key,button)
    }
    refreshList=()=>{
      const top=options.scrollTop
      render()
      options.scrollTop=top
      position()
    }
    render()
    pop.showPopover()
    position()
    if(!matchMedia('(pointer:coarse)').matches)search.focus({preventScroll:true})
  }

  function manage(key,returnTo){
    manager.innerHTML=`<div class="flex modalHead">
      <h2 id="catalogTitle">Quản lý danh mục</h2><span class="push"></span>
      <button class="icon close-catalog" aria-label="Đóng">${icon('X')}</button></div>
      <div class="catalog-body">
        <label>Danh mục<select id="category">${Object.entries(categories).map(([k,c])=>`<option value="${k}">${c.label}</option>`).join('')}</select></label>
        <form id="itemForm">
          <input id="itemName" maxlength="512" aria-label="Tên lựa chọn" placeholder="Nhập tên mới" required autocomplete="off">
          <button type="submit" class="primary"></button>
          <button type="button" class="icon" id="cancelEdit" aria-label="Hủy sửa">${icon('X')}</button>
        </form>
        <div class="filter-choices">${icon('Search')}<input type="search" id="findItem" aria-label="Tìm lựa chọn" placeholder="Tìm trong danh mục"></div>
        <p class="catalog-feedback" role="status" hidden></p>
        <div id="items"></div>
      </div>
      <div class="flex footer"><p>Thay đổi danh mục không ảnh hưởng đến lịch đã lưu.</p><span class="push"></span><button class="close-catalog">Xong</button></div>`
    const select=manager.querySelector('select')
    const form=manager.querySelector('form')
    const name=form.querySelector('input')
    const cancel=form.querySelector('#cancelEdit')
    const filter=manager.querySelector('#findItem')
    const rows=manager.querySelector('#items')
    let editing=-1,original=null
    select.value=key
    function refresh(){
      const term=searchKey(filter.value)
      rows.innerHTML=lists[key].map((item,i)=>searchKey(item).includes(term)?
        `<div class="catalog-item flex ${i===editing?'editing':''}">
          <span>${escape(item)}</span>
          <button class="icon" data-edit="${i}" aria-label="Sửa ${escape(item)}" title="Sửa">${icon('Pencil')}</button>
          <button class="icon remove" data-remove="${i}" aria-label="Xóa ${escape(item)}" title="Xóa">${icon('Trash2')}</button>
        </div>`:'').join('')||`<p>${term?'Không tìm thấy lựa chọn.':'Chưa có mục nào. Nhập tên mới để thêm.'}</p>`
    }
    function editor(index){
      editing=index
      original=lists[key][index]??null
      name.value=lists[key][index]||''
      name.setCustomValidity('')
      form.querySelector('.primary').innerHTML=index<0?icon('Plus')+'Thêm':icon('Check')+'Lưu'
      cancel.hidden=index<0
      refresh()
      if(index>=0){name.focus();name.select()}
    }
    refreshManager=()=>{
      const top=rows.scrollTop
      if(original!==null){
        editing=lists[key].indexOf(original)
        if(editing<0&&!writing)feedback('Mục này đã thay đổi trên máy khác. Bấm Hủy sửa và kiểm tra lại danh sách.',true)
      }
      refresh()
      rows.scrollTop=top
    }
    select.onchange=()=>{
      feedback('')
      key=select.value
      filter.value=''
      editor(-1)
    }
    cancel.onclick=()=>{feedback('');editor(-1)}
    filter.oninput=refresh
    name.oninput=()=>name.setCustomValidity('')
    form.onsubmit=async event=>{
      event.preventDefault()
      const item=plain(name.value)
      const list=lists[key]
      if(!cleanItem(item) || list.some((x,i)=>i!==editing && same(x,item))){
        name.setCustomValidity(!cleanItem(item)?'Hãy nhập tên lựa chọn.':'Tên này đã có trong danh mục.')
        name.reportValidity()
        return
      }
      if(original!==null&&editing<0)return feedback('Mục này đã thay đổi. Bấm Hủy sửa và kiểm tra lại danh sách.',true)
      if(!await update(original===null?{op:'add',key,name:item}:{op:'edit',key,old:original,name:item}))return
      const index=list.indexOf(item)
      filter.value=''
      editor(-1)
      rows.children[index].scrollIntoView({block:'nearest'})
      name.focus()
    }
    rows.onclick=async event=>{
      const button=event.target.closest('button')
      if(!button)return
      if(button.hasAttribute('data-edit'))return editor(Number(button.dataset.edit))
      const index=Number(button.dataset.remove)
      if(!confirm(`Xóa “${lists[key][index]}” khỏi danh mục? Lịch đã lưu vẫn giữ nguyên.`))return
      if(!await update({op:'remove',key,old:lists[key][index]}))return
      editor(-1)
    }
    manager.querySelectorAll('.close-catalog').forEach(b=>b.onclick=()=>manager.close())
    manager.onclose=()=>{
      if(returnTo?.isConnected && modal.open)openList(returnTo)
    }
    editor(-1)
    manager.showModal()
  }

  document.querySelector('#catalogs').onclick=()=>manage('place')
  return {choice,replace,feedback}
}
