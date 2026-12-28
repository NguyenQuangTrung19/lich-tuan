import test from 'node:test'
import assert from 'node:assert/strict'
import worker,{validWeek} from './share-worker.mjs'
import {planImports,mergeImports} from './imports.js'
import {weekRows} from './week-output.js'
import {normalizeTime} from './time-field.js'
import {normalizeScan,stampedNumber} from './documents.js'
import {checkScan} from './scan-numbers.js'
import {initializeCatalogs,toggleLine} from './catalogs.js'

test('Danh mục mới nhận dữ liệu cũ một lần và không phục hồi mục đã xóa',()=>{
  const data={events:[{place:'Hội trường C',guests:'- Tổ 1;\n- Tổ 2',lead:'Đ/c An'}]}
  const lists=initializeCatalogs(data)
  assert.ok(lists.place.includes('Hội trường C'))
  assert.ok(lists.guests.includes('Tổ 1'))
  assert.ok(lists.lead.includes('Đ/c An'))
  lists.place=[]
  assert.deepEqual(initializeCatalogs(data).place,[])
  assert.equal(data.events[0].place,'Hội trường C')
  assert.equal(toggleLine(data.events[0].guests,'Tổ 1'),'- Tổ 2')
  assert.equal(toggleLine('Tổ 1','Tổ 2'),'Tổ 1\nTổ 2')
})
import {add,getDate,letterReference,meetingTitle,pairLetterCopies,statusText,monday,parseLetter,parseRow,period,similar,simpleTable,weekNumber} from './schedule.js'

test('Sửa số 0 bị nhận dạng thành chữ O trong giờ và giữ nguyên tên riêng',()=>{
  const text='GIẦY MỜI\nHội nghị trực tuyển tại xã Hòa Hội\nThời gian: O8 giờ 3O phút,\nngày 22/12/2026'
  const [e]=parseLetter(normalizeScan(text))
  assert.equal(e.title,'Hội nghị trực tuyến tại xã Hòa Hội')
  assert.equal(e.date,'2026-12-22')
  assert.equal(e.time,'08:30')
})

test('Đối chiếu các chữ số OCR, không thay tên hoặc tự sửa ngày không hợp lệ',()=>{
  const changed=new Set()
  const text=normalizeScan('Số: 4 8 9-GM/ĐU\nGiấy mời họp với ông Long\nThời gian: l4 giờ 3O phút ngày O5 tháng O1 năm 2O27',changed)
  const [event]=parseLetter(text)
  assert.equal(event.reference,'489-GM/ĐU')
  assert.equal(event.date,'2027-01-05')
  assert.equal(event.time,'14:30')
  assert.ok(event.title.includes('Long'))
  assert.equal(changed.size,3)
  assert.equal(normalizeScan('Thời gian: O8hOO ngày l5/O3/2O27'),'Thời gian: 08h00 ngày 15/03/2027')
  assert.equal(normalizeScan('Họp tại Hội trường I, ngày 3l/O2/2O27'),'Họp tại Hội trường I, ngày 3l/O2/2O27')
  assert.ok(checkScan([event],[{confidence:98,weakNumbers:['489-GM/ĐU']}]).length)
  assert.ok(checkScan([event],[{confidence:98,penDetected:true}]).length)
  assert.deepEqual(checkScan([event],[{confidence:98,penDetected:false}]),[])
})

test('Chỉ điền số thiếu khi có một kết quả, giữ lại số khác để đối chiếu',()=>{
  const events=parseLetter('Giấy mời họp giao ban\nThời gian: 8 giờ ngày 15/03/2027')
  const page={confidence:95,alternative:'Số: 489-GM/ĐU\nGiấy mời họp giao ban\nThời gian: 9 giờ ngày 16/03/2027'}
  const warnings=checkScan(events,[page]).join(' ')
  assert.equal(events[0].reference,'489-GM/ĐU')
  assert.equal(events[0].time,'08:00')
  assert.equal(events[0].date,'2027-03-15')
  assert.match(warnings,/09:00/)
  assert.match(warnings,/16\/03\/2027/)
  const missing=parseLetter('Giấy mời họp giao ban')
  checkScan(missing,[{...page,layer:'Số: 499-GM/ĐU'}])
  assert.equal(missing[0].reference,'')
  const multiple=parseLetter('Giấy mời họp giao ban\nThời gian: 8 giờ và 14 giờ ngày 15/03/2027')
  checkScan(multiple,[page])
  assert.ok(multiple.every(e=>!e.reference))
})

