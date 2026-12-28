import {gunzipSync} from 'fflate'

// TesseractCore is prepended at build time. No fetch, cache or remote language path.
const unpack = text=>gunzipSync(Uint8Array.fromBase64
  ? Uint8Array.fromBase64(text)
  : Uint8Array.from(atob(text), c=>c.charCodeAt(0)))
let engine,api,pass=0,passes=1
async function initialize(){
  engine=await TesseractCore({
    wasmBinary:unpack(OCR_CORE),
    TesseractProgress:value=>postMessage({progress:(pass*100+value)/passes})
  })
  engine.FS.writeFile('/vie.traineddata',unpack(VIE_DATA))
  api=new engine.TessBaseAPI()
  if(api.Init('/','vie',1)!==0)throw Error('vie')
}
function recognize(ptr,pixels,width,height,dpi,layout){
  engine.HEAPU8.set(pixels,ptr)
  api.SetPageSegMode(layout)
  api.SetImage(ptr,width,height,1,width)
  api.SetSourceResolution(dpi)
  if(api.Recognize(null)!==0)throw Error('recognize')
  const weakNumbers=[]
  // TSV word confidence is more useful than the page average for a single handwritten number.
  for(const row of api.GetTSVText(0).split('\n')){
    const fields=row.split('\t')
    if(fields[0]==='5'&&Number(fields[10])<60&&/\d/.test(fields[11]))weakNumbers.push(fields[11])
  }
  return {text:api.GetUTF8Text().normalize('NFC'),confidence:api.MeanTextConf(),weakNumbers}
}
self.onmessage=async ({data:{pixels,contrast,width,height,dpi}})=>{
  try {
    pass=0
    passes=contrast?2:1
    if(!api)await initialize()
    const ptr=engine._malloc(pixels.length)
    if(!ptr)throw Error('memory')
    try {
      const result=recognize(ptr,pixels,width,height,dpi,3)
      if(contrast){
        api.Clear()
        pass=1
        result.second=recognize(ptr,contrast,width,height,dpi,11)
      }
      postMessage(result)
    } finally {
      api.Clear()
      engine._free(ptr)
    }
  }catch{
    postMessage({error:true})
  }
}
