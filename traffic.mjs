import {axes, tiles, roads} from './reseau.mjs'
var TrafficLayer=(()=>{var V=Object.defineProperty;var m=Object.getOwnPropertyDescriptor;var k=Object.getOwnPropertyNames;var E=Object.prototype.hasOwnProperty;var M=(e,t)=>{for(var i in t)V(e,i,{get:t[i],enumerable:!0})},B=(e,t,i,n)=>{if(t&&typeof t=="object"||typeof t=="function")for(let r of k(t))!E.call(e,r)&&r!==i&&V(e,r,{get:()=>t[r],enumerable:!(n=m(t,r))||n.enumerable});return e};var T=e=>B(V({},"__esModule",{value:!0}),e);var O={};M(O,{decode:()=>G});function c(e,t){this.x=e,this.y=t}c.prototype={clone(){return new c(this.x,this.y)},add(e){return this.clone()._add(e)},sub(e){return this.clone()._sub(e)},multByPoint(e){return this.clone()._multByPoint(e)},divByPoint(e){return this.clone()._divByPoint(e)},mult(e){return this.clone()._mult(e)},div(e){return this.clone()._div(e)},rotate(e){return this.clone()._rotate(e)},rotateAround(e,t){return this.clone()._rotateAround(e,t)},matMult(e){return this.clone()._matMult(e)},unit(){return this.clone()._unit()},perp(){return this.clone()._perp()},round(){return this.clone()._round()},mag(){return Math.sqrt(this.x*this.x+this.y*this.y)},equals(e){return this.x===e.x&&this.y===e.y},dist(e){return Math.sqrt(this.distSqr(e))},distSqr(e){let t=e.x-this.x,i=e.y-this.y;return t*t+i*i},angle(){return Math.atan2(this.y,this.x)},angleTo(e){return Math.atan2(this.y-e.y,this.x-e.x)},angleWith(e){return this.angleWithSep(e.x,e.y)},angleWithSep(e,t){return Math.atan2(this.x*t-this.y*e,this.x*e+this.y*t)},_matMult(e){let t=e[0]*this.x+e[1]*this.y,i=e[2]*this.x+e[3]*this.y;return this.x=t,this.y=i,this},_add(e){return this.x+=e.x,this.y+=e.y,this},_sub(e){return this.x-=e.x,this.y-=e.y,this},_mult(e){return this.x*=e,this.y*=e,this},_div(e){return this.x/=e,this.y/=e,this},_multByPoint(e){return this.x*=e.x,this.y*=e.y,this},_divByPoint(e){return this.x/=e.x,this.y/=e.y,this},_unit(){return this._div(this.mag()),this},_perp(){let e=this.y;return this.y=this.x,this.x=-e,this},_rotate(e){let t=Math.cos(e),i=Math.sin(e),n=t*this.x-i*this.y,r=i*this.x+t*this.y;return this.x=n,this.y=r,this},_rotateAround(e,t){let i=Math.cos(e),n=Math.sin(e),r=t.x+i*(this.x-t.x)-n*(this.y-t.y),s=t.y+n*(this.x-t.x)+i*(this.y-t.y);return this.x=r,this.y=s,this},_round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this},constructor:c};c.convert=function(e){if(e instanceof c)return e;if(Array.isArray(e))return new c(+e[0],+e[1]);if(e.x!==void 0&&e.y!==void 0)return new c(+e.x,+e.y);throw new Error("Expected [x, y] or {x, y} point format")};var y=class{constructor(t,i,n,r,s){for(this.properties=Object.create(null),this.extent=n,this.type=0,this.id=void 0,this._pbf=t,this._geometry=-1,this._keys=r,this._values=s;t.pos<i;){let o=t.readVarint();if(o===8)this.id=t.readVarint();else if(o===18){let h=t.readVarint()+t.pos;for(;t.pos<h;){let a=r[t.readVarint()],d=s[t.readVarint()];this.properties[a]=d}}else o===24?this.type=t.readVarint():(o===34&&(this._geometry=t.pos),t.skip(o))}}loadGeometry(){if(this._geometry<0)throw new Error("feature has no geometry");let t=this._pbf;t.pos=this._geometry;let i=t.readVarint()+t.pos,n=[],r,s=1,o=0,h=0,a=0;for(;t.pos<i;){if(o<=0){let d=t.readVarint();if(s=d&7,o=d>>3,o===0)continue}if(o--,s===1)h+=t.readSVarint(),a+=t.readSVarint(),r&&n.push(r),r=[new c(h,a)];else if(s===2)h+=t.readSVarint(),a+=t.readSVarint(),r&&r.push(new c(h,a));else if(s===7)r&&r.push(r[0].clone());else throw new Error(`unknown command ${s}`)}return r&&n.push(r),n}bbox(){if(this._geometry<0)throw new Error("feature has no geometry");let t=this._pbf;t.pos=this._geometry;let i=t.readVarint()+t.pos,n=1,r=0,s=0,o=0,h=1/0,a=-1/0,d=1/0,l=-1/0;for(;t.pos<i;){if(r<=0){let f=t.readVarint();if(n=f&7,r=f>>3,r===0)continue}if(r--,n===1||n===2)s+=t.readSVarint(),o+=t.readSVarint(),s<h&&(h=s),s>a&&(a=s),o<d&&(d=o),o>l&&(l=o);else if(n!==7)throw new Error(`unknown command ${n}`)}return[h,d,a,l]}toGeoJSON(t,i,n){let r=this.extent*Math.pow(2,n),s=this.extent*t,o=this.extent*i,h=this.loadGeometry();function a(u){return[(u.x+s)*360/r-180,360/Math.PI*Math.atan(Math.exp((1-(u.y+o)*2/r)*Math.PI))-90]}function d(u){return u.map(a)}let l;if(this.type===1){let u=[];for(let F of h)u.push(F[0]);let x=d(u);l=u.length===1?{type:"Point",coordinates:x[0]}:{type:"MultiPoint",coordinates:x}}else if(this.type===2){let u=h.map(d);l=u.length===1?{type:"LineString",coordinates:u[0]}:{type:"MultiLineString",coordinates:u}}else if(this.type===3){let u=D(h),x=[];for(let F of u)x.push(F.map(d));l=x.length===1?{type:"Polygon",coordinates:x[0]}:{type:"MultiPolygon",coordinates:x}}else throw new Error("unknown feature type");let f={type:"Feature",geometry:l,properties:this.properties};return this.id!=null&&(f.id=this.id),f}};y.types=["Unknown","Point","LineString","Polygon"];function D(e){let t=e.length;if(t<=1)return[e];let i=[],n,r;for(let s=0;s<t;s++){let o=I(e[s]);o!==0&&(r===void 0&&(r=o<0),r===o<0?(n&&i.push(n),n=[e[s]]):n&&n.push(e[s]))}return n&&i.push(n),i}function I(e){let t=0;for(let i=0,n=e.length,r=n-1,s,o;i<n;r=i++)s=e[i],o=e[r],t+=(o.x-s.x)*(s.y+o.y);return t}var _=class{constructor(t,i){for(this.version=1,this.name="",this.extent=4096,this.length=0,this._pbf=t,this._keys=[],this._values=[],this._features=[],i===void 0&&(i=t.length);t.pos<i;){let n=t.readVarint();n===10?this.name=t.readString():n===18?(this._features.push(t.pos),t.skip(n)):n===26?this._keys.push(t.readString()):n===34?this._values.push(A(t)):n===40?this.extent=t.readVarint():n===120?this.version=t.readVarint():t.skip(n)}this.length=this._features.length}feature(t){if(t<0||t>=this._features.length)throw new Error("feature index out of bounds");this._pbf.pos=this._features[t];let i=this._pbf.readVarint()+this._pbf.pos;return new y(this._pbf,i,this.extent,this._keys,this._values)}};function A(e){let t=null,i=e.readVarint()+e.pos;for(;e.pos<i;){let n=e.readVarint();t=n===10?e.readString():n===21?e.readFloat():n===25?e.readDouble():n===32?e.readVarint(!0):n===40?e.readVarint():n===48?e.readSVarint():n===56?e.readBoolean():(e.skip(n),null)}if(t==null)throw new Error("unknown feature value");return t}var p=class{constructor(t,i=t.length){let n=Object.create(null);for(;t.pos<i;){let r=t.readVarint();if(r===26){let s=new _(t,t.readVarint()+t.pos);s.length&&(n[s.name]=s)}else t.skip(r)}this.layers=n}};var L=12,v=32,P=new TextDecoder,C=0,U=1,S=2,H=5,g=class{constructor(t){this.buf=ArrayBuffer.isView(t)?t:new Uint8Array(t),this.dataView=new DataView(this.buf.buffer,this.buf.byteOffset,this.buf.byteLength),this.pos=0,this.type=0,this._valueStart=-1,this.length=this.buf.length}readFields(t,i,n=this.length){let r;for(;r=this.nextField(n);)t(r,i,this);return i}readMessage(t,i){return this.readFields(t,i,this.readVarint()+this.pos)}readFixed32(){let t=this.dataView.getUint32(this.pos,!0);return this.pos+=4,t}readSFixed32(){let t=this.dataView.getInt32(this.pos,!0);return this.pos+=4,t}readFixed64(){let t=this.dataView.getUint32(this.pos,!0)+this.dataView.getUint32(this.pos+4,!0)*4294967296;return this.pos+=8,t}readSFixed64(){let t=this.dataView.getUint32(this.pos,!0)+this.dataView.getInt32(this.pos+4,!0)*4294967296;return this.pos+=8,t}readFloat(){let t=this.dataView.getFloat32(this.pos,!0);return this.pos+=4,t}readDouble(){let t=this.dataView.getFloat64(this.pos,!0);return this.pos+=8,t}readVarint(t){let i=this.buf,n=i[this.pos++];if(n<128)return n;let r=n&127,s;return s=i[this.pos++],r|=(s&127)<<7,s<128||(s=i[this.pos++],r|=(s&127)<<14,s<128)||(s=i[this.pos++],r|=(s&127)<<21,s<128)?r:(s=i[this.pos],r|=(s&15)<<28,N(r,t,this))}readSVarint(){let t=this.readVarint();return t<4294967296?t>>>1^-(t&1):t%2===1?(t+1)/-2:t/2}readBoolean(){return!!this.readVarint()}readString(){let t=this.readVarint()+this.pos,i=this.pos;return this.pos=t,t-i>=(this.buf[i]<128?L:v)?P.decode(this.buf.subarray(i,t)):R(this.buf,i,t)}readBytes(){let t=this.readVarint()+this.pos,i=this.buf.subarray(this.pos,t);return this.pos=t,i}readPackedVarint(t=[],i){let n=this.readPackedEnd(),r=this.buf,s=this.pos;for(;s<n;){let o=r[s];if(o<128){t.push(o),s++;continue}let h=r[s+1];if(h<128){t.push(o&127|h<<7),s+=2;continue}this.pos=s,t.push(this.readVarint(i)),s=this.pos}return this.pos=s,t}readPackedSVarint(t=[]){let i=this.readPackedEnd();for(;this.pos<i;)t.push(this.readSVarint());return t}readPackedBoolean(t=[]){let i=this.readPackedEnd();for(;this.pos<i;)t.push(this.readBoolean());return t}readPackedFloat(t=[]){let i=this.readPackedEnd();for(;this.pos<i;)t.push(this.readFloat());return t}readPackedDouble(t=[]){let i=this.readPackedEnd();for(;this.pos<i;)t.push(this.readDouble());return t}readPackedFixed32(t=[]){let i=this.readPackedEnd();for(;this.pos<i;)t.push(this.readFixed32());return t}readPackedSFixed32(t=[]){let i=this.readPackedEnd();for(;this.pos<i;)t.push(this.readSFixed32());return t}readPackedFixed64(t=[]){let i=this.readPackedEnd();for(;this.pos<i;)t.push(this.readFixed64());return t}readPackedSFixed64(t=[]){let i=this.readPackedEnd();for(;this.pos<i;)t.push(this.readSFixed64());return t}readPackedEnd(){return this.type===S?this.readVarint()+this.pos:this.pos+1}nextField(t=this.length){if(this.pos===this._valueStart&&this.skip(this.type),this.pos>=t)return 0;let i=this.readVarint();return this.type=i&7,this._valueStart=this.pos,i>>>3}skip(t){let i=t&7;if(i===C)for(;this.buf[this.pos++]>127;);else if(i===S)this.pos=this.readVarint()+this.pos;else if(i===H)this.pos+=4;else if(i===U)this.pos+=8;else throw new Error(`Unimplemented type: ${i}`)}};function N(e,t,i){let n=i.buf,r,s;if(s=n[i.pos++],r=(s&112)>>4,s<128||(s=n[i.pos++],r|=(s&127)<<3,s<128)||(s=n[i.pos++],r|=(s&127)<<10,s<128)||(s=n[i.pos++],r|=(s&127)<<17,s<128)||(s=n[i.pos++],r|=(s&127)<<24,s<128)||(s=n[i.pos++],r|=(s&1)<<31,s<128))return w(e,r,t);throw new Error("Expected varint not more than 10 bytes")}function w(e,t,i){return i?t*4294967296+(e>>>0):(t>>>0)*4294967296+(e>>>0)}function R(e,t,i){let n="";for(let r=t;r<i;r++){let s=e[r];if(s>127){let o=e[r+1]^128,h=e[r+2]^128;if(s>=194&&s<224&&o<64&&r+1<i)s=(s&31)<<6|o,r++;else if((s&240)===224&&o<64&&h<64&&r+2<i&&(s=(s&15)<<12|o<<6|h)>=2048&&(s<55296||s>57343))r+=2;else return P.decode(e.subarray(t,i))}n+=String.fromCharCode(s)}return n}function G(e,t,i){let n=[],r=new p(new g(e)).layers.traffic;if(!r)return n;let s=a=>((t+a)*360/4096-180-27.48)*108980,o=a=>(-Math.atan(Math.sinh(Math.PI*(1-2*(i+a)/4096)))*180/Math.PI-11.66)*110620,h=new Map([["low",1],["moderate",2],["heavy",3],["severe",4]]);for(let a=0;a<r.length;a++){let d=r.feature(a),l=h.get(d.properties.congestion);if(!(!l&&d.properties.closed!=="yes"||d.type!==2))for(let f of d.loadGeometry()){let u=f.map(x=>[s(x.x/d.extent),o(x.y/d.extent)]);u.length>=2&&n.push([d.properties.closed==="yes"?5:l,u])}}return n}return T(O);})();

