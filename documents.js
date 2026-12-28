import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate'
import {createScanner,ocrMode} from './ocr.js'
import {repairNumbers} from './scan-numbers.js'
import {headings,statusStyles,weekRows} from './week-output.js'
import {getDate,letterhead,parseLetter,parseRow,plain,simpleTable} from './schedule.js'

const w = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const parts = (node,tag) => Array.from(node.getElementsByTagNameNS(w,tag))
const xml = data => {
  const doc = new DOMParser().parseFromString(strFromU8(data),'application/xml')
  if(doc.querySelector('parsererror')) throw Error('Nội dung Word bị lỗi.')
  return doc
}
function paragraph(p) {
  return parts(p,'t').map(e=>e.textContent).join('')
}
function cells(row) {
  return parts(row,'tc').map(c=>parts(c,'p').map(p=>plain(paragraph(p))).filter(Boolean).join('\n'))
}
function readWord(bytes) {
  const file = unzipSync(bytes,{filter:f=>/^word\/(?:document|header\d+)\.xml$/.test(f.name) && f.originalSize<24*1024*1024})
  if(!file['word/document.xml']) throw Error('Cần file .docx hợp lệ, không khóa và có nội dung dưới 24 MB.')
  const doc = xml(file['word/document.xml'])
  const rows=[]
  for(const t of parts(doc,'tbl')) {
    const source=parts(t,'tr')
    const lines=source.map(cells)
    const header=lines.findIndex(row=>/buổi/iu.test(row[1]) && /nội dung công tác/iu.test(plain(row[2]||'')))
    if(header<0) {
      rows.push(...simpleTable(lines))
      continue
    }
    let date='',session=''
    for(const [index,row] of lines.slice(header+1).entries()) {
      const day=getDate(row[0]||'')
      if(day&&day!==date)session=''
      date=day||date
      session=plain(row[1]||'')||session
      const event=parseRow(row,date,session)
      if(event){
        const contentCell=parts(source[header+1+index],'tc')[2]
        const fill=parts(contentCell,'shd')[0]?.getAttributeNS(w,'fill')?.toUpperCase()
        for(const [status,style] of Object.entries(statusStyles)){
          if(fill===style.fill)event.status=status
        }
        rows.push(event)
      }
    }
  }
  if(rows.length)return rows
  const headers=Object.keys(file).filter(path=>path.startsWith('word/header')).map(path=>xml(file[path]))
  return parseLetter([...headers,doc].flatMap(part=>parts(part,'p').map(paragraph)).join('\n'))
}

function textLines(items) {
  const lines=[]
  for(const item of items.toSorted((a,b)=>b.y-a.y)) {
    let line = lines.at(-1)
    if(!line || line.y-item.y>2.6) {
      line={y:item.y,items:[]}
      lines.push(line)
    }
    line.items.push(item)
  }
  return lines.map(l=>{
    let last=-Infinity, s=''
    for(const item of l.items.sort((a,b)=>a.x-b.x)) {
      s+=(item.x-last>1.6 ? ' ':'')+item.text
      last=item.x+item.width
    }
    return plain(s)
  }).join('\n')
}

