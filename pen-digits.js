// Local inference for isolated blue digits. Layout matches train-digits.py.
let weights
function classify(input){
  weights??=new Float32Array(Uint8Array.from(atob(DIGIT_WEIGHTS),c=>c.charCodeAt(0)).buffer)
  let offset=0
  function take(n){
    offset+=n
    return weights.subarray(offset-n,offset)
  }
  // Valid 3x3 convolution, ReLU, then 2x2 max pooling.
  function conv(x,size,channels,out){
    const kernel=take(9*channels*out),bias=take(out)
    const n=(size-2)/2
    const y=new Float32Array(n*n*out)
    for(let k=0;k<out;k++)for(let r=0;r<n*2;r++)for(let c=0;c<n*2;c++){
      let v=bias[k],a=9*channels*k
      for(let z=0;z<channels;z++)for(let i=0;i<3;i++){
        const b=(z*size+r+i)*size+c
        v+=kernel[a++]*x[b]+kernel[a++]*x[b+1]+kernel[a++]*x[b+2]
      }
      const j=(k*n+(r>>1))*n+(c>>1)
      if(v>y[j])y[j]=v
    }
    return y
  }
  function dense(x,n,relu){
    const w=take(x.length*n),y=take(n).slice()
    for(let i=0;i<n;i++){
      let sum=y[i]
      for(let j=0;j<x.length;j++)sum+=x[j]*w[i*x.length+j]
      y[i]=relu?Math.max(0,sum):sum
    }
    return y
  }
  const features=conv(conv(input,22,1,8),10,8,16)
  const scores=dense(dense(features,40,true),10,false)
  const best=Math.max(...scores)
  const probability=1/scores.reduce((s,v)=>s+Math.exp(v-best),0)
  return probability>=.85?String(scores.indexOf(best)):''
}

// Group the blue ink by row and horizontal gaps. Touching digits and
// signatures often have no clean cuts. Skip them instead of forcing a split.
function spans(hist,gap){
  const ranges=[]
  for(let i=0;i<hist.length;i++){
    if(!hist[i])continue
    const last=ranges.at(-1)
    if(last&&i-last[1]<=gap)last[1]=i+1
    else ranges.push([i,i+1])
  }
  return ranges
}
function readDigit(mask,stride,left,right,top,bottom){
  const points=[]
  let sx=0,sy=0,low=bottom,high=top
  for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
    if(!mask[y*stride+x])continue
    points.push([x,y])
    sx+=x
    sy+=y
    low=Math.min(y,low)
    high=Math.max(y,high)
  }
  const height=high-low+1
  if(height<(bottom-top)*.55||right-left>height*1.1||points.length<height)return ''
  const scale=16/Math.max(height,right-left)
  const input=new Float32Array(22*22)
  // Area sampling around the center of mass, keeping thin pen strokes.
  for(const [x,y] of points){
    const u=(x-sx/points.length)*scale+10.5,v=(y-sy/points.length)*scale+10.5
    for(let i=Math.floor(v);i<=Math.ceil(v);i++)for(let j=Math.floor(u);j<=Math.ceil(u);j++){
      if(i<0||j<0||i>=22||j>=22)continue
      const k=i*22+j
      input[k]=Math.min(1,input[k]+1.8*scale*scale*(1-Math.abs(u-j))*(1-Math.abs(v-i)))
    }
  }
  return classify(input)
}
export function penNumbers(mask,width,height){
  const rows=new Uint16Array(height)
  for(let i=0;i<mask.length;i++)if(mask[i])rows[Math.floor(i/width)]++
  const result=[]
  let remaining=80
  for(const [top,bottom] of spans(rows,2)){
    const h=bottom-top
    if(h<12||h>Math.min(width,height)*.12)continue
    const cols=new Uint16Array(width)
    for(let y=top;y<bottom;y++)for(let x=0;x<width;x++)cols[x]+=mask[y*width+x]
    const cuts=spans(cols,0)
    for(const [left,right] of spans(cols,h*.45)){
      if(right-left>h*6)continue
      const parts=cuts.filter(([x])=>x>=left&&x<right)
      if(parts.length>7||parts.length>remaining)continue
      remaining-=parts.length
      const digits=parts.map(([a,b])=>readDigit(mask,width,a,b,top,bottom))
      if(digits.every(Boolean))result.push({left,top,width:right-left,height:h,text:digits.join('')})
    }
  }
  return result
}
