import {api,query,validar,deploy} from './shop.mjs'
try{
 if(process.argv[2]==='--draft')console.log(await deploy())
 else {validar(await api(query));console.log('Catálogo y destino validados')}
}catch(e){console.error(e.message);process.exitCode=1}
