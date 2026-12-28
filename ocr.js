import {penNumbers} from './pen-digits.js'

// A document can contain both text and scanned pages. A page number or a
// signature overlay alone should not suppress recognition of the image.
export async function needsOCR(page,text,ops){
  const letters=text.match(/\p{L}/gu)?.length||0
  if(!letters || (text.match(/\uFFFD/g)?.length||0)>letters/4)return true
  if(letters>180)return false
  const list=await page.getOperatorList()
  return list.fnArray.some((op,i)=>{
    const args=list.argsArray[i]
    if(op===ops.paintImageXObject)return args[1]*args[2]>160000
    if(op===ops.paintInlineImageXObject)return args[0].width*args[0].height>160000
    return false
  })
}

// Give the layout reader a second image with recognized blue numerals
// typeset in their original positions. The first image and preview stay intact.
function clarifyNumbers(contrast,mask,width,height){
  const tile=document.createElement('canvas')
  const ctx=tile.getContext('2d',{willReadFrequently:true})
  for(const box of penNumbers(mask,width,height)){
    tile.width=box.width
    tile.height=box.height
    ctx.fillStyle='white'
    ctx.fillRect(0,0,tile.width,tile.height)
    ctx.fillStyle='black'
    ctx.font=Math.round(tile.height*1.25)+'px Arial'
    ctx.textAlign='center'
    ctx.fillText(box.text,tile.width/2,tile.height-1,tile.width)
    const data=ctx.getImageData(0,0,tile.width,tile.height).data
    for(let i=0;i<tile.height;i++)for(let j=0;j<tile.width;j++){
      contrast[(box.top+i)*width+box.left+j]=data[4*(i*tile.width+j)]
    }
  }
}
async function raster(page,signal,enhance){
  const base=page.getViewport({scale:1})
  const scale=Math.min(3.2,Math.sqrt(6500000/(base.width*base.height)),6000/Math.max(base.width,base.height))
  const viewport=page.getViewport({scale})
  const canvas=document.createElement('canvas')
  const width=canvas.width=Math.ceil(viewport.width)
  const height=canvas.height=Math.ceil(viewport.height)
  const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
  const render=page.render({canvasContext:ctx,viewport,background:'white'})
  const cancel=()=>render.cancel()
  signal.addEventListener('abort',cancel,{once:true})
  try{
    await render.promise
    signal.throwIfAborted()
    const rgba=ctx.getImageData(0,0,width,height).data
    const pixels=new Uint8Array(width*height)
    const contrast=enhance?new Uint8Array(pixels.length):null
    const blue=enhance?new Uint8Array(pixels.length):null
    let ink=0
    for(let i=0,j=0;i<pixels.length;i++,j+=4){
      const gray=(77*rgba[j]+150*rgba[j+1]+29*rgba[j+2])>>8
      pixels[i]=gray
      if(contrast){
        // Darken pale blue pen strokes without replacing the unmodified first pass.
        const inkLevel=Math.min(gray,rgba[j],rgba[j+1])
        contrast[i]=Math.max(0,255-2*(255-inkLevel))
        if(rgba[j+2]-Math.max(rgba[j],rgba[j+1])>26)blue[i]=1
      }
      if(gray<200)ink++
    }
    if(ink<100)return null
    if(enhance)clarifyNumbers(contrast,blue,width,height)
    return {pixels,contrast,width,height,dpi:Math.max(70,Math.round(72*scale))}
  }finally{
    signal.removeEventListener('abort',cancel)
    canvas.width=canvas.height=0
  }
}

// One isolated worker per PDF. Reuse its language data for all pages, then
// release its WASM heap and in-memory filesystem, including on cancellation.
export function createScanner(signal){
  let worker
  function dispose(){worker?.terminate()}
  async function read(page,onProgress,enhance=false){
    signal.throwIfAborted()
    const image=await raster(page,signal,enhance)
    if(!image)return {text:'',confidence:0}
    if(!worker){
      const src=document.querySelector('#ocr-code').textContent
      const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}))
      try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
    }
    return new Promise((resolve,reject)=>{
      const fail=()=>finish(null,Error('Không nhận dạng được trang '+page.pageNumber+'. Hãy thử bản quét rõ hơn hoặc tách nhỏ PDF.'))
      const cancel=()=>finish(null,signal.reason)
      const timer=setTimeout(fail,enhance?240000:120000)
      function finish(result,error){
        clearTimeout(timer)
        signal.removeEventListener('abort',cancel)
        worker.onerror=worker.onmessage=null
        if(error)reject(error)
        else resolve(result)
      }
      signal.addEventListener('abort',cancel,{once:true})
      worker.onerror=fail
      worker.onmessage=({data})=>{
        if(data.error)fail()
        else if('progress' in data)onProgress(data.progress)
        else finish(data)
      }
      worker.postMessage(image,image.contrast?[image.pixels.buffer,image.contrast.buffer]:[image.pixels.buffer])
    })
  }
  return {read,dispose}
}