async function readTile(r,x,y){
 if(r.status===204||r.status===404&&/Tile (does not exist|not found)/i.test(await r.text()))return []
 if(!r.ok)throw Error('Mapbox · '+r.status)
 let bytes=new Uint8Array(await r.arrayBuffer())
 if(bytes[0]===31&&bytes[1]===139)bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 if(!bytes.length)return []
 if(bytes.length>2500000)throw Error('Tuile trop volumineuse')
 return TrafficLayer.decode(bytes,x,y)
}
// Each ID references an existing OSM segment and a direction. Never share route vertices.
const TTL=480000
const corridors=new Set(axes.flatMap(a=>a[3].flat()))
const mainIDs=new Set([...corridors].map(e=>e>>1))
const allRoads=new Map(roads.map(a=>[a[0],a]))
let spatial
function prepare(){
 if(spatial)return
 spatial=new Map()
 for(const r of roads){
  const [id,x,y,X,Y,one]=r,dx=X-x,dy=Y-y,len=Math.hypot(dx,dy)
  const n=Math.ceil(len/24),obj={id,x,y,dx,dy,len,one}
  let last=null
  for(let i=0;i<=n;i++){
   const code=Math.floor((x+dx*i/n)/52)*10000+Math.floor((y+dy*i/n)/52)
   if(code!==last){if(!spatial.has(code))spatial.set(code,[]);spatial.get(code).push(obj);last=code}
  }
 }
}
// Match by alignment, offset and orientation. Reject ambiguous parallel roads.
function snap(x,y,ux,uy){
 let best=6.5,second=Infinity,hit=null
 const bucket=Math.floor(x/52)*10000+Math.floor(y/52)
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const list=spatial.get(bucket+i*10000+j)
  if(!list)continue
  for(const r of list){
   if(hit?.r===r)continue
   const dot=(ux*r.dx+uy*r.dy)/r.len
   if(Math.abs(dot)<.966||dot<0&&r.one)continue
   const a=x-r.x,b=y-r.y,t=(a*r.dx+b*r.dy)/r.len
   if(t<0||t>r.len)continue
   const off=Math.abs(a*r.dy-b*r.dx)/r.len
   if(off<best){if(hit)second=best;best=off;hit={r,id:r.id*2+Number(dot<0),t,dot}}
   else second=Math.min(second,off)
  }
 }
 return hit&&second-best>2.5?hit:null
}
function projectPart(a,b,fn){
 const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)
 if(!Number.isFinite(d)||d<.5||d>2500)return false
 const n=Math.max(2,Math.ceil(d/9)),step=d/n
 for(let j=0;j<n;j++){
  const h=snap(a[0]+dx*(j+.5)/n,a[1]+dy*(j+.5)/n,dx/d,dy/d)
  if(fn(h,step)===false)return false
 }
 return true
}
function collect(parts,onlyAxes){
 prepare()
 const acc=new Map()
 let budget=70000
 for(const [v,points] of parts){
  if(v<1||v>5||!Number.isInteger(v))continue
  for(let i=1;i<points.length;i++)projectPart(points[i-1],points[i],(h,step)=>{
   if(--budget<0)throw Error('Zone trop dense')
   if(!h||onlyAxes&&!mainIDs.has(h.r.id))return
   if(!acc.has(h.id))acc.set(h.id,[])
   const half=step*Math.abs(h.dot)*.5
   acc.get(h.id).push([Math.max(0,h.t-half),Math.min(h.r.len,h.t+half),v,h.r.len])
  })
 }
 const out=[]
 for(const [id,ranges] of acc){
  ranges.sort((a,b)=>a[0]-b[0])
  let end=0,cov=0,level=ranges[0][2],len=ranges[0][3]
  for(const [a,b,v] of ranges){
   cov+=Math.max(0,b-Math.max(a,end));end=Math.max(end,b)
   if(v!==level)level=0
  }
  if(level&&cov>=.83*len)out.push([id,level])
 }
 return out.sort((a,b)=>a[0]-b[0])
}
function valueAlong(a,b,values){
 if(!values.size)return 0
 prepare()
 let v=0
 const valid=projectPart(a,b,h=>{
  const m=h&&values.get(h.id)
  if(!m||m===5||(v&&v!==m))return false
  v=m
 })
 return valid?v:0
}
function histogram(parts){
 const counts=[0,0,0,0,0,0]
 for(const [v] of parts)counts[v]++
 return counts
}
// Aucun téléchargement automatique. L’alarme ne fait que supprimer les états expirés.
export class Traffic {
 constructor(hub){this.db=hub.ctx.storage;this.env=hub.env}
 get allowed(){return this.env.RV_TRAFFIC_MODE==='trajets'}
 get extra(){return this.allowed}
 async status(admin){
  const now=Date.now(),cfg=await this.db.get('rv:demand')
  const active=this.allowed&&cfg?.active===true
  const addition=active?(await this.db.get('rv:recent')||[]).filter(r=>r[2]>now):[]
  const key=(this.env.rv_mapbox_public||this.env.RV_MAPBOX_PUBLIC)?.trim()
  return {now,active,canStart:admin&&this.allowed,admin,extra:active,
   key:!active&&key?.startsWith('pk.')&&key!==this.env.MAPBOX_TOKEN?.trim()?key:'',
   rows:[],at:0,addon:addition.map(([id,v,until])=>[id,v,until-now])}
 }
 async control(admin,op){
  if(!admin||!['start','stop'].includes(op)||op==='start'&&!this.allowed)return [403,{}]
  await this.db.transaction(async tx=>{
   const cfg=await tx.get('rv:demand')
   if(op==='start'&&cfg?.active)return
   await tx.put('rv:demand',{active:op==='start',generation:(cfg?.generation||0)+1})
   await tx.delete(['rv:recent','rv:extra','rv:base','rv:cfg'])
   await tx.deleteAlarm()
  })
  return [200,await this.status(true)]
 }
 async tick(){
  await this.db.transaction(async tx=>{
   await tx.delete(['rv:cfg','rv:base','rv:extra'])
   const now=Date.now()
   const rows=this.allowed?(await tx.get('rv:recent')||[]).filter(r=>r[2]>now):[]
   if(rows.length){await tx.put('rv:recent',rows);await tx.setAlarm(Math.min(...rows.map(r=>r[2])))}
   else await tx.delete('rv:recent')
  })
 }
 async augment(routes){
  if(!this.extra)return
  const before=await this.db.get('rv:demand')
  if(!before?.active||before.error)return
  const parts=[]
  for(const r of routes){
   const pts=r.line.map(([x,y])=>[(x-27.48)*108980,(-y-11.66)*110620])
   let len=0
   for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],v=r.levels[i-1]
    len+=Math.hypot(a[0]-b[0],a[1]-b[1])
    if(!v||len<550||r.distance-len<500)continue
    if([a,b].some(p=>[pts[0],pts.at(-1)].some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<500)))continue
    parts.push([v,[a,b]])
   }
  }
  const known=collect(parts,false).filter(([id])=>{
   const [,x,y,X,Y]=allRoads.get(id>>1)
   return Math.hypot(X-x,Y-y)>=12
  })
  if(!known.length)return
  const now=Date.now(),expiry=Math.floor(now/60000)*60000+TTL
  await this.db.transaction(async tx=>{
   const cfg=await tx.get('rv:demand')
   if(!cfg?.active||cfg.generation!==before.generation)return
   const map=new Map((await tx.get('rv:recent')||[]).filter(r=>r[2]>now).map(r=>[r[0],r]))
   for(const [id,v] of known)map.set(id,[id,v,expiry])
   const list=Array.from(map.values()).sort((a,b)=>b[2]-a[2]||a[0]-b[0]).slice(0,1200).sort((a,b)=>a[0]-b[0])
   await tx.put('rv:recent',list);await tx.setAlarm(Math.min(...list.map(r=>r[2])))
  })
 }
}

/*
pbf
Copyright (c) 2026, Mapbox
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this
  list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice,
  this list of conditions and the following disclaimer in the documentation
  and/or other materials provided with the distribution.

* Neither the name of pbf nor the names of its
  contributors may be used to endorse or promote products derived from
  this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

@mapbox/point-geometry
Copyright (c) 2024, Mapbox

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

@mapbox/vector-tile
Copyright (c) 2024, Mapbox

All rights reserved.

Redistribution and use in source and binary forms, with or without modification,
are permitted provided that the following conditions are met:

    * Redistributions of source code must retain the above copyright notice,
      this list of conditions and the following disclaimer.
    * Redistributions in binary form must reproduce the above copyright notice,
      this list of conditions and the following disclaimer in the documentation
      and/or other materials provided with the distribution.
    * Neither the name of Mapbox nor the names of its contributors
      may be used to endorse or promote products derived from this software
      without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
"AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR
CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL,
EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO,
PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR
PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF
LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING
NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

*/
