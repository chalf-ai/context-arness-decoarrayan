import {api} from './shop.mjs'
import {catalogo} from '../v24.mjs'
import {setTimeout as wait} from 'node:timers/promises'
import {pathToFileURL} from 'node:url'

function verify(ok, code) {
  if (!ok) throw Error('control/' + code)
}
const host = 'www.decoarrayan.cl'
const fields = `id handle status title tags
  media(first:8){nodes{id alt status mediaContentType}}
  variants(first:20){pageInfo{hasNextPage} nodes{
    id selectedOptions{name value} media(first:2){nodes{id}}
  }}`
const read = async model => (await api(`query($h:String!){
  productByIdentifier(identifier:{handle:$h}){${fields}}
}`, {h:model.handle})).productByIdentifier

export function inspect(model, p) {
  verify(p?.handle===model.handle && p.status==='ACTIVE' && p.tags.includes('deco-v24'), 'producto')
  const expected = new Set(model.colores.flatMap(c=>(model.ancho?[model.ancho]:[160,170,180,190,200]).map(w=>c+'|'+w+' cm')))
  const photos = new Map()
  const variants = p.variants.nodes
  verify(!p.variants.pageInfo.hasNextPage, 'paginacion')
  for (const v of variants) {
    const [a,b] = v.selectedOptions
    verify(v.selectedOptions.length===2 && /^color$/i.test(a.name) && /^(ancho|medida)$/i.test(b.name), 'opciones')
    const color=a.value.toLowerCase().replaceAll(' ','-')
    verify(expected.delete(color+'|'+b.value), 'combinacion')
    const alt=p.title+' en '+a.value+' · Vista frontal'
    if(!photos.has(alt)) photos.set(alt,{
      alt, mediaContentType:'IMAGE',
      originalSource:'https://'+host+'/cdn/shop/t/13/assets/da-'+model.handle+'-'+color+'-1.webp'
    })
  }
  verify(!expected.size && photos.size===model.colores.length, 'faltan')
  const linked=new Map()
  for (const media of p.media.nodes) {
    verify(media.mediaContentType==='IMAGE' && photos.has(media.alt) && !linked.has(media.alt), 'medio-existente')
    verify(media.status!=='FAILED','procesado')
    linked.set(media.alt,media)
  }
  const missing=[...photos.values()].filter(m=>!linked.has(m.alt))
  const pending=[...linked.values()].some(m=>m.status!=='READY')
  const links=[]
  for (const v of variants) {
    const want=linked.get(p.title+' en '+v.selectedOptions[0].value+' · Vista frontal')
    const current=v.media.nodes
    if(current.length) verify(current.length===1 && current[0].id===want?.id,'asociacion-existente')
    else if(want && want.status==='READY') links.push({variantId:v.id,mediaIds:[want.id]})
  }
  return {missing, pending, links, done:!missing.length && !pending && !links.length}
}
async function source(photo) {
  const r=await fetch(photo.originalSource,{redirect:'error',signal:AbortSignal.timeout(15000)})
  verify(r.ok && /^image\/(webp|jpeg)/.test(r.headers.get('content-type')), 'fuente')
  const n=(await r.arrayBuffer()).byteLength
  verify(n>5000 && n<1200000,'archivo')
}
async function attach(model, initial) {
  const live=await read(model)
  verify(JSON.stringify(live)===JSON.stringify(initial),'cambio-simultaneo')
  const plan=inspect(model,live)
  if(plan.done) return
  if(plan.missing.length){
    const {productUpdate:r}=await api(`mutation($p:ProductUpdateInput!,$m:[CreateMediaInput!]!){
      productUpdate(product:$p,media:$m){product{id} userErrors{field}}
    }`,{p:{id:live.id},m:plan.missing})
    verify(!r.userErrors.length && r.product?.id===live.id,'agregar')
  }
  for(let n=0;n<18;n++){
    await wait(2500)
    const now=await read(model)
    verify(now?.id===live.id && JSON.stringify(now.variants.nodes.map(v=>v.id))===JSON.stringify(live.variants.nodes.map(v=>v.id)), 'identidad')
    const next=inspect(model,now)
    if(next.done) return
    if(next.pending || next.missing.length) continue
    const {productVariantAppendMedia:r}=await api(`mutation($p:ID!,$v:[ProductVariantAppendMediaInput!]!){
      productVariantAppendMedia(productId:$p,variantMedia:$v){product{id} userErrors{code}}
    }`,{p:live.id,v:next.links})
    verify(!r.userErrors.length && r.product?.id===live.id,'asociar')
    for(let k=0;k<8;k++){
      await wait(1000)
      if(inspect(model,await read(model)).done) return
    }
    break
  }
  verify(false,'relectura')
}
async function run(phase) {
  verify(['comprobar','muestra','completar'].includes(phase),'fase')
  const state=await api('query{shop{primaryDomain{host}} currentAppInstallation{accessScopes{handle}}}')
  verify(state.shop.primaryDomain.host===host && state.currentAppInstallation.accessScopes.some(s=>s.handle==='write_products'),'tienda-permiso')
  console.log('Destino y permiso verificados')
  const work=[]
  for(const m of catalogo){
    const p=await read(m)
    const plan=inspect(m,p)
    for(const photo of plan.missing)await source(photo)
    work.push({m,p,plan})
  }
  console.log('Fuentes y asignaciones validadas')
  if(phase==='comprobar')return
  const pilot=({m})=>['radal','lingue'].includes(m.handle)
  if(phase==='completar')verify(work.filter(pilot).every(w=>w.plan.done),'muestra')
  for(const {m,p} of phase==='muestra'?work.filter(pilot):work)await attach(m,p)
  console.log('Asociaciones verificadas tras lectura independiente')
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  run(process.env.FASE).catch(e=>{
    const error=String(e.message)
    console.error(/^control\/[a-z-]+$/.test(error)?error:error.startsWith('GraphQL:')?'Respuesta GraphQL no válida':'Verificar acceso y conectividad')
    process.exitCode=1
  })
}