// Read printed grids by locating their actual borders. Merged dates and
// sessions can sit several rows below the first meeting of the day.
function borders(length, isBorder) {
  const found=[]
  for(let i=0;i<length;i++) if(isBorder(i) && (!found.length || i-found.at(-1)>5)) found.push(i)
  return found
}
async function readGrid(page,items,state) {
  const view=page.getViewport({scale:2})
  const canvas=document.createElement('canvas')
  const width=canvas.width=Math.ceil(view.width), height=canvas.height=Math.ceil(view.height)
  if(width*height>9000000) return []
  const ctx=canvas.getContext('2d')
  await page.render({canvasContext:ctx,viewport:view}).promise
  const data=ctx.getImageData(0,0,width,height).data
  function rule(x,y,dx,dy,n) {
    let dark=0, streak=0
    for(let k=0;k<n;k++) {
      if(data[((y+k*dy)*width+x+k*dx)*4]<185) dark++
      else dark=0
      streak=Math.max(streak,dark)
    }
    return streak
  }
  const cols=borders(width,x=>rule(x,0,0,1,height)>height*.13)
  if(cols.length!==10) return []
  const rows=borders(height,y=>rule(cols[2]+6,y,1,0,cols[3]-cols[2]-12)>(cols[3]-cols[2])*.86)
  // The same PDF rule can rasterize on adjacent pixels in differently shaded cells.
  const days=rows.filter(y=>[0,-1,1,-2,2].some(dy=>
    rule(cols[0]+5,y+dy,1,0,cols[1]-cols[0]-10)>(cols[1]-cols[0])*.72))
  const points=items.map(p=>({...p,px:p.x*2+Math.min(6,p.width),py:height-p.y*2-6}))
  const field=(c,top,bottom)=>textLines(points.filter(p=>p.px>=cols[c] && p.px<cols[c+1] && p.py>=top && p.py<bottom))
  const result=[]
  for(let i=0;i<rows.length-1;i++) {
    const top=rows[i],bottom=rows[i+1]
    const content=field(2,top,bottom)
    if(!content || /nội dung công tác/iu.test(plain(content)))continue
    const first=days.findLast(y=>y<=top) ?? rows[0]
    const last=days.find(y=>y>top) ?? rows.at(-1)
    const day=getDate(field(0,first,last))
    if(day&&day!==state.date)state.session=''
    state.date=day||state.date
    const cells=Array.from({length:9},(_,c)=>plain(field(c,top,bottom)))
    state.session=cells[1]||state.session
    const event=parseRow(cells,state.date,state.session)
    const offset=((top+3)*width+cols[2]+3)*4
    if(!event)continue
    for(const [status,{fill}] of Object.entries(statusStyles)){
      const rgb=fill.match(/../g).map(hex=>parseInt(hex,16))
      if(rgb.every((v,j)=>Math.abs(data[offset+j]-v)<3))event.status=status
    }
    result.push(event)
  }
  return result
}
// A signed PDF can place just the digits in a separate widget. getTextContent
// omits its appearance. Accept only digits positioned in the issuing-number gap.
export function stampedNumber(list,ops,items,suffix){
  const matches=new Set()
  let rect,number
  for(const [i,op] of list.fnArray.entries()){
    const args=list.argsArray[i]
    if(op===ops.beginAnnotation){
      rect=args[1]
      number=''
    }else if(rect&&op===ops.showText){
      for(const glyph of args[0])if(typeof glyph!=='number')number+=glyph?.unicode||'?'
    }else if(rect&&op===ops.endAnnotation){
      const [x,y,right,top]=rect
      rect=null
      number=number.replace(/\s/g,'')
      if(!/^\d{1,7}$/.test(number))continue
      const row=items.filter(p=>p.y>=y-3&&p.y<=top+2&&p.x<=right+12&&p.x+p.width>=x-35)
      const label=row.find(p=>/số\s*[:：.]?\s*$/iu.test(p.text)&&Math.abs(p.x+p.width-x)<15)
      if(!label)continue
      const line=textLines(items.filter(p=>p.x>=label.x&&Math.abs(p.y-label.y)<3&&p.x<right+180))
      if(letterhead(line).suffix===suffix)matches.add(number+suffix)
    }
  }
  return matches.size===1?[...matches][0]:''
}
async function pdfReference(page,items,text,ops){
  const {reference,suffix}=letterhead(text)
  if(reference||!suffix)return reference
  return stampedNumber(await page.getOperatorList(),ops,items,suffix)
}

