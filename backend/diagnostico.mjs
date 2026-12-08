import {api,query} from './shop.mjs'
import {catalogo} from '../v24.mjs'
const normal=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/)
const data=await api(query)
const matches=new Map(catalogo.map(m=>[m.handle,new Set()]))
let cursor=null
do{
 const {products}=await api('query($cursor:String){products(first:100,after:$cursor){nodes{id handle title} pageInfo{hasNextPage endCursor}}}',{cursor})
 for(const p of products.nodes){
 const words=normal(p.handle+' '+p.title)
 for(const [key,ids] of matches)if(words.includes(key))ids.add(p.id)
 }
 cursor=products.pageInfo.hasNextPage?products.pageInfo.endCursor:null
}while(cursor)
for(const [key,ids] of matches){
 const p=data[key]
 console.log(key,!p?'sin handle exacto':p.status!=='ACTIVE'?'inactivo':!p.onlineStoreUrl?'sin URL':p.variants.pageInfo.hasNextPage?'paginado':'visible','candidatos por nombre:',ids.size)
}
