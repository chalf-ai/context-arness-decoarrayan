import {api} from './shop.mjs'
const handle='prueba-pasarela-7b34da',title='Prueba de pago · Sin despacho'
const info=await api('query{shop{currencyCode primaryDomain{host}} publications(first:50){nodes{id name}}}')
const online=info.publications.nodes.filter(x=>['Online Store','Tienda online'].includes(x.name))
if(info.shop.currencyCode!=='CLP'||info.shop.primaryDomain.host!=='www.decoarrayan.cl'||online.length!==1)throw Error('Destino incorrecto')
const publicationId=online[0].id
const get=async()=> (await api('query($h:String!){productByIdentifier(identifier:{handle:$h}){id title status tags variants(first:2){nodes{id price inventoryItem{requiresShipping}}}}}',{h:handle})).productByIdentifier
let p=await get()
if(!p){
const input={title,handle,status:'DRAFT',tags:['da-pasarela-7b34da'],descriptionHtml:'Prueba de pago real. Sin producto físico ni despacho.',productOptions:[{name:'Prueba',values:[{name:'Pago único'}]}],variants:[{price:'1',optionValues:[{optionName:'Prueba',name:'Pago único'}],inventoryItem:{requiresShipping:false},taxable:false}]}
const {productSet:r}=await api('mutation($input:ProductSetInput!){productSet(input:$input,synchronous:true){product{handle} userErrors{field message}}}',{input})
if(r.product?.handle!==handle)throw Error(JSON.stringify(r.userErrors))
p=await get()
}
if(p?.title!==title||!p.tags.includes('da-pasarela-7b34da')||p.variants.nodes.length!==1||Number(p.variants.nodes[0].price)!==1||p.variants.nodes[0].inventoryItem.requiresShipping!==false)throw Error('Revisar variante')
const id=p.id
const {productUpdate:u}=await api('mutation($product:ProductUpdateInput!){productUpdate(product:$product){product{status} userErrors{message}}}',{product:{id,status:'UNLISTED'}})
if(u.product?.status!=='UNLISTED')throw Error(JSON.stringify(u.userErrors))
const {publishablePublish:r}=await api('mutation($id:ID!,$channel:ID!){publishablePublish(id:$id,input:[{publicationId:$channel}]){publishable{publishedOnPublication(publicationId:$channel)} userErrors{message}}}',{id,channel:publicationId})
if(!r.publishable?.publishedOnPublication)throw Error(JSON.stringify(r.userErrors))
console.log('VARIANTE_OK',p.variants.nodes[0].id.split('/').pop())