test('Bảng Word có cột ngày, giờ và nội dung riêng',()=>{
  const list=simpleTable([['Ngày','Giờ họp','Nội dung','Địa điểm'],
    ['23/12/2026','8g00','Họp tháng','A'],['','14:15','Họp quý','B']])
  assert.equal(list.length,2)
  assert.equal(list[1].date,'2026-12-23')
  assert.equal(list[1].time,'14:15')
  assert.equal(list[1].title,'Họp quý')
  assert.equal(list[1].place,'B')
})

test('Tuần bắt đầu thứ Hai, kể cả khi qua năm mới',()=>{
  assert.equal(monday('2026-12-27'),'2026-12-21')
  assert.equal(weekNumber('2026-12-21'),51)
  assert.equal(add('2026-12-28',6),'2027-01-03')
  assert.equal(getDate('ngày 31/02/2027'),'')
  assert.equal(period('18:00'),'Tối')
})
test('Giờ chuẩn bị tách riêng và tiêu đề có thể xuống dòng trong PDF',()=>{
  const [prep,meeting]=parseLetter(`ĐƠN VỊ     ĐẢNG CỘNG SẢN VIỆT NAM
V/v phối hợp kết nối phục vụ
Hội nghị trực tuyến triển khai
kế hoạch đào tạo năm 2030
Kính gửi: các đơn vị
- Kiểm tra kết nối đường truyền: 15 giờ 00 phút, ngày 15 tháng 03
năm 2030.
- Hội nghị chính thức: 09 giờ 15 phút, ngày 16 tháng 03 năm 2030.`)
  assert.equal(prep.skip,true)
  assert.equal(prep.date,'2030-03-15')
  assert.equal(meeting.skip,false)
  assert.equal(meeting.time,'09:15')
  assert.equal(meeting.date,'2030-03-16')
  assert.equal(meeting.title,'Hội nghị trực tuyến triển khai kế hoạch đào tạo năm 2030')
})
test('Khoảng thời gian chỉ tạo một cuộc họp, lấy giờ bắt đầu',()=>{
  const entries=parseLetter(`GIẤY MỜI
Kính mời các đồng chí đến dự Hội nghị tổng kết năm 2026.
Thời gian: Từ 08 giờ 30 phút đến 10 giờ 30 phút ngày 23/12/2026
Địa điểm: Hội trường xã`)
  assert.equal(entries.length,1)
  assert.equal(entries[0].title,'Hội nghị tổng kết năm 2026')
  assert.equal(entries[0].place,'Hội trường xã')
  assert.equal(entries[0].time,'08:30')
  assert.equal(entries[0].date,'2026-12-23')
})
test('Nhiều cách ghi giờ trên giấy mời',()=>{
  for(const time of ['07g30','7h30','07:30','07 giờ 30 phút']){
    const [e]=parseLetter(`Giấy mời họp giao ban\nThời gian: ${time} ngày 21-12-2026`)
    assert.equal(e.title,'Họp giao ban')
    assert.equal(e.time,'07:30')
    assert.equal(e.date,'2026-12-21')
  }
  const [unknown]=parseLetter('Hòa Hội, ngày 15 tháng 12 năm 2026\nGiấy mời\nHọp giao ban')
  assert.equal(unknown.date,'')
  assert.equal(unknown.time,'')
})
test('Không bỏ cuộc họp khác chỉ vì cùng giờ',()=>{
  const e=parseRow(['','','08g00. Tham dự Hội nghị tổng kết hoạt động năm 2026','','','','Hội trường A'],'2026-12-24')
  assert.equal(e.place,'Hội trường A')
  assert.equal(similar(e,{...e,title:'Hội nghị tổng kết hoạt động năm 2026'}),true)
  assert.equal(similar(e,{...e,title:'Hội nghị phổ biến thông tin mới'}),false)
  assert.equal(similar(e,{...e,date:'2026-12-25'}),false)
})