let pdfEngine
// Scanners can store pages as JBIG2 or JPEG 2000 instead of ordinary JPEG.
class EmbeddedPDFData {
  async fetch({kind,filename}){
    if(kind==='wasmUrl' && filename==='jbig2.wasm')return decode(JBIG2)
    if(kind==='wasmUrl' && filename==='openjpeg.wasm')return decode(OPENJPEG)
    throw Error('Không có tài nguyên PDF ngoại tuyến cho '+filename)
  }
}
async function openPDF(bytes){
  if(!pdfEngine) {
    pdfEngine=await import('pdfjs-dist/build/pdf.mjs')
    const worker=Uint8Array.fromBase64 ? Uint8Array.fromBase64(PDF_WORKER) : decode(PDF_WORKER)
    pdfEngine.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([worker],{type:'text/javascript'}))
  }
  return pdfEngine.getDocument({data:bytes,useSystemFonts:true,isEvalSupported:false,disableFontFace:true,
    BinaryDataFactory:EmbeddedPDFData,useWorkerFetch:false})
}
// Render the selected original page on demand. No page images enter calendar data.
export async function previewPDF(file,number,canvas,signal){
  const task=await openPDF(new Uint8Array(await file.arrayBuffer()))
  try{
    const doc=await task.promise
    signal.throwIfAborted()
    const page=await doc.getPage(number)
    const base=page.getViewport({scale:1})
    const scale=Math.min(3,Math.sqrt(4000000/(base.width*base.height)),5000/Math.max(base.width,base.height))
    const viewport=page.getViewport({scale})
    canvas.width=Math.ceil(viewport.width)
    canvas.height=Math.ceil(viewport.height)
    signal.throwIfAborted()
    const render=page.render({canvasContext:canvas.getContext('2d'),viewport,background:'white'})
    const cancel=()=>render.cancel()
    signal.addEventListener('abort',cancel,{once:true})
    try{await render.promise}finally{signal.removeEventListener('abort',cancel)}
    return doc.numPages
  }finally{await task.destroy()}
}
async function readPDF(bytes,{signal=new AbortController().signal,forceOCR=false,progress=()=>{},onScan=()=>{}}) {
  const task=await openPDF(bytes)
  const scanner=createScanner(signal)
  try {
    const pdf=await task.promise
    const pages=[], rows=[], state={date:''}
    for(let n=1;n<=pdf.numPages;n++) {
      signal.throwIfAborted()
      progress(n,pdf.numPages,false,0)
      const page=await pdf.getPage(n)
      const content=await page.getTextContent()
      const items=content.items.filter(i=>i.str?.trim()).map(i=>({
        x:i.transform[4],y:i.transform[5],width:i.width,text:i.str.normalize('NFC')
      }))
      let text=textLines(items)
      const reference=await pdfReference(page,items,text,pdfEngine.OPS)
      const grid=/nội dung công tác/iu.test(plain(text)) && /chủ trì/iu.test(plain(text))
      const mode=forceOCR?'scan':grid?'grid':await ocrMode(page,text,pdfEngine.OPS)
      if(mode==='grid'){
        const entries=await readGrid(page,items,state)
        if(!entries.length && /\d{1,2}[gh:]\d{2}/iu.test(text))
          throw Error('Không tách được các cột lịch PDF. Hãy nhập bảng Word gốc.')
        rows.push(...entries)
      }else if(mode!=='text'){
        progress(n,pdf.numPages,true,0)
        const missingNumber=!reference&&/(?:^|\n)\s*số\s*[:：.]/iu.test(text)
        const missingTime=/(?:thời gian|giờ|phút|ngày\s*\d)/iu.test(text)&&parseLetter(text).some(e=>!e.date||!e.time)
        const onlyPen=mode==='verify'&&!missingNumber&&!missingTime
        const scan=await scanner.read(page,value=>progress(n,pdf.numPages,true,value),onlyPen)
        if(scan){
          const changed=new Set()
          const alternative=normalizeScan(scan.second?.text||'',changed)
          const primary=normalizeScan(scan.text,changed)
          // Preserve selectable text on mixed pages and compare both OCR readings with it.
          const layer=mode==='verify'?primary:text
          onScan({...scan,changed:[...changed],alternative,layer,page:n})
          if(mode==='scan')text=primary.trim()?primary:alternative.trim()?alternative:text
        }
      }
      pages.push({text,reference})
      page.cleanup()
    }
    if(!pages.some(p=>p.text.trim())) throw Error('Không nhận dạng được chữ trong PDF. Hãy kiểm tra chiều trang và độ rõ của bản quét.')
    if(rows.length)return rows
    // Join continuations (e.g. a heading on page 1 and times on page 2),
    // but don't use the first invitation's heading for a new invitation.
    const letters=[]
    let section='',issued=''
    for(const {text:page,reference} of pages){
      if(/(?:^|\n)\s*(?:giấy mời|thư mời|thông báo)\s*(?:\n|$)/iu.test(page.slice(0,700))
        && section && parseLetter(section).some(e=>e.time)){
        letters.push(...parseLetter(section,issued))
        section=''
      }
      if(!section)issued=reference||''
      section+=page+'\n'
    }
    return letters.concat(parseLetter(section,issued))
  } finally {
    scanner.dispose()
    await task.destroy()
  }
}

