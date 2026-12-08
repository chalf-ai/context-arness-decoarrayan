export async function acceso(env=process.env,send=fetch){
 const {SHOPIFY_SHOP:shop,SHOPIFY_ADMIN_TOKEN:token,SHOPIFY_CLIENT_ID:id,SHOPIFY_CLIENT_SECRET:secret}=env
 if(!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(shop))throw Error('Falta el dominio permanente SHOPIFY_SHOP')
 if(token)return {shop,token}
 if(!id||!secret)throw Error('Faltan credenciales de la aplicación Shopify')
 const response=await send('https://'+shop+'/admin/oauth/access_token',{
 method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
 body:new URLSearchParams({grant_type:'client_credentials',client_id:id,client_secret:secret})})
 if(!response.ok)throw Error('Shopify rechazó la autenticación HTTP '+response.status)
 const data=await response.json()
 if(!data.access_token)throw Error('Shopify no devolvió acceso')
 return {shop,token:data.access_token}
}
