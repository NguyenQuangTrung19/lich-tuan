import pdfMake from 'pdfmake/build/pdfmake.min.js'
import {headings,weekRows} from './week-output.js'

let ready=false
export async function exportPdf(events,start,number,issue,signer){
  if(!ready){
    pdfMake.addVirtualFileSystem({'Tinos.ttf':TINO_REGULAR,'TinosBold.ttf':TINO_BOLD})
    pdfMake.addFonts({Tinos:{normal:'Tinos.ttf',bold:'TinosBold.ttf'}})
    ready=true
  }
  const titles=headings(start,number,issue)
  const labels=['THỨ, NGÀY','BUỔI','NỘI DUNG CÔNG TÁC','CHỦ TRÌ','THÀNH PHẦN THAM DỰ','CƠ QUAN CHUẨN BỊ','ĐỊA ĐIỂM']
  const head=text=>({text,bold:true,alignment:'center',fontSize:9.5})
  const body=[
    [...labels.map(label=>({...head(label),rowSpan:2})),{...head('VĂN PHÒNG'),colSpan:2},{}],
    [...labels.map(()=>({})),head('LĐ VP'),head('CV VP')]
  ]
  for(const row of weekRows(events,start)){
    body.push(row.values.map((text,c)=>{
      const span=c===0?row.daySpan:c===1?row.sessionSpan:1
      if(!span)return {}
      return {text:text||' ',rowSpan:span,alignment:c===2?'left':'center',
        ...(row.style&&c>=2?{color:'#'+row.style.color,fillColor:'#'+row.style.fill}:{})}
    }))
  }
  const dontBreakRows=body.slice(2).every(row=>row.every(({text},c)=>!text||
    (text.length<[100,100,900,260,500,450,360,210,180][c]&&text.split('\n').length<25)))
  const table={
    table:{headerRows:2,keepWithHeaderRows:1,dontBreakRows,widths:['8%','5%','26%','8%','15%','14%','11%','7%','6%'],body},
    layout:{hLineWidth:()=>.55,vLineWidth:()=>.55,paddingLeft:()=>3,paddingRight:()=>3,paddingTop:()=>3,paddingBottom:()=>3}
  }
  const signature={unbreakable:true,margin:[0,12,0,0],stack:[
    {text:titles.issue,alignment:'right',fontSize:11.5,margin:[0,0,25,6]},
    {columns:[
      {width:'60%',stack:[{text:'Nơi nhận:',bold:true},'- Ban Thường vụ Đảng ủy;','- Thường trực Đảng ủy;','- Văn phòng Đảng ủy;','- Văn phòng HĐND và UBND;','- Các Chi, đảng bộ trực thuộc Đảng ủy xã;','- Lưu Văn phòng Đảng ủy.']},
      {width:'40%',alignment:'center',bold:true,fontSize:11.5,stack:['T/L BAN THƯỜNG VỤ','PHÓ CHÁNH VĂN PHÒNG',{text:signer,margin:[0,48,0,0]}]}
    ]}
  ]}
  const doc={
    info:{title:'Lịch công tác tuần '+number},
    pageSize:'A4',pageOrientation:'landscape',pageMargins:[25,22,25,26],
    defaultStyle:{font:'Tinos',fontSize:10,lineHeight:1.0},
    footer:(page,total)=>total>1?{text:page+' / '+total,alignment:'center',fontSize:9}:null,
    content:[
      {columns:[
        {stack:['ĐẢNG BỘ THÀNH PHỐ HỒ CHÍ MINH',{text:'ĐẢNG ỦY XÃ HÒA HỘI',bold:true},'*']},
        {text:'ĐẢNG CỘNG SẢN VIỆT NAM',bold:true,decoration:'underline'}
      ],alignment:'center',fontSize:12},
      {text:'LỊCH CÔNG TÁC CỦA THƯỜNG TRỰC ĐẢNG ỦY',bold:true,fontSize:14,alignment:'center',margin:[0,4,0,2]},
      {text:titles.week,alignment:'center',fontSize:11.5,margin:[0,0,0,10]},
      table,signature
    ]
  }
  return pdfMake.createPdf(doc).getBlob()
}