// Restrict common OCR repairs to fixed phrases and numeric time fields.
// The review screen retains the unmodified text for comparison.
export function normalizeScan(text,changed){
  return repairNumbers(text.normalize('NFC'),changed)
    .replace(/gi[ầấà]y m[ởờ]i/giu,'Giấy mời')
    .replace(/hội ngh[ỉi](?!\p{L})/giu,'hội nghị')
    .replace(/trực tuy[ểề]n/giu,'trực tuyến')
    .replace(/t[ôồ]ng kết/giu,'tổng kết')
    .replace(/phòng,\s*ch[ồỗ]ng/giu,'phòng, chống')
    .replace(/chống tham những/giu,'chống tham nhũng')
    .replace(/(,\s*[\p{Ll} ]{2,30})\.\n(?=\p{Ll})/gu,'$1,\n')
    .replace(/(\d{1,2}\s*giờ(?:\s*\d{1,2}\s*phút)?[,.]?)\s*\n(?=\s*(?:thứ|ngày))/giu,'$1 ')
}

export async function extract(file,options={}) {
  if(!/\.(docx|pdf)$/i.test(file.name))throw Error('Chỉ hỗ trợ .docx và .pdf. Với file .doc, hãy lưu lại thành .docx.')
  if(file.size>30*1024*1024)throw Error('File lớn hơn 30 MB. Hãy tách thành các file nhỏ hơn.')
  const bytes=new Uint8Array(await file.arrayBuffer())
  try {
    return /\.pdf$/i.test(file.name) ? await readPDF(bytes,options) : readWord(bytes)
  } catch(e) {
    if(options.signal?.aborted)throw options.signal.reason
    if(e.name==='PasswordException')throw Error('Hãy bỏ mật khẩu PDF trước khi nhập.')
    if(e instanceof Error && /^(PDF|Không|Cần|Nội dung)/.test(e.message))throw e
    console.error(e)
    throw Error('Không đọc được file. Hãy kiểm tra định dạng hoặc lưu lại bản không có mật khẩu.')
  }
}

function decode(data) {
  return Uint8Array.from(atob(data),c=>c.charCodeAt(0))
}
export function exportWeek(events,start,number,issue,signer) {
  const files=unzipSync(decode(TEMPLATE))
  const doc=xml(files['word/document.xml'])
  const text=headings(start,number,issue)
  const slots={'{{week}}':text.week,'{{issue}}':text.issue,'{{signer}}':signer}
  for(const t of parts(doc,'t')) if(Object.hasOwn(slots,t.textContent))t.textContent=slots[t.textContent]
  const table=parts(doc,'tbl')[1]
  const proto=parts(table,'tr').at(-1)
  proto.remove()
  for(const {values,style,daySpan,sessionSpan,keep} of weekRows(events,start)){
    const row=proto.cloneNode(true)
    parts(row,'tc').forEach((cell,c)=>{
      const prop=parts(cell,'tcPr')[0]
      if(c<2){
        const merge=doc.createElementNS(w,'w:vMerge')
        merge.setAttributeNS(w,'w:val',(c===0?daySpan:sessionSpan)?'restart':'continue')
        prop.insertBefore(merge,parts(prop,'tcBorders')[0]||prop.firstChild.nextSibling)
      }else if(style){
        const fill=parts(prop,'shd')[0]
        fill.removeAttributeNS(w,'themeFill')
        fill.setAttributeNS(w,'w:fill',style.fill)
        for(const color of parts(cell,'color')){
          color.removeAttributeNS(w,'themeColor')
          color.setAttributeNS(w,'w:val',style.color)
        }
      }
      const p=parts(cell,'p')[0]
      ;(values[c]||'').split('\n').forEach((line,index)=>{
        const node=index?p.cloneNode(true):p
        parts(node,'t')[0].textContent=line.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'')
        if(index)cell.appendChild(node)
      })
    })
    if(keep)for(const prop of parts(row,'pPr')){
      const style=parts(prop,'pStyle')[0]
      prop.insertBefore(doc.createElementNS(w,'w:keepNext'),style?.nextSibling||null)
    }
    table.appendChild(row)
  }
  files['word/document.xml']=strToU8(new XMLSerializer().serializeToString(doc))
  return new Blob([zipSync(files)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})
}
