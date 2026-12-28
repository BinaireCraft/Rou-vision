import {DurableObject} from 'cloudflare:workers'
import html from './index.html'
import {directions} from './directions.mjs'
import {trafficStore} from './traffic.mjs'
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','Permissions-Policy':'geolocation=(self), camera=(), microphone=()','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}
const json=(x={},status=200,extra={})=>Response.json(x,{status,headers:{...headers,...extra}})
const enc=new TextEncoder()
// Le nom standard est prioritaire si les deux secrets existent.
const userSecret=env=>env.RV_USERS ?? env['rv-USERS']
async function check(req,users){
 const raw=req.headers.get('authorization')||''
 if(!raw.startsWith('Basic ')||raw.length>300)return null
 let id,pw
 try{[id,pw]=atob(raw.slice(6)).split(':')}catch{return null}
 if(!pw||!Object.hasOwn(users,id))return null
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(pw)))
 const digest=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
 return crypto.subtle.timingSafeEqual(enc.encode(digest),enc.encode(users[id]))?id:null
}
export default {async fetch(req,env){
 if(!userSecret(env))return json({message:'Accès non configurés.'},503)
 const users=JSON.parse(userSecret(env))
 const id=await check(req,users)
 if(!id)return json({},401,{'WWW-Authenticate':'Basic realm="Route Vision"'})
 const url=new URL(req.url),p=url.pathname
 if(req.method==='GET'){
  if(p==='/'||p==='/index.html')return new Response(html,{headers:{...headers,'Content-Type':'text/html;charset=UTF-8'}})
  if(p==='/api/v1/health')return json({owner:id==='admin'})
  if(p==='/api/v1/group'&&id!=='admin')return json({},403)
  if(!['/api/v1/group','/api/v1/traffic'].includes(p))return json({},404)
 }else if(req.method==='POST'&&['/api/v1/traffic','/api/v1/report','/api/v1/directions','/api/v1/traffic-tile'].includes(p)){
  if(req.headers.get('Origin')!==url.origin||!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))return json({},403)
  if(Number(req.headers.get('content-length'))>1600)return json({},413)
 }else return json({},404)
 let data=null
 if(req.method==='POST'){try{
  let n=0
  const bytes=new Uint8Array(1600)
  for await(const chunk of req.body){
   if(n+chunk.length>bytes.length)return json({},413)
   bytes.set(chunk,n);n+=chunk.length
  }
  data=JSON.parse(new TextDecoder().decode(bytes.subarray(0,n)))
 }catch{return json({},400)}}
 const hub=env.PILOT.get(env.PILOT.idFromName('lubumbashi-v1'))
 const [code,body]=await hub.run(id,p,req.method,data)
 if(p==='/api/v1/traffic-tile'&&code===200)return new Response(body,{headers:{...headers,'Content-Type':'application/vnd.mapbox-vector-tile'}})
 return json(body,code)
}}
export class Pilot extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.traffic=trafficStore();this.lastSearch=new Map()}
 async run(id,path,method,data){
  if(path==='/api/v1/traffic-tile'&&method==='POST')return liveTile(this,id,data)
  if(path==='/api/v1/directions'&&method==='POST')return directions(this,id,data)
  if(path==='/api/v1/traffic'){
   if(method==='GET')return [200,this.traffic.snapshot()]
   const result=this.traffic.add(id,data?.points)
   if(result===200)setTimeout(()=>this.traffic.purge(),300050)
   return [result,{}]
  }
  if(path==='/api/v1/report'){
   const {total,yes,part,no,avg}=data||{}
   if(![total,yes,part,no].every(n=>Number.isInteger(n)&&n>=0&&n<=50)||!total||yes+part+no>total||!Number.isFinite(avg)||avg<0||avg>1e6||Object.keys(data).length!==5)return [400,{}]
   await this.ctx.storage.put('report:'+id,{total,yes,part,no,avg})
   return [200,{saved:true}]
  }
  if(path!=='/api/v1/group'||id!=='admin')return [403,{}]
  const reports=await this.ctx.storage.list({prefix:'report:'})
  const out={count:0,total:0,yes:0,part:0,no:0,avg:0}
  for(const [key,r] of reports){
   if(!Object.hasOwn(JSON.parse(userSecret(this.env)),key.slice(7)))continue
   out.count++;for(const f of ['total','yes','part','no'])out[f]+=r[f]
   out.avg+=r.avg*r.total
  }
  if(out.total)out.avg=Math.round(out.avg*10/out.total)/10
  return [200,out]
 }
}

// Couche de trafic indépendante du calcul d’itinéraires, réservée à Lubumbashi.
async function liveTile(hub,id,data){
 const x=data?.x,y=data?.y
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<2359||x>2362||y<2180||y>2183)return [400,{message:'Zone non couverte.'}]
 const key=hub.env.MAPBOX_TOKEN?.trim()
 if(!key)return [503,{message:'Jeton Mapbox absent.'}]
 const now=Date.now(),day=Math.floor(now/86400000)
 const limit=Number(hub.env.RV_TILE_LIMIT??96)
 if(!Number.isSafeInteger(limit)||limit<0)return [503,{message:'Plafond de la couche à vérifier.'}]
 const stamp='tiles:'+id+':'+x+':'+y
 if(now-(hub.lastSearch.get(stamp)||0)<20000)return [429,{message:'Attendez 20 secondes avant de recharger cette zone.'}]
 hub.lastSearch.set(stamp,now)
 const allowed=await hub.ctx.storage.transaction(async tx=>{
  const prev=await tx.get('tiles:daily'),used=prev?.day===day?prev.used:0
  if(used>=limit)return false
  await tx.put('tiles:daily',{day,used:used+1});return true
 })
 if(!allowed)return [429,{message:'Plafond quotidien de la couche atteint.'}]
 try{
  const url='https://api.mapbox.com/v4/mapbox.mapbox-traffic-v1/12/'+x+'/'+y+'.mvt?access_token='+encodeURIComponent(key)
  const r=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(7500)})
  if(r.status===204)return [200,new Uint8Array()]
  if(r.status===404&&/Tile (does not exist|not found)/i.test(await r.text()))return [200,new Uint8Array()]
  if(r.status===401||r.status===403)return [403,{message:'Accès à Mapbox Traffic refusé. Vérifiez les droits du jeton et du compte.'}]
  if(r.status===429)return [429,{message:'Limite de requêtes Mapbox atteinte.'}]
  if(!r.ok)return [502,{message:'Couche indisponible · Mapbox '+r.status}]
  const bytes=new Uint8Array(await r.arrayBuffer())
  if(bytes.length>2500000)return [502,{message:'Données trop volumineuses.'}]
  return [200,bytes]
 }catch{return [502,{message:'Service de trafic injoignable.'}]}
}
