import {DurableObject} from 'cloudflare:workers'
import html from './index.html'
import {directions} from './directions.mjs'
import {Traffic} from './traffic.mjs'
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'geolocation=(self), camera=(), microphone=()','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'self' https://api.mapbox.com; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}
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
  if(!['/api/v1/group','/api/v1/axes'].includes(p))return json({},404)
 }else if(req.method==='POST'&&['/api/v1/axes','/api/v1/report','/api/v1/directions'].includes(p)){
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
 return json(body,code)
}}
export class Pilot extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.traffic=new Traffic(this);this.lastSearch=new Map()}
 async alarm(){await this.traffic.tick()}
 async run(id,path,method,data){
  if(path==='/api/v1/axes'){
   if(method==='GET')return [200,await this.traffic.status(id==='admin')]
   return this.traffic.control(id==='admin',data?.op)
  }
  if(path==='/api/v1/directions'&&method==='POST'){
   const [code,body]=await directions(this,id,data)
   if(code===200&&data?.contribute===true&&this.traffic.extra){
    try{await this.traffic.augment(body.routes)}catch{body.sharingFailed=true}
   }
   return [code,body]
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

