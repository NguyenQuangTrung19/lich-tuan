import {plain,splitReference} from './schedule.js'

function identify(event){
  const parts=splitReference(event.title)
  const title=plain(parts.title.normalize('NFC').toLowerCase()
    .replace(/[^\p{L}\d]+/gu,' ').replace(/\btrực tuyến\b/gu,' '))
    .replace(/^(?:tham dự|dự) /u,'')
  return {event,title,reference:plain(event.reference||parts.reference||'')}
}

// Match the subject, never just the time. The calendar may include a
// participation prefix and extra details after the invitation's subject.
function matches(a,b){
  if(!a.title||!b.title)return false
  if(a.title===b.title)return true
  const [short,long]=a.title.length<b.title.length?[a.title,b.title]:[b.title,a.title]
  return short.split(' ').length>=6&&long.startsWith(short+' ')&&
    /^(?:phương hướng|triển khai|tại|theo giấy mời|theo công văn|điểm cầu)(?: |$)/u.test(long.slice(short.length+1))
}

function bucket(index,event){
  const key=event.date+' '+event.time
  if(!index.has(key))index.set(key,[])
  return index.get(key)
}

// Run once for review and again on the edited selection before saving.
// A group with contradictory numbers has no automatic winner.
export function planImports(existing,entries){
  const schedule=new Map(),batch=new Map(),groups=[]
  for(const e of existing)bucket(schedule,e).push(identify(e))
  const actions=entries.map(({event,uncertain})=>{
    const item=identify(event)
    const action={kind:'add',event,reference:item.reference,uncertain}
    if(!event.date||(!event.time&&!event.allDay)||!item.title)return action
    const found=bucket(schedule,event).filter(old=>matches(old,item))
    if(found.length>1)return {...action,kind:'ambiguous'}
    const old=found[0]
    if(old?.reference)return {...action,target:old.event,
      kind:item.reference&&old.reference.toUpperCase()!==item.reference.toUpperCase()?'conflict':'existing'}
    if(old)action.target=old.event
    const slot=bucket(batch,event)
    let group=slot.find(g=>old?g.old===old:!g.old&&matches(g.item,item))
    if(!group){
      group={old,item,actions:[]}
      slot.push(group)
      groups.push(group)
    }
    group.actions.push(action)
    return action
  })
  for(const {old,actions} of groups){
    const numbered=actions.filter(a=>a.reference)
    const candidates=numbered.length?numbered:actions
    const winner=candidates.find(a=>!a.uncertain&&!a.event.skip)||candidates[0]
    const conflict=new Set(numbered.map(a=>a.reference.toUpperCase())).size>1
    for(const a of actions){
      a.kind=conflict?'different':a!==winner?'repeat':old?(a.reference?'update':'existing'):'add'
    }
  }
  return actions
}

export function mergeImports(existing,actions){
  const updates=new Map(),added=[]
  for(const a of actions){
    if(a.kind==='add')added.push(a.event)
    if(a.kind==='update')updates.set(a.target,a.reference)
  }
  const events=existing.map(e=>updates.has(e)?{...e,reference:updates.get(e)}:e)
  return {events:events.concat(added),added:added.length,updated:updates.size,
    dates:actions.filter(a=>a.kind==='update'||a.kind==='add').map(a=>a.event.date)}
}
