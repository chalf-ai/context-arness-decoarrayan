import {api,themeId} from './shop.mjs'
import {catalogo} from '../v24.mjs'
const rows=catalogo.filter(x=>x.ancho).concat(catalogo[0])
const prices=process.env.V24_CLP?.split(',').map(Number)
if(prices?.length!==16||prices.some(p=>!Number.isSafeInteger(p)||p<1)||prices[10]<=prices[6])throw Error('Revisar precios')
const state=await api('query($id:ID!){shop{currencyCode primaryDomain{host}} theme(id:$id){role name} currentAppInstallation{accessScopes{handle}}}',{id:themeId})
if(state.shop.primaryDomain.host!=='www.decoarrayan.cl'||state.shop.currencyCode!=='CLP'||state.theme?.role!=='UNPUBLISHED'||state.theme.name!=='deco-v24-dev'||!['write_products','write_themes'].every(scope=>state.currentAppInstallation.accessScopes.some(x=>x.handle===scope)))throw Error('Destino o permisos incorrectos')
console.log('Escritura confirmada')
const fields='handle title status tags variants(first:20){nodes{price compareAtPrice selectedOptions{name value}}}'
const get=async handle=>(await api('query($handle:String!){productByIdentifier(identifier:{handle:$handle}){'+fields+'}}',{handle})).productByIdentifier
const label=s=>s[0].toUpperCase()+s.slice(1).replaceAll('-',' ')
for(const [i,m] of rows.entries()){
 const handle=m.handle,title='Sofá '+(['quillay','radal'].includes(handle)?'cama ':'')+({arrayan:'Arrayán',maiten:'Maitén',coigue:'Coigüe'}[handle]||label(handle))
 const colors=m.colores.map(label),widths=(m.ancho?[m.ancho]:[160,170,180,190,200]).map(n=>n+' cm')
 const options=[{name:'Color',values:colors.map(name=>({name}))},{name:'Ancho',values:widths.map(name=>({name}))}]
 const variants=widths.flatMap((width,j)=>colors.map(name=>({price:String(prices[m.ancho?i:11+j]),...(handle==='coigue'?{compareAtPrice:String(prices[10])}:{}),optionValues:[{optionName:'Color',name},{optionName:'Ancho',name:width}]})))
 let p=await get(handle)
 if(!p){
 const input={handle,title,status:'DRAFT',tags:['deco-v24'],productOptions:options,variants}
 const {productSet:r}=await api('mutation($input:ProductSetInput!){productSet(input:$input,synchronous:true){product{handle} userErrors{code field}}}',{input})
 if(r.userErrors.length||r.product?.handle!==handle)throw Error(handle+' '+JSON.stringify(r.userErrors))
 p=await get(handle)
 }
 if(p?.status!=='DRAFT'||!p.tags.includes('deco-v24')||p.title!==title||p.variants.nodes.length!==variants.length||!widths.every((width,j)=>colors.every(color=>p.variants.nodes.some(v=>Number(v.price)===prices[m.ancho?i:11+j]&&Number(v.compareAtPrice)===(handle==='coigue'?prices[10]:0)&&v.selectedOptions.some(o=>o.name==='Color'&&o.value===color)&&v.selectedOptions.some(o=>o.name==='Ancho'&&o.value===width)))))throw Error('Verificar sin sobrescribir '+handle)
 console.log(handle,'DRAFT verificado')
}
