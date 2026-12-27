// Données en mémoire, distinctes pour les deux sens d'une même voie.
export function trafficStore(){
 const map=new Map(),limits=new Map()
 function purge(now=Date.now()){
  for(const [key,bucket] of map){
   for(const [id,data] of bucket)if(now-data.time>=300000)bucket.delete(id)
   if(!bucket.size)map.delete(key)
  }
 }
 function add(id,points,now=Date.now()){
  if(!Array.isArray(points)||!points.length||points.length>100||!points.every(p=>Array.isArray(p)&&p.length===2&&Number.isInteger(p[0])&&p[0]>=0&&p[0]<179724&&Number.isInteger(p[1])&&p[1]>=1&&p[1]<=100))return 400
  if(now-(limits.get(id)??-Infinity)<4000)return 429
  limits.set(id,now)
  for(const [key,speed] of points){
   if(!map.has(key))map.set(key,new Map())
   map.get(key).set(id,{time:now,speed})
  }
  return 200
 }
 function snapshot(now=Date.now()){
  purge(now)
  const rows=[]
  for(const [key,bucket] of map){
   if(bucket.size<3)continue
   const all=[...bucket.values()].sort((a,b)=>a.speed-b.speed),i=Math.floor(all.length/2)
   const v=(all[i].speed+all[all.length-1-i].speed)/2
   rows.push([key,v,300000+Math.min(...all.map(a=>a.time))-now])
  }
  return {rows}
 }
 return {add,purge,snapshot}
}
