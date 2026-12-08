import {api,themeId} from './shop.mjs'
export function verify(data){
 if(data.shop?.primaryDomain?.host!=='www.decoarrayan.cl')throw Error('Dominio comercial inesperado')
 const scopes=new Set(data.currentAppInstallation?.accessScopes?.map(x=>x.handle))
 for(const scope of ['read_products','read_themes'])if(!scopes.has(scope))throw Error('Falta '+scope)
 if(data.theme?.id!==themeId||data.theme.role!=='UNPUBLISHED')throw Error('Borrador no confirmado')
 if(!Array.isArray(data.products?.nodes))throw Error('Catálogo inaccesible')
}
export async function probe(){
 verify(await api('query Check($id: ID!){shop{primaryDomain{host}} currentAppInstallation{accessScopes{handle}} theme(id:$id){id role} products(first:1){nodes{id}}}',{id:themeId}))
 console.log('API, dominio, permisos, catálogo y borrador verificados')
}
