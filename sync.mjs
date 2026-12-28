import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const api='https://baixiaochun-pel.netlify.app/api/studio/'
const site='https://clg-bxc.github.io'
// A front-end release reuses the current public edition. Only editor
// notifications and manual workflow dispatches fetch new CMS content.
const frontend=process.env.GITHUB_EVENT_NAME==='push'
const cacheKey='?build='+Date.now()
async function snapshot(){
 if(!frontend)return (await request(api+'public')).json()
 const info=await (await request(site+'/sync.json'+cacheKey)).json()
 const html=await (await request(site+'/'+cacheKey)).text()
 const embedded=html.match(/<script id="publication" type="application\/json">([\s\S]*?)<\/script>/)
 assert(embedded&&info.syncedAt&&info.revision,'No complete GitHub Pages edition to reuse')
 return {...info,content:JSON.parse(embedded[1])}
}
const media=/^\/api\/studio\/media\/([a-f0-9-]{36}\.(webp|mp4|webm))$/
const types={webp:'image/webp',mp4:'video/mp4',webm:'video/webm'}
async function request(url){
 let error
 for(let i=0;i<3;i++){
  try{
   const r=await fetch(url,{signal:AbortSignal.timeout(25000),redirect:'error'})
   if(r.ok)return r
   if(r.status===404)throw Error('Missing file')
   error=Error('Failed to load data: '+r.status)
  }catch(e){error=e}
  if(i<2)await new Promise(r=>setTimeout(r,700*(i+1)))
 }
 throw error
}
async function photo(name){
 const type=types[name.split('.')[1]]
 // IDs refer to immutable uploads. Prefer the existing public copy to save bandwidth.
 async function load(response){
  if(!response?.ok||response.headers.get('content-type')?.split(';')[0]!==type)throw Error('Unexpected file type')
  const bytes=new Uint8Array(await response.arrayBuffer())
  assert(bytes.length>=12&&bytes.length<=4000000,'Unexpected media length')
  return bytes
 }
 
 try{
  return await load(await fetch(site+'/media/'+name,{signal:AbortSignal.timeout(9000),redirect:'error'}))
 }catch{
  return load(await request(api+'media/'+name))
 }
}
const source=await snapshot()
const current=source.content
assert(current&&source.updated&&Number.isFinite(Date.parse(source.updated)),'Missing live publication')
for(const key of ['photos','events','clips'])assert(current[key]?.length,'Incomplete publication')
assert(!('editors' in current||'account' in current||'previous' in current))
if(current.matches)current.matches=current.matches.filter(v=>v.visible)
// Crop maps use the photo URL as their key as well as in the photo list.
for(const p of current.partners||[]){
 if(p.frames)p.frames=Object.fromEntries(Object.entries(p.frames).filter(([url])=>p.photos.includes(url)).map(([url,frame])=>[url.replace(/^\/api\/studio\/media\//,'/media/'),frame]))
}
const assets=new Set()
const json=JSON.stringify(current,(key,value)=>{
 if(typeof value!=='string')return value
 if(frontend&&value.startsWith('/media/')){
  const file=('/api/studio'+value).match(media)
  assert(file,'Invalid published media path')
  assets.add(file[1])
  return value
 }
 const found=value.match(media)
 if(found){assets.add(found[1]);return '/media/'+found[1]}
 if(value.startsWith('/api/studio/'))throw Error('Unexpected backend reference')
 return value
}).replaceAll('<','\u005c'+'u003c')
const template=await fs.readFile('index.html','utf8')
const mainMedia=assets.size,cardArchive=source.cardArchive||[]
if(frontend)assert.equal(mainMedia,source.mainMedia??source.media,'Incomplete published media')
function assetPath(value){
 const match=value.match(media)
 assert(match,'Invalid media reference')
 assets.add(match[1])
 return '/media/'+match[1]
}
cardArchive.forEach(assetPath)
const edits=await (await request(api+'museum')).json()
assert(Array.isArray(edits))
const publicEntries=edits.map(({key,rev,value,updated})=>{
 if(value?.image)value.image=assetPath(value.image)
 return {key,rev,value,updated}
})
const mdata=JSON.stringify(publicEntries).replaceAll('<','\\u003c')
await fs.cp('site/museum','out/museum',{recursive:true})
const gallery=await fs.readFile('site/museum/index.html','utf8')
assert.equal(gallery.split('__BXC_MUSEUM__').length,2)
await fs.writeFile('out/museum/index.html',gallery.replace('__BXC_MUSEUM__',()=>mdata))

assert.equal(template.split('__BXC_CONTENT__').length,2)
const html=template.replace('__BXC_CONTENT__',()=>json)
await fs.mkdir('out/media',{recursive:true})
await fs.cp('site/assets','out/assets',{recursive:true})
let total=Buffer.byteLength(html)
const queue=[...assets]
async function copy(){
 while(queue.length){
  const name=queue.pop()
  const bytes=await photo(name)
  total+=bytes.length
  assert(total<950000000,'Pages size limit')
  await fs.writeFile('out/media/'+name,bytes)
 }
}
await Promise.all(Array.from({length:5},copy))
const revision=source.revision||source.updated
const latest=await (await request(frontend?site+'/sync.json?verify='+Date.now():api+'public?version=1')).json()
assert.equal(latest.revision||latest.updated,revision,'A newer publication superseded this build')
const status={revision,updated:source.updated,syncedAt:frontend?source.syncedAt:new Date().toISOString(),media:assets.size,mainMedia,cardArchive}
await fs.writeFile('out/index.html',html)
const sky=await (await request(api+'stars')).json()
assert(Array.isArray(sky.items)&&sky.items.every(v=>Number.isSafeInteger(v.id)&&typeof v.name==='string'&&typeof v.text==='string'&&typeof v.date==='string'&&typeof v.starred==='boolean'&&Object.keys(v).length===5),'Invalid published sky')
await fs.writeFile('out/stars.json',JSON.stringify({time:sky.time,items:sky.items}))
await fs.writeFile('out/sync.json',JSON.stringify(status))
console.log('Public snapshot ready:',status.updated,assets.size,'uploaded files')
