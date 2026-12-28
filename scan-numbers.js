import {display,getDate,letterhead,parseLetter} from './schedule.js'

// Only repair digit-like characters inside a recognizable numeric field.
const digits=s=>s.replace(/[ \t]/g,'').replace(/[oO]/g,'0').replace(/[Il|]/g,'1')
export function repairNumbers(text,changed=new Set()){
  function fix(value,field){
    const result=digits(value)
    if(result!==value)changed.add(field)
    return result
  }
  return text
    .replace(/((?:^|\n|[|*])\s*(?:số|sô|so|s0)\s*[:：.]?[ \t]*)([\dOoIl|](?:[ \t]?[\dOoIl|]){0,6})(?=[ \t]*(?:[-–—][ \t]*\p{L}|\/))/giu,
      (raw,prefix,n)=>/\d/.test(n)?prefix+fix(n,'Số công văn'):raw)
    .replace(/(?<![\p{L}\d/])([\dOoIl|]{1,2})(\s*(?:[./-]|tháng)\s*)([\dOoIl|]{1,2})(\s*(?:[./-]|năm)\s*)([\dOoIl|]{4})(?![\p{L}\d])/giu,
      (raw,d,sep,m,sep2,y)=>{
        const date=digits(d)+'/'+digits(m)+'/'+digits(y)
        if(!/\d/.test(raw)||!getDate(date))return raw
        return fix(d,'Ngày')+sep+fix(m,'Ngày')+sep2+fix(y,'Ngày')
      })
    .replace(/(?<![\p{L}\d/])([\dOoIl|]{1,2})([ \t]*(?:giờ|[hHgG:：])[ \t]*)([\dOoIl|]{1,2})?(?![\p{L}\d])/gu,
      (raw,h,sep,m='')=>{
        if(!/\d/.test(h+m)||Number(digits(h))>23||Number(digits(m))>59)return raw
        return fix(h,'Giờ họp')+sep.replace('：',':')+fix(m,'Giờ họp')
      })
}

// Never transfer a number between separate invitations or infer a meeting
// date from the issue date. Only supplement a single unambiguous event.
export function checkScan(events,pages,handwriting){
  const warnings=new Set()
  if(!pages.length)return []
  if(handwriting)warnings.add('Kiểm tra số công văn, ngày và giờ viết tay trên PDF gốc.')
  for(const page of pages){
    if(page.confidence<65)warnings.add('Trang '+page.page+' có nhiều chữ khó đọc.')
    if(page.changed?.length)warnings.add('Máy đã sửa ký tự dễ nhầm ở mục '+page.changed.join(', ')+'.')
    for(const word of page.weakNumbers||[]){
      const raw=word.replace(/^[^\d]+|[^\d]+$/g,'')
      if(!raw)continue
      for(const event of events){
        if(event.reference?.includes(raw))warnings.add('Kiểm tra lại số công văn.')
        if(event.evidence?.includes(raw))warnings.add('Kiểm tra lại ngày và giờ họp.')
      }
    }
  }
  if(!handwriting||events.length!==1||pages.length!==1)return [...warnings]
  const event=events[0]
  const page=pages[0]
  const readings=[page.alternative,page.layer].filter(Boolean)
  const candidates={reference:new Set(),date:new Set(),time:new Set()}
  for(const text of readings){
    const {reference}=letterhead(text)
    if(reference)candidates.reference.add(reference)
    const meetings=parseLetter(text).filter(e=>!e.skip&&e.time)
    if(meetings.length!==1||event.skip)continue
    const [other]=meetings
    if(other.date)candidates.date.add(other.date)
    candidates.time.add(other.time)
  }
  for(const [key,label] of Object.entries({reference:'Số công văn',date:'Ngày họp',time:'Giờ họp'})){
    const options=[...candidates[key]].filter(v=>v!==event[key])
    if(!options.length)continue
    if(!event[key]&&options.length===1){
      event[key]=options[0]
      if(key==='reference')delete event.missingNumber
      warnings.add(label+' được bổ sung từ lần đọc khác, cần kiểm tra.')
    }else{
      const values=options.map(v=>key==='date'?display(v):v)
      warnings.add(label+' có kết quả khác là '+values.join(' hoặc ')+'.')
    }
  }
  return [...warnings]
}
