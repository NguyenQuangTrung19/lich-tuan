import {plain} from './schedule.js'

export const categories={
  place:{label:'Địa điểm',defaults:['Hội trường A','Hội trường B','Phòng họp']},
  chair:{label:'Chủ trì',defaults:['Bí thư Đảng ủy xã','Phó Bí thư Thường trực Đảng ủy xã','Chủ tịch UBND xã']},
  guests:{label:'Thành phần tham dự',multiple:true,defaults:['Thường trực Đảng ủy xã','Thường trực HĐND xã','Lãnh đạo UBND xã','Theo giấy mời']},
  prepare:{label:'Cơ quan chuẩn bị',multiple:true,defaults:['Văn phòng Đảng ủy xã','Văn phòng HĐND và UBND xã','Ban Xây dựng Đảng']},
  lead:{label:'Lãnh đạo VP (LĐVP)',multiple:true,defaults:['Chánh Văn phòng','Phó Chánh Văn phòng']},
  staff:{label:'Chuyên viên VP (CVVP)',multiple:true,defaults:['Chuyên viên Văn phòng Đảng ủy xã']}
}

export const normalize=s=>plain(s).normalize('NFC').toLowerCase()
export const cleanItem=s=>plain(s).replace(/^[-•–]\s*/,'').replace(/[;.]$/,'').trim()
const id=s=>normalize(cleanItem(s))
export const same=(a,b)=>id(a)===id(b)
export const catalogKeys=Object.keys(categories)
export const defaults=()=>Object.fromEntries(catalogKeys.map(k=>[k,[...categories[k].defaults]]))
const validName=x=>typeof x==='string'&&x.length<=512&&x===plain(x)&&id(x)!==''
const only=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).every(k=>keys.includes(k))

// Old browsers may still have a copy of a value renamed or deleted elsewhere.
// Remember the names affected by explicit changes, never expose them in reads.
export function changeCatalog(state,change){
  if(!change||typeof change!=='object')return 400
  const {lists,touched}=state
  const {op,key,old,name}=change
  if(op==='merge'){
    if(!only(change,['op','lists'])||!only(change.lists,catalogKeys))return 400
    let changed=false
    for(const [k,local] of Object.entries(change.lists)){
      if(!Array.isArray(local)||local.length>3000||!local.every(validName))return 400
      const known=new Set(touched[k]||[])
      const incoming=new Set(local.map(id))
      const original=new Set(categories[k].defaults.map(id))
      const merged=lists[k].filter(x=>!original.has(id(x))||known.has(id(x))||incoming.has(id(x)))
      const present=new Set(merged.map(id))
      for(const item of local){
        const value=id(item)
        if(!original.has(value)&&!known.has(value)&&!present.has(value)){
          merged.push(item)
          present.add(value)
        }
      }
      if(merged.length>3000)return 413
      if(JSON.stringify(lists[k])!==JSON.stringify(merged))changed=true
      lists[k]=merged
    }
    return changed?200:204
  }
  if(!catalogKeys.includes(key)||!['add','edit','remove'].includes(op))return 400
  const expected=op==='add'?['op','key','name']:op==='remove'?['op','key','old']:['op','key','old','name']
  if(!only(change,expected)||op!=='remove'&&!validName(name)||op!=='add'&&!validName(old))return 400
  const list=lists[key]
  const i=op==='add'?-1:list.indexOf(old)
  if(i<0&&op!=='add')return 409
  if(op!=='remove'&&list.some((x,j)=>j!==i&&same(x,name)))return 409
  const history=new Set(touched[key]||[])
  if(op==='add'){
    if(list.length>=3000)return 413
    list.push(name)
  }else{
    history.add(id(old))
    if(op==='remove')list.splice(i,1)
    else list[i]=name
  }
  if(name)history.add(id(name))
  touched[key]=[...history]
  return 200
}