test('Trạng thái theo giờ Việt Nam, kể cả lịch cũ, lịch cả ngày và bản xuất',()=>{
  const date='2027-03-15'
  const start=Date.parse('2027-03-15T01:30:00Z')
  const midnight=Date.parse('2027-03-14T17:00:00Z')
  const e={date,time:'08:30',title:'Hội nghị'}
  assert.equal(statusText({date},start),'Sắp diễn ra')
  const nextDay=Date.parse('2027-03-15T17:00:00Z')
  for(const status of [undefined,'active','upcoming','completed']){
    assert.equal(statusText({...e,status},start-1),'Sắp diễn ra')
    assert.equal(statusText({...e,status},start),'Đang diễn ra')
    assert.equal(statusText({...e,status},nextDay-1),'Đang diễn ra')
    assert.equal(statusText({...e,status},nextDay),'Đã diễn ra')
  }
  assert.equal(statusText({...e,allDay:true},midnight),'Sắp diễn ra')
  const allDay={...e,time:'',allDay:true}
  assert.equal(statusText(allDay,midnight-1),'Sắp diễn ra')
  assert.equal(statusText(allDay,midnight),'Đang diễn ra')
  assert.equal(statusText(allDay,nextDay),'Đã diễn ra')
  assert.equal(statusText({...e,date:'2026-12-31',time:'23:59'},Date.parse('2026-12-31T17:00:00Z')),'Đã diễn ra')
  const paused={...e,status:'postponed'}
  for(const now of [start-1,start,start+86400000])assert.equal(statusText(paused,now),'Tạm hoãn')
  const events=['upcoming','active','completed','postponed'].map(status=>({...e,status}))
  const rows=weekRows(events,date).filter(r=>r.values[2])
  assert.deepEqual(rows.map(r=>r.style),[undefined,undefined,undefined,{color:'B4232B',fill:'FDE2E2'}])
})

test('Hội nghị cả ngày chỉ in một lần và giữ giờ khai mạc nếu có',()=>{
  const date='2027-03-15'
  for(const time of ['','08:30']){
    const e={date,time,title:'Hội nghị tổng kết',reference:'GM số 489-GM/ĐU',allDay:true}
    const rows=weekRows([e],date).filter(r=>r.values[2])
    assert.equal(rows.length,1)
    const {values}=rows[0]
    assert.equal(values.length,9)
    assert.equal(values[1],'Sáng')
    assert.equal(values[2],(time?'08g30. ':'')+'Hội nghị tổng kết (Theo GM số 489-GM/ĐU) (Cả ngày)')
    const parsed=parseRow(values,date)
    assert.equal(parsed.time,time)
    assert.equal(parsed.allDay,true)
    assert.equal(parsed.reference,e.reference)
    assert.equal(meetingTitle({...e,title:meetingTitle(e)}),meetingTitle(e))
    assert.equal(planImports([e],[{event:parsed}])[0].kind,'existing')
  }
})

test('Chỉ nhận dữ liệu lịch trong đúng tuần, loại tệp và nội dung OCR',()=>{
  const day='2027-03-15'
  const meeting={date:day,time:'14:30',title:'Họp giao ban',chair:'A'}
  const accepts=entry=>validWeek(day,{number:11,events:[entry]})
  assert.equal(accepts(meeting),true)
  assert.equal(accepts({...meeting,time:'',allDay:true}),true)
  assert.equal(accepts({...meeting,time:'',allDay:false}),false)
  assert.equal(accepts({...meeting,allDay:'false'}),false)
  assert.equal(accepts({...meeting,status:'postponed',reference:'3861-CV/BNCTU'}),true)
  assert.equal(accepts({...meeting,status:'active'}),true)
  assert.equal(accepts({...meeting,status:'upcoming'}),true)
  assert.equal(accepts({...meeting,status:'completed'}),true)
  assert.equal(accepts({...meeting,status:'other'}),false)
  assert.equal(accepts({...meeting,reference:'a'.repeat(97)}),false)
  for(const item of [{file:'invitation.pdf'},{evidence:'OCR'},{date:'2027-03-22'},{date:'2027-02-31'},{time:'24:30'},{title:' '}])
    assert.equal(accepts({...meeting,...item}),false)
  assert.equal(validWeek(day,{number:11,events:[meeting],transcript:[]}),false)
})

