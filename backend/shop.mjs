import {catalogo} from '../v24.mjs'
import {linea} from '../tienda.mjs'
import {readFile, readdir,writeFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
export const themeId='gid://shopify/OnlineStoreTheme/162765635655'
export function validar(data){
 if(data.shop.primaryDomain.host!=='www.decoarrayan.cl'||data.theme?.id!==themeId||data.theme.role!=='UNPUBLISHED'||data.theme.name!=='deco-v24-dev')throw Error('Destino no autorizado')
 const errores=[]
 for(const m of catalogo){
  const p=data[m.handle]
  if(!p||p.handle!==m.handle||p.status!=='ACTIVE'||!p.onlineStoreUrl||p.variants.pageInfo.hasNextPage){errores.push(m.handle+': revisar publicación o paginación');continue}
  const colors=new Set()
  for(const v of p.variants.nodes){
   const opt=k=>v.selectedOptions.find(o=>k.test(o.name))?.value
   const color=opt(/^color$/i)
   const cm=Number(opt(/^(ancho|medida)$/i)?.replace(/\s*cm$/i,'')??m.ancho)
   const normalized=color?.trim().toLowerCase().replace(/\s+/g,'-')
   const probe={...p,variants:{...p.variants,nodes:p.variants.nodes.map(x=>({...x,availableForSale:true}))}}
   if(!color||linea(probe,m.handle,color,cm)?.merchandiseId!==v.id||!(Number(v.price)>0))errores.push(m.handle+': revisar variante o precio')
   else colors.add(normalized)
  }
  for(const color of m.colores)if(!colors.has(color))errores.push(m.handle+': falta '+color)
 }
 if(errores.length)throw Error(errores.join('\n'))
}
export const query='query { shop { primaryDomain { host } } theme(id:"'+themeId+'"){id name role} '+catalogo.map(m=>m.handle+': productByIdentifier(identifier:{handle:"'+m.handle+'"}) { handle status onlineStoreUrl variants(first:250){pageInfo{hasNextPage} nodes{id price selectedOptions{name value}}}}').join(' ')+'}'
export async function api(query,variables={}){
 const {SHOPIFY_SHOP:shop,SHOPIFY_ADMIN_TOKEN:token}=process.env
 if(!/^[a-z0-9-]+\.myshopify\.com$/.test(shop)||!token)throw Error('Falta configurar SHOPIFY_SHOP y SHOPIFY_ADMIN_TOKEN')
 const res=await fetch('https://'+shop+'/admin/api/2026-10/graphql.json',{method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},body:JSON.stringify({query,variables})})
 if(!res.ok)throw Error('Shopify HTTP '+res.status)
 const json=await res.json()
 if(json.errors?.length||!json.data)throw Error('GraphQL rechazado: '+(json.errors?.[0]?.extensions?.code??'verificar esquema'))
 return json.data
}
const root=fileURLToPath(new URL('./theme/',import.meta.url))
export async function archivos(){
 const files=[]
 for(const dir of ['layout','sections','snippets','templates','assets','config','locales'])
 for(const name of await readdir(root+dir)){
  if(name.startsWith('.')||name==='settings_data.json')continue
  const filename=dir+'/'+name
  files.push({filename,body:{type:'TEXT',value:await readFile(root+filename,'utf8')}})
 }
 return files
}
async function snapshot(files){
 const {theme}=await api('query($id:ID!,$names:[String!]!){theme(id:$id){role files(first:50,filenames:$names){nodes{filename body{... on OnlineStoreThemeFileBodyText{content}}}}}}',{id:themeId,names:files.map(f=>f.filename)})
 const old=Object.fromEntries(theme.files.nodes.map(f=>[f.filename,f.body.content]))
 if(theme.role!=='UNPUBLISHED'||files.some(f=>typeof old[f.filename]!=='string'))throw Error('No se pudo comprobar respaldo completo')
 return old
}
export async function deploy(){
 const files=await archivos()
 validar(await api(query))
 const old=await snapshot(files)
 const changes=files.filter(f=>old[f.filename]!==f.body.value)
 if(!changes.length)return 'Sin cambios'
 const dir=new URL('./backups/',import.meta.url)
 await mkdir(dir,{recursive:true,mode:0o700})
 const url=new URL(Date.now()+'.json',dir)
 await writeFile(url,JSON.stringify(old),{flag:'wx',mode:0o600})
 if(JSON.stringify(JSON.parse(await readFile(url)))!==JSON.stringify(old))throw Error('Respaldo inválido')
 validar(await api(query))
 const latest=await snapshot(files)
 if(files.some(f=>latest[f.filename]!==old[f.filename]))throw Error('Edición concurrente')
 const {themeFilesUpsert:r}=await api('mutation($id:ID!,$files:[OnlineStoreThemeFilesUpsertFileInput!]!){themeFilesUpsert(themeId:$id,files:$files){userErrors{message} job{id}}}',{id:themeId,files:changes})
 if(r.userErrors.length)throw Error('Escritura rechazada por Shopify')
 for(let n=0;n<10;n++){
  await new Promise(resolve=>setTimeout(resolve,2000))
  const after=await snapshot(files)
  if(files.every(f=>after[f.filename]===f.body.value))return 'Borrador verificado'
 }
 throw Error('Escritura no verificada. Revisar respaldo antes de reintentar')
}
