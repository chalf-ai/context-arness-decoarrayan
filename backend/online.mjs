import {api,query,validar} from './shop.mjs'
import {catalogo} from '../v24.mjs'
const before='gid://shopify/OnlineStoreTheme/140506923079',rc='gid://shopify/OnlineStoreTheme/162778742855'
const state=await api('query{shop{primaryDomain{host} currencyCode} themes(first:50){nodes{id name role}} publications(first:50){nodes{id name}} currentAppInstallation{accessScopes{handle}}}')
const online=state.publications.nodes.filter(p=>['Online Store','Tienda online'].includes(p.name))
if(online.length!==1||state.shop.primaryDomain.host!=='www.decoarrayan.cl'||state.shop.currencyCode!=='CLP'||!state.currentAppInstallation.accessScopes.some(x=>x.handle==='write_publications'))throw Error('Revisar canal, dominio o permiso')
if(!state.themes.nodes.some(t=>t.id===before&&t.role==='MAIN')||!state.themes.nodes.some(t=>t.id===rc&&t.role==='UNPUBLISHED'&&t.name==='v24-rc1'))throw Error('Temas inesperados')
const publicationId=online[0].id
const read=()=>api(query.replaceAll('handle status','id tags handle status').replaceAll('first:250','first:20'))
const data=await read()
for(const m of catalogo){
 const p=data[m.handle]
 if(!p?.tags.includes('deco-v24')||!['DRAFT','ACTIVE'].includes(p.status)||p.variants.nodes.length!==m.colores.length*(m.ancho?1:5))throw Error('Revisar '+m.handle)
}
const check=structuredClone(data)
for(const m of catalogo)Object.assign(check[m.handle],{status:'ACTIVE',onlineStoreUrl:'pending'})
validar(check)
console.log('Canal, temas y variantes verificados')
for(const {handle} of catalogo){
 const p=data[handle],id=p.id
 const category=['radal','quillay'].includes(handle)?'sofa-cama':['arrayan','canelo','maiten','notro'].includes(handle)?'dos-cuerpos':'tres-cuerpos'
 const {productUpdate:u}=await api('mutation($product:ProductUpdateInput!){productUpdate(product:$product){product{id status} userErrors{field message}}}',{product:{id,status:'ACTIVE',tags:[...new Set([...p.tags,category])]}})
 if(u.userErrors.length||u.product?.status!=='ACTIVE')throw Error('Activación '+handle)
 const {publishablePublish:r}=await api('mutation($id:ID!,$channel:ID!){publishablePublish(id:$id,input:[{publicationId:$channel}]){publishable{publishedOnPublication(publicationId:$channel)} userErrors{field message}}}',{id,channel:publicationId})
 if(r.userErrors.length||!r.publishable?.publishedOnPublication)throw Error('Publicación '+handle)
 console.log(handle,'canal confirmado')
}
validar(await read())
console.log('Once modelos visibles')