test('Khách có thể xem, không được phép đăng hoặc gỡ lịch',async()=>{
  for(const method of ['PUT','DELETE']){
    const req=new Request('https://example.org/2027-03-15',{method})
    assert.equal((await worker.fetch(req,{})).status,403)
  }
  const response=await worker.fetch(new Request('https://example.org/weeks'),{DB:{prepare:()=>({all:()=>({results:[]})})}})
  assert.equal(response.status,200)
  assert.deepEqual(await response.json(),[])
})
test('Nhập và hiển thị giờ 24 tiếng từ 00:00 đến 23:59',()=>{
  for(let hour=0;hour<24;hour++)for(let minute=0;minute<60;minute++){
    const time=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')
    assert.equal(normalizeTime(time),time)
    assert.equal(normalizeTime(time.replace(':','')),time)
  }
  for(const invalid of ['24:00','0060','14:75','-1','25','9:8','9999'])assert.equal(normalizeTime(invalid),'')
  assert.equal(normalizeTime('14'),'14:00')
  assert.equal(normalizeTime('2:00'),'02:00')
})

test('Đọc giờ chiều trong giấy mời và cột buổi của bảng lịch',()=>{
  const samples={'2:00 PM':'14:00','2:00pm':'14:00','2 giờ chiều':'14:00','Chiều: 2h00':'14:00',
    '2 giờ 15 phút buổi chiều':'14:15','2:00':'02:00','02:00 sáng':'02:00','12:00 AM':'00:00',
    '12:00 PM':'12:00','14:00':'14:00','0g00':'00:00','11:59 PM':'23:59'}
  for(const [input,time] of Object.entries(samples)){
    assert.equal(parseLetter('Thời gian: '+input+' ngày 21/12/2026')[0].time,time,input)
  }
  const row=parseRow(['','Chiều','2:00. Họp giao ban'],'2026-12-21')
  assert.equal(row.time,'14:00')
  assert.equal(row.title,'Họp giao ban')
  const table=simpleTable([['Ngày','Buổi','Giờ','Nội dung'],['21/12/2026','Chiều','02:00','Họp'],['','','3:15','Họp tiếp']])
  assert.deepEqual(table.map(e=>e.time),['14:00','15:15'])
})

test('Đọc số và ký hiệu của văn bản đang nhập, bỏ qua các văn bản được viện dẫn',()=>{
  const invite='GIẤY MỜI\nHọp giao ban\nKính gửi: các đơn vị\nTheo Công văn\nsố 14-CV/ĐU\nThời gian: 14 giờ ngày 14/03/2027'
  const [e]=parseLetter('Số: 3861-CV/BNCTU\n'+invite)
  assert.equal(e.reference,'3861-CV/BNCTU')
  assert.equal(statusText(e,Date.parse('2027-03-14T06:59:59Z')),'Sắp diễn ra')
  assert.equal(meetingTitle(e),'Họp giao ban (Theo 3861-CV/BNCTU)')
  assert.equal(meetingTitle({...e,title:meetingTitle(e)}),meetingTitle(e))
  assert.equal(parseLetter('Số       -CV/BNCTU\n'+invite)[0].reference,'')
  assert.equal(letterReference('Số: 52/GM-UBND'), '52/GM-UBND')
  assert.equal(letterReference('Sô: O2 – CV / ĐU'), '02-CV/ĐU')
  const row=parseRow(['','Sáng','08g00. Họp giao ban (Theo 3861-\nCV/BNCTU)'],'2027-03-14')
  assert.equal(row.reference,e.reference)
  assert.equal(row.title,e.title)
  assert.equal(simpleTable([['Ngày','Giờ họp','Nội dung','Số công văn'],
    ['23/12/2026','8g00','Họp tháng','13-CV/ĐU']])[0].reference,'13-CV/ĐU')
})

