import {add,display,meetingTitle,period,statusKey,weekdays} from './schedule.js'

// The fill also identifies the status when the nine-column table is imported.
export const statusStyles={
  upcoming:{color:'1854A1',fill:'E6F1FF'},
  completed:{color:'465567',fill:'EDF0F3'},
  postponed:{color:'B4232B',fill:'FDE2E2'}
}

// The two outputs share the same nine columns. The date and session cells
// span multiple meetings, so only the meeting-specific cells get colored.
export function weekRows(events,start,now=Date.now()){
  const rows=[]
  for(let i=0;i<7;i++){
    const date=add(start,i)
    const daily=events.filter(e=>e.date===date)
    const dayStart=rows.length
    for(const session of ['Sáng','Chiều','Tối']){
      // Print one entry under the morning session, even when it covers both.
      const list=daily.filter(e=>(e.allDay?'Sáng':period(e.time))===session)
      if(!list.length&&(session==='Tối'||i>=5&&session==='Chiều'))continue
      if(!list.length)list.push({})
      for(const [j,e] of list.entries()){
        const values=[rows.length===dayStart?weekdays[i]+'\n'+display(date):'',j?'':session,
          (e.time?e.time.replace(':','g')+'. ':'')+(e.title?meetingTitle(e):''),e.chair,e.guests,e.prepare,e.place,e.lead,e.staff]
        rows.push({values,style:e.title?statusStyles[statusKey(e,now)]:undefined,sessionSpan:j?0:list.length,daySpan:0,
          keep:i>=5||(session!=='Tối'&&daily.length<=5)})
      }
    }
    rows[dayStart].daySpan=rows.length-dayStart
    if(i<5)rows.at(-1).keep=false
  }
  return rows
}
export function headings(start,number,issue){
  const [year,month,day]=issue.split('-')
  return {
    week:`(Lịch tuần thứ ${number} từ ngày ${display(start)} đến ngày ${display(add(start,6))})`,
    issue:issue?`Hòa Hội, ngày ${day} tháng ${month} năm ${year}`:'Hòa Hội, ngày      tháng      năm      '
  }
}
