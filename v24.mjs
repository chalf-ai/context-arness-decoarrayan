// Referencias visibles de V24. No publicar precios ni inventario de maqueta.
export const catalogo = [
 ['radal','blanco-marfil gris-perla gris-grafito',null],
 ['arrayan','crudo oliva terracota',180],['peumo','crudo',245],
 ['quillay','crudo oliva terracota',204],['canelo','arena',165],
 ['maiten','crudo arena oliva',170],['lingue','gris-claro',220],
 ['coigue','crudo arena oliva',190],['ulmo','blanco',260],
 ['notro','gris-perla',175],['boldo','beige',225]
].map(([handle,colores,ancho])=>({handle,colores:colores.split(' '),ancho}))
export function carrito(handle,color,cm,variantes){
 const p=catalogo.find(x=>x.handle===handle)
 if(!p?.colores.includes(color)||!Number.isInteger(cm)||(p.ancho?cm!==p.ancho:cm<160||cm>200))return null
 const v=variantes.filter(x=>x.handle===handle&&x.color===color&&x.cm===cm)
 return v.length===1&&v[0].availableForSale&&v[0].id?{merchandiseId:v[0].id,quantity:1}:null
}