test('PDF ký số lấy chữ số trong ô số công văn, không lấy ngày hoặc ô ký khác',()=>{
  const ops={beginAnnotation:1,showText:2,endAnnotation:3}
  const items=[{x:50,y:700,width:14,text:'Số'},{x:92,y:700,width:70,text:'-CV/ĐU'}]
  const annotation=(x,y,n)=>[[null,[x,y,x+32,y+17]],[[...n].map(unicode=>({unicode}))],[]]
  const read=(...fields)=>stampedNumber({fnArray:fields.flatMap(()=>[1,2,3]),argsArray:fields.flat()},ops,items,'-CV/ĐU')
  const date=annotation(410,699,'21')
  const elsewhere=annotation(64,570,'2026')
  const stamp=annotation(64,699,'0123')
  assert.equal(read(date,elsewhere),'')
  assert.equal(read(date,stamp,elsewhere),'0123-CV/ĐU')
  assert.equal(read(stamp,annotation(64,699,'124')),'')
  const [e]=parseLetter('Số 012FCV/ĐU\nHọp giao ban\nThời gian: 8g00 ngày 02/03/2027',read(stamp))
  assert.equal(e.reference,'0123-CV/ĐU')
})

test('Ghép bản thiếu số với đúng bản có số trong cùng lượt nhập',()=>{
  const copy=(number,file='ban.pdf')=>({file,event:parseLetter('Số '+number+'-CV/ĐU\nHọp giao ban\nThời gian: 8g00 ngày 02/03/2027')[0]})
  const draft=copy('','ban.docx')
  const other=copy('57')
  other.event.date='2027-03-03'
  pairLetterCopies([draft,other,copy('15'),copy('16')])
  assert.equal(draft.event.reference,'')
  pairLetterCopies([draft,other,copy('15')])
  assert.equal(draft.event.reference,'15-CV/ĐU')
  assert.equal(draft.event.referenceSource,'ban.pdf')
})

test('Nhập lại cập nhật duy nhất số văn bản và giữ các trường đã soạn',()=>{
  const e={date:'2027-03-15',time:'08:00',title:'Hội nghị trực tuyến đánh giá công tác năm 2026',reference:'02-CV/ĐU'}
  const old={...e,id:'old',reference:'',title:'Tham dự Hội nghị đánh giá công tác năm 2026; phương hướng năm 2027',
    place:'Hội trường A',status:'postponed',chair:'A',guests:'B',prepare:'C',lead:'D',staff:'E'}
  const other={...old,id:'other',title:'Hội nghị đánh giá công tác năm 2025'}
  const incoming={...e,title:'Họp triển khai văn bản'}
  const current=[old,other]
  const plan=planImports(current,[e,e,incoming,incoming].map(event=>({event})))
  assert.deepEqual(plan.map(a=>a.kind),['update','repeat','add','repeat'])
  const result=mergeImports(current,plan)
  assert.deepEqual(result.events,[{...old,reference:e.reference},other,incoming])
  assert.deepEqual([result.updated,result.added],[1,1])
  assert.equal(old.reference,'')
  const again=planImports(result.events,[{event:e},{event:incoming}])
  assert.deepEqual(mergeImports(result.events,again).dates,[])
})

test('Không tự ghi đè số cũ, không chọn tùy ý giữa các kết quả trùng hoặc mâu thuẫn',()=>{
  const old={date:'2027-01-04',time:'08:00',title:'Họp giao ban'}
  const e={...old,reference:'03-CV/ĐU'}
  const x={...e,reference:'04-CV/ĐU'}
  const planned=(events,items)=>planImports(events,items.map(event=>({event}))).map(a=>a.kind)
  assert.deepEqual(planned([old,old],[e]),['ambiguous'])
  assert.deepEqual(planned([x],[e]),['conflict'])
  assert.deepEqual(planned([old],[x,e]),['different','different'])
  assert.deepEqual(planned([old],[{...e,time:'09:00'},{...e,date:'2027-01-05'}]),['add','add'])
  assert.deepEqual(planned([],[old,e]),['repeat','add'])
  assert.deepEqual(planned([{...old,title:'Họp giao ban (Theo 03-CV/ĐU)'}],[e]),['existing'])
})
