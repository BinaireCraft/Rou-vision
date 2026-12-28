// Les coordonnées restent en mémoire pendant la requête. Aucun historique de positions.
const levels = new Map([['low',1],['moderate',2],['heavy',3],['severe',4]])
const fail=(code,message)=>[code,{message}]
const valid=pt=>Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite)
const project=([lon,lat])=>[(lon-27.48)*108980,(-lat-11.66)*110620]
const area=([x,y])=>x>-14600&&x<16400&&y>-14800&&y<14500
const positive=n=>Number.isFinite(n)&&n>0
function compact(r){
 const line=r?.geometry?.coordinates,leg=r?.legs?.[0]
 if(!Array.isArray(line)||line.length<2||line.length>16000||!positive(r.distance)||!positive(r.duration)||!leg)return null
 if(!line.every(p=>valid(p)&&Math.abs(p[0]-27.48)<0.4&&Math.abs(p[1]+11.66)<0.4))return null
 const traffic=leg.annotation?.congestion,numeric=leg.annotation?.congestion_numeric
 const aligned=x=>Array.isArray(x)&&x.length===line.length-1
 let usedNumeric=false
 const levelsByEdge=line.slice(1).map((_,i)=>{
  const level=aligned(traffic)&&levels.get(traffic[i])
  if(level)return level
  const v=aligned(numeric)?numeric[i]:null
  if(!Number.isFinite(v)||v<0||v>100)return 0
  usedNumeric=true
  return v<40?1:v<60?2:v<80?3:4
 })
 const status=levelsByEdge.some(Boolean)?'ok':(aligned(traffic)||aligned(numeric))?'unknown':(traffic?.length||numeric?.length)?'mismatch':'absent'
 const streets=[]
 for(const s of leg.steps||[]){
  if(!positive(s.distance))continue
  const name=String(s.name||s.ref||'Voie locale').slice(0,140)
  if(streets.at(-1)?.name===name)streets.at(-1).distance+=s.distance
  else streets.push({name,distance:s.distance})
 }
 return {typical:positive(r.duration_typical)?r.duration_typical:null,line,status,usedNumeric,levels:levelsByEdge,streets,summary:String(leg.summary||'').slice(0,180),distance:r.distance,duration:r.duration}
}
export async function directions(hub,id,data,send=fetch){
 const points=data?.points
 if(!Array.isArray(points)||points.length!==2||!points.every(p=>valid(p)&&area(project(p))))return fail(400,'Choisissez deux points dans Lubumbashi.')
 const [a,b]=points.map(project)
 if(Math.hypot(a[0]-b[0],a[1]-b[1])<40)return fail(400,'Choisissez deux points plus éloignés.')
 const token=hub.env.MAPBOX_TOKEN?.trim()
 if(!token)return fail(503,'Mapbox reste à configurer. Ajoutez le secret MAPBOX_TOKEN dans le Worker.')
 const now=Date.now(),day=Math.floor(now/86400000)
 if(now-(hub.lastSearch.get(id)||0)<3500)return fail(429,'Patientez quatre secondes avant une nouvelle recherche.')
 hub.lastSearch.set(id,now)
 const cap=Number(hub.env.RV_DAILY_LIMIT??300)
 if(!Number.isSafeInteger(cap)||cap<0)return fail(503,'Vérifiez le plafond RV_DAILY_LIMIT du serveur.')
 // Réservation atomique sur le Durable Object unique, même pour un appel qui échoue.
 const ok=await hub.ctx.storage.transaction(async tx=>{
  const prev=await tx.get('mapbox:budget')
  const used=prev?.day===day?prev.used:0
  if(used>=cap)return false
  await tx.put('mapbox:budget',{day,used:used+1})
  return true
 })
 if(!ok)return fail(429,'Plafond quotidien du pilote atteint. Le calcul local reste disponible.')
 const path=points.map(p=>p.map(n=>n.toFixed(6)).join(',')).join(';')
 const url=new URL('https://api.mapbox.com/directions/v5/mapbox/driving-traffic/'+path)
 url.search=new URLSearchParams({geometries:'geojson',overview:'full',alternatives:'true',annotations:'congestion,congestion_numeric',steps:'true',language:'fr',radiuses:'250;250',access_token:token}).toString()
 try{
  const res=await send(url.toString(),{redirect:'manual',signal:AbortSignal.timeout(8500),cache:'no-store'})
  if([401,403].includes(res.status))return fail(503,'Mapbox refuse le jeton. Vérifiez MAPBOX_TOKEN et ses autorisations.')
  if(res.status===429)return fail(429,'Limite Mapbox atteinte. Réessayez plus tard.')
  const body=await res.json()
  if(['NoRoute','NoSegment'].includes(body.code))return fail(422,'Aucun trajet trouvé. Placez vos repères sur des rues accessibles en voiture.')
  if(!res.ok||body.code!=='Ok'||!Array.isArray(body.routes))return fail(502,'Calcul Mapbox indisponible. Réessayez plus tard.')
  const routes=body.routes.slice(0,3).map(compact).filter(Boolean)
  if(!routes.length)return fail(422,'Aucun tracé exploitable pour ces points.')
  return [200,{routes,at:Date.now()}]
 }catch{return fail(502,'Le service de calcul ne répond pas. Réessayez dans un instant.')}
}
