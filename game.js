(() => {
'use strict';
const canvas = document.querySelector('#world');
const gl = canvas.getContext('webgl', {antialias:false, alpha:false});
if (!gl) { document.querySelector('#overlay section').innerHTML = '<h2>WebGL unavailable</h2><p>Enable WebGL in your browser to play.</p>'; return; }
const $ = s => document.querySelector(s);
const blocks = [
  {name:'Grass', faces:[1,1,0,2,1,1], icon:0},
  {name:'Dirt', faces:[2,2,2,2,2,2], icon:2},
  {name:'Stone', faces:[3,3,3,3,3,3], icon:3},
  {name:'Wood', faces:[4,4,5,5,4,4], icon:4},
  {name:'Sand', faces:[6,6,6,6,6,6], icon:6},
  {name:'Leaves', faces:[7,7,7,7,7,7], icon:7},
  {name:'Wood Planks', faces:[8,8,8,8,8,8], icon:8},
  {name:'Crafting Table', faces:[9,9,10,8,9,9], icon:9}
];
// A small nearest-neighbor atlas, generated locally.
const atlas = document.createElement('canvas'); atlas.width=256; atlas.height=16;
const ctx=atlas.getContext('2d');
const colors=[[91,157,59],[120,91,60],[122,88,60],[125,129,132],[120,85,48],[151,112,66],[215,199,143],[55,119,48],[177,133,78],[139,91,49],[184,130,72],[237,232,211],[229,166,49],[183,58,49],[43,39,36]];
function noise(x,y,s) { let n=Math.imul(x+31*s,374761393)+Math.imul(y+17*s,668265263); n=Math.imul(n^(n>>>13),1274126177); return ((n^(n>>>16))>>>0)/4294967296; }
for(let t=0;t<colors.length;t++) for(let y=0;y<16;y++) for(let x=0;x<16;x++) {
  let c=colors[t], v=(noise(x,y,t)-.5)*30+(noise(x>>1,y>>1,t+9)-.5)*18;
  if(t===1 && y<3+Math.floor(noise(x,0,22)*3)) c=colors[0];
  if(t===4) v+=(x%4===0?-22:0);
  if(t===5) { const r=Math.max(Math.abs(x-7.5),Math.abs(y-7.5)); v+=Math.floor(r)%3===0?-28:5; }
  if(t===8 && (y%4===0 || (x+(Math.floor(y/4)%2)*8)%16===0))v-=40;
  if(t===9 && (x<3||x>12||y===0||y===5||y===6))v-=38;
  if(t===10 && (x%5===0||y%5===0||x===15||y===15))v-=45;
  ctx.fillStyle='rgb('+c.map(a=>Math.max(0,Math.min(255,Math.round(a+v)))).join(',')+')'; ctx.fillRect(t*16+x,y,1,1);
}
const toolItems=[
 {name:'Stick',shape:'stick'},
 {name:'Wooden Pickaxe',shape:'pick',material:'wood',tool:'pick'},
 {name:'Stone Pickaxe',shape:'pick',material:'stone',tool:'pick'},
 {name:'Wooden Axe',shape:'axe',material:'wood',tool:'axe'},
 {name:'Stone Axe',shape:'axe',material:'stone',tool:'axe'},
 {name:'Wooden Shovel',shape:'shovel',material:'wood',tool:'shovel'},
 {name:'Stone Shovel',shape:'shovel',material:'stone',tool:'shovel'},
 {name:'Wooden Sword',shape:'sword',material:'wood',tool:'sword'},
 {name:'Stone Sword',shape:'sword',material:'stone',tool:'sword'},
 {name:'Chicken Meat',shape:'food',food:4}
];
const items=[...blocks,...toolItems];
// Recipes are matched after trimming empty outer rows and columns.
const ingredients={W:4,P:7,C:3,S:9};
const recipes=[
 {id:7,count:4,pattern:['W'],name:'Wood Planks'},
 {id:9,count:4,pattern:['P','P'],name:'Sticks'},
 {id:8,count:1,pattern:['PP','PP'],name:'Crafting Table'},
 {id:10,count:1,pattern:['PPP',' S ',' S '],name:'Wooden Pickaxe'},
 {id:11,count:1,pattern:['CCC',' S ',' S '],name:'Stone Pickaxe'},
 {id:12,count:1,pattern:['PP','PS',' S'],mirror:true,name:'Wooden Axe'},
 {id:13,count:1,pattern:['CC','CS',' S'],mirror:true,name:'Stone Axe'},
 {id:14,count:1,pattern:['P','S','S'],name:'Wooden Shovel'},
 {id:15,count:1,pattern:['C','S','S'],name:'Stone Shovel'},
 {id:16,count:1,pattern:['P','P','S'],name:'Wooden Sword'},
 {id:17,count:1,pattern:['C','C','S'],name:'Stone Sword'}
];
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));return s;}
const program=gl.createProgram();
gl.attachShader(program,shader(gl.VERTEX_SHADER,`
attribute vec3 pos; attribute vec2 uv; attribute float shade;
uniform vec3 eye, rightV, upV, forwardV; uniform float aspect;
varying vec2 tex; varying float light; varying float dist;
void main(){vec3 p=pos-eye; float z=dot(p,forwardV);
gl_Position=vec4(dot(p,rightV)*1.35/aspect,dot(p,upV)*1.35,z*1.0008-0.10004,z);
tex=uv; light=shade; dist=length(p);}
`));
gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
precision mediump float; uniform sampler2D atlas;
varying vec2 tex; varying float light; varying float dist;
void main(){vec3 c=texture2D(atlas,tex).rgb*light;
float fog=smoothstep(24.0,46.0,dist);
gl_FragColor=vec4(mix(c,vec3(0.62,0.80,0.94),fog),1.0);}
`));
gl.linkProgram(program); if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
gl.useProgram(program);
const uniforms={}; for(const n of ['eye','rightV','upV','forwardV','aspect']) uniforms[n]=gl.getUniformLocation(program,n);
const attrs=['pos','uv','shade'].map(n=>gl.getAttribLocation(program,n));
const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
const WORLD_HALF=96, BOTTOM=-24, CEILING=80, CHUNK=16, VIEW=3;
const world=new Map(), vegetation=new Map(), chunks=new Map(), dirtyChunks=new Set();
const heights=new Int16Array(WORLD_HALF*2*WORLD_HALF*2);
const key=(x,y,z)=>x+','+y+','+z, chunkKey=(x,z)=>x+','+z;
let seed=1,resetChunks=true,chickens=[],attackCooldown=0;
function inside(x,z){return x>=-WORLD_HALF&&x<WORLD_HALF&&z>=-WORLD_HALF&&z<WORLD_HALF;}
function heightAt(x,z){return inside(x,z)?heights[(x+WORLD_HALF)*(WORLD_HALF*2)+z+WORLD_HALF]:BOTTOM-1;}
function baseBlock(x,y,z){
 if(!inside(x,z)||y<BOTTOM)return 0;
 const h=heightAt(x,z);
 if(y>h)return vegetation.get(key(x,y,z))||0;
 return y===h?1:y>=h-3?2:3;
}
function get(x,y,z){const k=key(x,y,z);return world.has(k)?world.get(k):baseBlock(x,y,z);}
function markChunk(x,z){dirtyChunks.add(chunkKey(Math.floor(x/CHUNK),Math.floor(z/CHUNK)));}
function set(x,y,z,b){
 if(!inside(x,z)||y<BOTTOM||y>CEILING)return false;
 const k=key(x,y,z);
 if(b===baseBlock(x,y,z))world.delete(k);else world.set(k,b);
 markChunk(x,z);if(x%CHUNK===0)markChunk(x-1,z);if((x+1)%CHUNK===0)markChunk(x+1,z);
 if(z%CHUNK===0)markChunk(x,z-1);if((z+1)%CHUNK===0)markChunk(x,z+1);
 return true;
}
function smoothNoise(x,z,scale,s){
 const a=x/scale,b=z/scale,ix=Math.floor(a),iz=Math.floor(b);
 const smooth=t=>t*t*(3-2*t),u=smooth(a-ix),v=smooth(b-iz);
 const sample=(dx,dz)=>noise(ix+dx,iz+dz,s);
 return (sample(0,0)*(1-u)+sample(1,0)*u)*(1-v)+(sample(0,1)*(1-u)+sample(1,1)*u)*v;
}
function generateWorld(){
 world.clear();vegetation.clear();dirtyChunks.clear();resetChunks=true;chickens=[];attackCooldown=0;
 for(let x=-WORLD_HALF;x<WORLD_HALF;x++)for(let z=-WORLD_HALF;z<WORLD_HALF;z++){
  const broad=smoothNoise(x,z,40,seed),hills=smoothNoise(x,z,19,seed+17),detail=smoothNoise(x,z,8,seed+39);
  heights[(x+WORLD_HALF)*(WORLD_HALF*2)+z+WORLD_HALF]=Math.round(-3+19*broad+7*hills+2*detail);
 }
 // One possible tree per 8-block cell keeps trunks separated.
 for(let gx=-WORLD_HALF;gx<WORLD_HALF;gx+=8)for(let gz=-WORLD_HALF;gz<WORLD_HALF;gz+=8){
  if(noise(gx,gz,seed+51)<.38)continue;
  const x=gx+2+Math.floor(noise(gx,gz,seed+52)*4),z=gz+2+Math.floor(noise(gx,gz,seed+53)*4);
  if(Math.hypot(x,z-5)<5)continue;
  const h=heightAt(x,z),tall=4+Math.floor(noise(x,z,seed+54)*2);
  for(let y=h+1;y<=h+tall;y++)vegetation.set(key(x,y,z),4);
  for(let y=h+tall-1;y<=h+tall+1;y++){const radius=y===h+tall+1?1:2;
   for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++){
    if(Math.abs(dx)===radius&&Math.abs(dz)===radius&&noise(x+dx,z+dz,seed+55)<.65)continue;
    const k=key(x+dx,y,z+dz);if(!vegetation.has(k))vegetation.set(k,6);
   }
  }
 }
 function addChicken(x,z){
  if(!inside(x,z))return;
  const y=heightAt(x,z)+1;
  if(get(x,y,z)||get(x,y+1,z))return;
  chickens.push({x:x+.5,y,z:z+.5,yaw:noise(x,z,seed+65)*Math.PI*2,hp:3,turn:1+noise(x,z,seed+66)*3,flash:0,walk:0});
 }
 for(const [x,z] of [[3,3],[-3,2],[2,-2]])addChicken(x,z);
 for(let x=-WORLD_HALF+6;x<WORLD_HALF-5;x+=12)for(let z=-WORLD_HALF+6;z<WORLD_HALF-5;z+=12){
  if(Math.hypot(x,z-5)<10||noise(x,z,seed+67)<.43)continue;
  addChicken(x+Math.floor(noise(x,z,seed+68)*5)-2,z+Math.floor(noise(x,z,seed+69)*5)-2);
 }
}
seed=Math.floor(Math.random()*1000000);
generateWorld();
// Face order: +X, -X, +Y, -Y, +Z, -Z.
const faces=[
 {d:[1,0,0],v:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]],l:.78},
 {d:[-1,0,0],v:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],l:.78},
 {d:[0,1,0],v:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],l:1},
 {d:[0,-1,0],v:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],l:.55},
 {d:[0,0,1],v:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],l:.87},
 {d:[0,0,-1],v:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]],l:.87}
];
function buildChunk(cx,cz){
 const out=[], x0=cx*CHUNK,z0=cz*CHUNK;
 function emit(x,y,z){
  const b=get(x,y,z);if(!b)return;
  faces.forEach((f,i)=>{if(get(x+f.d[0],y+f.d[1],z+f.d[2]))return;
   const t=blocks[b-1].faces[i], u0=(t*16+.05)/atlas.width,u1=(t*16+15.95)/atlas.width;
   const uv=[[u0,15.95/16],[u1,15.95/16],[u1,.05/16],[u0,.05/16]];
   for(const j of [0,1,2,0,2,3]){const v=f.v[j];out.push(x+v[0],y+v[1],z+v[2],...uv[j],f.l);}
  });
 }
 // Only the surface band can be visible in unmodified terrain.
 function band(x,z){
  const h=heightAt(x,z);
  return [Math.max(BOTTOM,Math.min(h,heightAt(x-1,z),heightAt(x+1,z),heightAt(x,z-1),heightAt(x,z+1))-1),h+9];
 }
 for(let x=x0;x<x0+CHUNK;x++)for(let z=z0;z<z0+CHUNK;z++){
  if(!inside(x,z))continue;
  const [lo,hi]=band(x,z);for(let y=lo;y<=hi;y++)emit(x,y,z);
 }
 // Edits outside the surface band may expose deeper blocks or add high blocks.
 const extra=new Set();
 for(const k of world.keys()){
  const [x,y,z]=k.split(',').map(Number);
  for(const d of [[0,0,0],...faces.map(f=>f.d)]){
   const a=x+d[0],b=y+d[1],c=z+d[2];
   if(a<x0||a>=x0+CHUNK||c<z0||c>=z0+CHUNK||!inside(a,c))continue;
   const [lo,hi]=band(a,c);if(b<lo||b>hi)extra.add(key(a,b,c));
  }
 }
 for(const k of extra)emit(...k.split(',').map(Number));
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.STATIC_DRAW);
 return {buffer,count:out.length/6,cx,cz};
}
function rebuild(){
 if(resetChunks){
  for(const chunk of chunks.values())gl.deleteBuffer(chunk.buffer);
  chunks.clear();dirtyChunks.clear();resetChunks=false;return;
 }
 for(const k of dirtyChunks){
  const old=chunks.get(k);if(!old)continue;
  gl.deleteBuffer(old.buffer);chunks.set(k,buildChunk(old.cx,old.cz));
 }
 dirtyChunks.clear();
}
function updateChunks(x,z){
 const cx=Math.floor(x/CHUNK),cz=Math.floor(z/CHUNK),needed=[];
 for(let a=cx-VIEW;a<=cx+VIEW;a++)for(let b=cz-VIEW;b<=cz+VIEW;b++){
  if(!inside(a*CHUNK,b*CHUNK))continue;
  const k=chunkKey(a,b);if(!chunks.has(k))needed.push({a,b,k,d:(a-cx)**2+(b-cz)**2});
 }
 needed.sort((a,b)=>a.d-b.d);
 for(const n of needed.slice(0,3))chunks.set(n.k,buildChunk(n.a,n.b));
 for(const [k,c] of chunks)if(Math.abs(c.cx-cx)>VIEW+1||Math.abs(c.cz-cz)>VIEW+1){gl.deleteBuffer(c.buffer);chunks.delete(k);}
}
function drawChunks(x,z){
 const cx=Math.floor(x/CHUNK),cz=Math.floor(z/CHUNK);
 for(const c of chunks.values()){
  if(Math.abs(c.cx-cx)>VIEW||Math.abs(c.cz-cz)>VIEW)continue;
  gl.bindBuffer(gl.ARRAY_BUFFER,c.buffer);
  attrs.forEach((a,i)=>gl.vertexAttribPointer(a,[3,2,1][i],gl.FLOAT,false,24,[0,12,20][i]));
  gl.drawArrays(gl.TRIANGLES,0,c.count);
 }
}
rebuild();
attrs.forEach(a=>gl.enableVertexAttribArray(a));
gl.enable(gl.DEPTH_TEST);
const player={x:.5,y:heightAt(0,5)+1.001,z:5.5,vy:0,yaw:0,pitch:-.12,ground:false};
const keys=new Set();let selected=0, locked=false, mode='survival', started=false;
function prefersTouch(){
 const coarse=typeof window.matchMedia==='function'&&window.matchMedia('(pointer: coarse)').matches;
 const fine=typeof window.matchMedia==='function'&&window.matchMedia('(pointer: fine)').matches;
 const points=typeof navigator!=='undefined'&&navigator.maxTouchPoints>0;
 const mobile=typeof navigator!=='undefined'&&/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||'');
 return coarse||(points&&!fine)||mobile;
}
let touchMode=prefersTouch(),touchMove={x:0,y:0},touchJump=false,lookPointer=null,stickPointer=null,singleMode=false;
const touchReleases=[];
function syncTouchUI(){
 if(document.body)document.body.classList.toggle('touchMode',touchMode);
 $('#touchControls').hidden=!touchMode||!locked||inventoryOpen;
}
function setInputMode(){
 const choice=$('#inputMode').value;
 touchMode=choice==='touch'||(choice!=='desktop'&&prefersTouch());
 syncTouchUI();
}
let inventory=Array(36).fill(null), health=20, fallTop=null, drops=[];
let craftGrid=Array(9).fill(null);
let inventoryOpen=false, movingSlot=null, leftHeld=false, breakCell=null, breakTime=0;
let noticeUntil=0;
function notify(message){$('#notice').textContent=message;noticeUntil=performance.now()+1800;}
const hotbar=$('#hotbar');
function select(n){selected=(n+9)%9;refreshBar();}
function refreshBar(){
 [...hotbar.children].forEach((el,i)=>{
  el.classList.toggle('active',i===selected);
  paintSlot(el,inventory[i]);
 });
 const item=inventory[selected]&&items[inventory[selected].id-1];
 $('#selected').textContent=item?item.name+(item.food?' · Right click to eat':''):'Empty slot';
}
function toolIcon(item){
 const tile=document.createElement('canvas');tile.width=tile.height=16;
 const c=tile.getContext('2d'),wood='#936331',edge='#56391f',metal=item.material==='stone'?'#a2a9ae':'#d3a25f';
 function pixel(x,y,color){c.fillStyle=color;c.fillRect(x,y,1,1);}
 function line(x,y,ex,ey,color,thick=1){
  const steps=Math.max(Math.abs(ex-x),Math.abs(ey-y),1);
  for(let i=0;i<=steps;i++){const a=Math.round(x+(ex-x)*i/steps),b=Math.round(y+(ey-y)*i/steps);
   for(let dx=0;dx<thick;dx++)for(let dy=0;dy<thick;dy++)pixel(a+dx,b+dy,color);
  }
 }
 if(item.shape==='food'){
  line(3,13,7,9,'#e8d9b7',3);
  for(let y=2;y<12;y++)for(let x=5;x<15;x++){
   const d=((x-10)/5)**2+((y-7)/5)**2;
   if(d<1)pixel(x,y,d>.72?'#873c36':y<6?'#f3a09a':'#d86a62');
  }
 }
 else if(item.shape==='stick'){line(3,12,12,3,edge,2);line(3,12,12,3,wood);pixel(10,4,'#c49351');}
 else{
  line(2,13,10,5,edge,2);line(2,13,10,5,wood);
  if(item.shape==='pick'){line(5,3,11,3,edge,2);line(11,3,13,8,edge,2);line(5,3,11,3,metal);line(11,3,13,8,metal);}
  if(item.shape==='axe'){line(8,3,13,6,edge,3);line(8,3,13,6,metal,2);line(10,5,12,8,metal,2);}
  if(item.shape==='shovel'){line(10,3,13,5,edge,3);line(10,3,13,5,metal,2);}
  if(item.shape==='sword'){line(6,9,13,2,edge,3);line(6,9,13,2,metal,2);line(4,8,8,12,edge,2);line(4,8,8,12,metal);}
 }
 return tile.toDataURL();
}
const icons=[...blocks.map(b=>{const tile=document.createElement('canvas');tile.width=tile.height=16;tile.getContext('2d').drawImage(atlas,b.icon*16,0,16,16,0,0,16,16);return tile.toDataURL();}),...toolItems.map(toolIcon)];
function makeSlot(label){
 const el=document.createElement('div');el.className='slot';
 const icon=document.createElement('i'),keyLabel=document.createElement('small'),amount=document.createElement('strong');
 keyLabel.textContent=label;amount.className='amount';el.append(icon,keyLabel,amount);return el;
}
function paintSlot(el,stack){
 el.classList.toggle('empty',!stack);
 const icon=el.querySelector('i'),amount=el.querySelector('.amount');
 icon.style.backgroundImage=stack?'url('+icons[stack.id-1]+')':'';
 amount.textContent=stack&&mode==='survival'?stack.count:'';
 el.title=stack?items[stack.id-1].name:'Empty slot';
}
for(let i=0;i<9;i++){
 const el=makeSlot(i+1);hotbar.append(el);
 el.addEventListener('click',()=>{if(touchMode&&locked)select(i);});
}
const inventorySlots=[];
for(let i=0;i<36;i++){
 const el=makeSlot(i<9?i+1:'');inventorySlots.push(el);
 $('#'+(i<9?'inventoryHotbar':'backpackGrid')).append(el);
 el.addEventListener('click',()=>moveStack(i));
 el.addEventListener('contextmenu',e=>{e.preventDefault();placeOne(i);});
}
const craftSlots=[];
for(let i=0;i<9;i++){
 const el=makeSlot('');craftSlots.push(el);$('#craftGrid').append(el);
 el.addEventListener('click',()=>moveStack(i+36));
 el.addEventListener('contextmenu',e=>{e.preventDefault();placeOne(i+36);});
}
function trimPattern(matrix){
 let minX=3,minY=3,maxX=-1,maxY=-1;
 matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}}));
 if(maxX<0)return [];
 return matrix.slice(minY,maxY+1).map(row=>row.slice(minX,maxX+1));
}
function matchRecipe(){
 const actual=trimPattern([0,1,2].map(y=>[0,1,2].map(x=>craftGrid[y*3+x]?.id||0)));
 if(!actual.length)return null;
 for(const recipe of recipes){
  const expected=recipe.pattern.map(row=>[...row].map(c=>ingredients[c]||0));
  const equal=matrix=>matrix.length===actual.length&&matrix.every((row,y)=>row.length===actual[y].length&&row.every((id,x)=>id===actual[y][x]));
  if(equal(expected)||(recipe.mirror&&equal(expected.map(row=>[...row].reverse()))))return recipe;
 }
 return null;
}
function returnGrid(slots,grid){
 for(const s of grid)if(s&&!insertItems(slots,s.id,s.count))return false;
 return true;
}
function fillRecipe(recipe){
 const slots=inventory.map(s=>s&&{...s}),grid=Array(9).fill(null);
 if(!returnGrid(slots,craftGrid)){ $('#craftStatus').textContent='Make room in your inventory first.';return; }
 for(let y=0;y<recipe.pattern.length;y++)for(let x=0;x<recipe.pattern[y].length;x++){
  const id=ingredients[recipe.pattern[y][x]];if(!id)continue;
  const stack=slots.find(s=>s&&s.id===id);
  if(!stack){$('#craftStatus').textContent='Missing ingredients for '+recipe.name+'.';return;}
  grid[y*3+x]={id,count:1};if(!--stack.count)slots[slots.indexOf(stack)]=null;
 }
 inventory=slots;craftGrid=grid;movingSlot=null;refreshBar();renderInventory();
}
function craftResult(){
 const recipe=matchRecipe();if(!recipe)return;
 if(!insertItems(inventory,recipe.id,recipe.count)){ $('#craftStatus').textContent='Inventory full. Make room for the result.';return; }
 craftGrid=craftGrid.map(s=>s&&s.count>1?{id:s.id,count:s.count-1}:null);
 movingSlot=null;refreshBar();renderInventory();
}
$('#craftResult').addEventListener('click',craftResult);
for(const recipe of recipes){
 const button=document.createElement('button');button.className='recipeButton';
 const icon=document.createElement('i');icon.style.backgroundImage='url('+icons[recipe.id-1]+')';
 const text=document.createElement('span');text.textContent=recipe.name;
 const needs=document.createElement('small'),totals=new Map();
 for(const row of recipe.pattern)for(const c of row)if(ingredients[c])totals.set(ingredients[c],(totals.get(ingredients[c])||0)+1);
 needs.textContent=[...totals].map(([id,n])=>n+' '+items[id-1].name).join(' + ')+' → '+recipe.count;
 button.append(icon,text,needs);
 button.title='Click to fill the grid';
 button.addEventListener('click',()=>fillRecipe(recipe));$('#recipeBook').append(button);
}
function renderInventory(){
 inventorySlots.forEach((el,i)=>{paintSlot(el,inventory[i]);el.classList.toggle('moving',i===movingSlot);});
 craftSlots.forEach((el,i)=>{paintSlot(el,craftGrid[i]);el.classList.toggle('moving',i+36===movingSlot);});
 const recipe=matchRecipe();paintSlot($('#craftResult'),recipe?{id:recipe.id,count:recipe.count}:null);
 $('#craftResult').classList.toggle('ready',!!recipe);
 $('#craftStatus').textContent=recipe?recipe.name+' × '+recipe.count:'Choose a recipe or arrange ingredients.';
}
function slotAt(i){return i<36?inventory[i]:craftGrid[i-36];}
function putSlot(i,stack){if(i<36)inventory[i]=stack;else craftGrid[i-36]=stack;}
function moveStack(i){
 if(singleMode){singleMode=false;$('#singleItem').textContent='Place one item';placeOne(i);return;}
 if(movingSlot===null){if(slotAt(i))movingSlot=i;}
 else if(movingSlot===i)movingSlot=null;
 else{
  const a=slotAt(movingSlot),b=slotAt(i);
  if(b&&a.id===b.id&&mode==='survival'){
   const n=Math.min(64-b.count,a.count);b.count+=n;a.count-=n;if(!a.count)putSlot(movingSlot,null);
  }else{putSlot(movingSlot,b);putSlot(i,a);}
  movingSlot=null;
 }
 refreshBar();renderInventory();
}
$('#singleItem').addEventListener('click',()=>{
 if(movingSlot===null){$('#craftStatus').textContent='Select a stack first.';return;}
 singleMode=!singleMode;$('#singleItem').textContent=singleMode?'Tap destination slot':'Place one item';
});
function placeOne(i){
 if(movingSlot===null||movingSlot===i)return;
 const a=slotAt(movingSlot),b=slotAt(i);if(!a||(b&&(b.id!==a.id||b.count>=64)))return;
 if(b)b.count++;else putSlot(i,{id:a.id,count:1});
 if(!--a.count){putSlot(movingSlot,null);movingSlot=null;}
 refreshBar();renderInventory();
}
function insertItems(slots,id,count){
 // Check capacity first so a failed craft never consumes ingredients.
 const capacity=slots.reduce((n,s)=>n+(!s?64:s.id===id?64-s.count:0),0);
 if(capacity<count)return false;
 for(const s of slots)if(s&&s.id===id&&s.count<64){const n=Math.min(64-s.count,count);s.count+=n;count-=n;if(!count)return true;}
 for(let i=0;i<slots.length&&count;i++)if(!slots[i]){const n=Math.min(64,count);slots[i]={id,count:n};count-=n;}
 return true;
}
select(0);
function updateHealth(){
 $('#health').hidden=mode!=='survival';
 $('#health').innerHTML=Array.from({length:10},(_,i)=>'<span class="'+(health>=i*2+2?'full':health===i*2+1?'half':'lost')+'">♥</span>').join('');
}
function respawn(){
 let spawn={x:.5,y:heightAt(0,5)+1.01,z:5.5};
 search:for(let r=0;r<=5;r++)for(let x=-r;x<=r;x++)for(let z=5-r;z<=5+r;z++){
  if(Math.max(Math.abs(x),Math.abs(z-5))!==r)continue;
  for(let y=CEILING;y>=BOTTOM;y--)if(get(x,y,z)&&!get(x,y+1,z)&&!get(x,y+2,z)){
   spawn={x:x+.5,y:y+1.01,z:z+.5};break search;
  }
 }
 Object.assign(player,spawn,{vy:0,yaw:0,pitch:-.12,ground:false});
 health=20;fallTop=null;updateHealth();
}
function hurt(amount){
 if(mode!=='survival'||amount<=0)return;
 health=Math.max(0,health-amount);updateHealth();
 if(!health){respawn();notify('You respawned. Inventory kept.');}
 else notify('Fall damage: '+amount);
}
function dropBlock(cell,id){
 drops.push({x:cell[0]+.5,y:cell[1]+.25,z:cell[2]+.5,vy:0,id,age:0});
}
function collect(){
 let collected=0;
 drops=drops.filter(d=>{
  if(d.age<.3||Math.hypot(d.x-player.x,d.y-(player.y+.7),d.z-player.z)>2)return true;
  if(!insertItems(inventory,d.id,d.count||1))return true;
  collected+=d.count||1;return false;
 });
 if(collected){refreshBar();notify('Collected '+collected+' item'+(collected===1?'':'s'));}
}
function updateModeHelp(){
 $('#modeHelp').textContent=$('#mode').value==='survival'?'Start empty. Hold left click to break blocks and walk near drops to collect them. Falls cause damage.':'Unlimited blocks and no fall damage.';
}
$('#mode').addEventListener('change',updateModeHelp);updateModeHelp();
function startMode(next){
 mode=next;started=true;inventory=Array(36).fill(null);craftGrid=Array(9).fill(null);
 if(mode==='creative')items.forEach((b,i)=>inventory[i]={id:i+1,count:64});
 seed=Math.floor(Math.random()*1000000);
 drops=[];generateWorld();rebuild();respawn();select(0);
 $('#modeLabel').textContent=mode==='survival'?'SURVIVAL WORLD':'CREATIVE WORLD';
 $('#saveWorld').disabled=false;$('#exportWorld').disabled=false;
}
const SAVE_KEY='blockfield.worlds.v1';
function snapshot(){
 return {version:1,seed,mode,edits:[...world],inventory:inventory.map(s=>s&&{...s}),
  player:{x:player.x,y:player.y,z:player.z,yaw:player.yaw,pitch:player.pitch},
  health,selected,drops:drops.map(d=>({...d})),chickens:chickens.map(c=>({...c}))};
}
function readSaves(){
 const raw=localStorage.getItem(SAVE_KEY);if(!raw)return [];
 const list=JSON.parse(raw);if(!Array.isArray(list))throw Error('Invalid save storage');return list;
}
function saveStatus(text){$('#saveStatus').textContent=text;}
function refreshSaveList(){
 const list=$('#saveList');list.innerHTML='';
 try{
  const saves=readSaves();
  if(!saves.length){const option=document.createElement('option');option.value='';option.textContent='No saved worlds yet';list.append(option);}
  for(const s of saves){const option=document.createElement('option');option.value=s.name;
   option.textContent=s.name+(Number.isFinite(s.savedAt)?' · '+new Date(s.savedAt).toLocaleString():'');list.append(option);}
  $('#loadWorld').disabled=!saves.length;
 }catch(e){$('#loadWorld').disabled=true;saveStatus('Browser storage is unavailable. Use file export and import.');}
}
function validStack(s){return s===null||(s&&Number.isInteger(s.id)&&s.id>=1&&s.id<=items.length&&Number.isInteger(s.count)&&s.count>=1&&s.count<=64);}
function validateSave(s){
 if(!s||s.version!==1||!Number.isInteger(s.seed)||s.seed<0||s.seed>=1000000||!['survival','creative'].includes(s.mode)
  ||!Array.isArray(s.inventory)||s.inventory.length!==36||!s.inventory.every(validStack)
  ||!Array.isArray(s.edits)||s.edits.length>1000000||!s.player)return false;
 const p=s.player;
 if(![p.x,p.y,p.z,p.yaw,p.pitch].every(Number.isFinite)||!inside(p.x,p.z)||p.y<BOTTOM-8||p.y>CEILING+20)return false;
 for(const entry of s.edits){
  if(!Array.isArray(entry)||entry.length!==2||typeof entry[0]!=='string')return false;
  const xyz=entry[0].split(',').map(Number),b=entry[1];
  if(xyz.length!==3||!xyz.every(Number.isInteger)||key(...xyz)!==entry[0]||!inside(xyz[0],xyz[2])||xyz[1]<BOTTOM||xyz[1]>CEILING
   ||!Number.isInteger(b)||b<0||b>blocks.length)return false;
 }
 return Number.isInteger(s.health)&&s.health>=1&&s.health<=20&&Number.isInteger(s.selected)&&s.selected>=0&&s.selected<9;
}
function loadSnapshot(s){
 if(!validateSave(s)){saveStatus('This file is not a valid Blockfield world.');return false;}
 if(started&&!window.confirm('Replace the current world? Save it first if you want to keep it.'))return false;
 seed=s.seed;mode=s.mode;started=true;generateWorld();
 for(const [k,b] of s.edits)world.set(k,b);
 rebuild();inventory=s.inventory.map(v=>v&&{...v});craftGrid=Array(9).fill(null);
 drops=Array.isArray(s.drops)?s.drops.filter(d=>d&&[d.x,d.y,d.z,d.vy,d.age].every(Number.isFinite)
  &&inside(d.x,d.z)&&d.y>=BOTTOM-8&&d.y<=CEILING+1&&Math.abs(d.vy)<=100&&d.age>=0
  &&Number.isInteger(d.id)&&d.id>=1&&d.id<=items.length
  &&(d.count===undefined||(Number.isInteger(d.count)&&d.count>=1&&d.count<=64))).map(d=>({...d})):[];
 if(Array.isArray(s.chickens))chickens=s.chickens.slice(0,1000).filter(c=>c&&[c.x,c.y,c.z,c.yaw,c.turn,c.walk].every(Number.isFinite)
  &&inside(c.x,c.z)&&c.y>=BOTTOM&&c.y<=CEILING+1&&Number.isInteger(c.hp)&&c.hp>0&&c.hp<=3)
  .map(c=>({...c,flash:0,turn:Math.max(0,Math.min(5,c.turn))}));
 respawn();Object.assign(player,{x:s.player.x,y:s.player.y,z:s.player.z,yaw:s.player.yaw,pitch:Math.max(-1.55,Math.min(1.55,s.player.pitch)),vy:0,ground:false});
 if(collides(player.x,player.y,player.z))respawn();
 else{health=s.health;updateHealth();}
 select(s.selected);$('#mode').value=mode;updateModeHelp();
 $('#modeLabel').textContent=mode==='survival'?'SURVIVAL WORLD':'CREATIVE WORLD';
 $('#play').innerHTML='Resume world <span>→</span>';$('#saveWorld').disabled=false;$('#exportWorld').disabled=false;
 saveStatus('World loaded. Resume to play.');return true;
}
$('#saveWorld').addEventListener('click',()=>{
 if(!started)return;
 const name=$('#saveName').value.trim().slice(0,40);if(!name){saveStatus('Enter a save name.');return;}
 try{
  const saves=readSaves(),i=saves.findIndex(s=>s.name===name),record={name,savedAt:Date.now(),data:snapshot()};
  if(i<0)saves.push(record);else saves[i]=record;
  localStorage.setItem(SAVE_KEY,JSON.stringify(saves));refreshSaveList();$('#saveList').value=name;saveStatus('Saved '+name+'.');
 }catch(e){saveStatus('Could not save to browser storage. Try Export file.');}
});
$('#loadWorld').addEventListener('click',()=>{
 try{const s=readSaves().find(v=>v.name===$('#saveList').value);if(s&&loadSnapshot(s.data))$('#saveName').value=s.name;}
 catch(e){saveStatus('Could not read the saved world.');}
});
$('#newWorld').addEventListener('click',()=>{
 if(started&&!window.confirm('Start a new world? Save the current world first if you want to keep it.'))return;
 startMode($('#mode').value);$('#play').innerHTML='Resume world <span>→</span>';saveStatus('New world created.');
});
$('#exportWorld').addEventListener('click',()=>{
 if(!started)return;
 const blob=new Blob([JSON.stringify(snapshot())],{type:'application/json'}),url=URL.createObjectURL(blob);
 const link=document.createElement('a');link.href=url;link.download=($('#saveName').value.trim().replace(/[^a-z0-9_-]+/gi,'-')||'blockfield')+'.json';link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);saveStatus('World file exported.');
});
$('#importWorld').addEventListener('click',()=>$('#worldFile').click());
$('#worldFile').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 try{if(file.size>30000000)throw Error('File too large');loadSnapshot(JSON.parse(await file.text()));}
 catch(err){saveStatus('Could not read this world file.');}
 e.target.value='';
});
$('#saveWorld').disabled=true;$('#exportWorld').disabled=true;refreshSaveList();
updateHealth();
function direction(){const c=Math.cos(player.pitch);return [Math.sin(player.yaw)*c,Math.sin(player.pitch),-Math.cos(player.yaw)*c];}
function raycast(){
 const d=direction(), p=[player.x,player.y+1.62,player.z], cell=p.map(Math.floor);
 const step=d.map(v=>v>=0?1:-1), delta=d.map(v=>v===0?Infinity:Math.abs(1/v));
 const next=d.map((v,i)=>v===0?Infinity:((v>0?cell[i]+1:cell[i])-p[i])/v);
 let prev=null, distance=0;
 while(distance<=6){if(get(...cell))return {cell:[...cell],prev,distance};
  prev=[...cell];let a=next[0]<next[1]?(next[0]<next[2]?0:2):(next[1]<next[2]?1:2);
  distance=next[a];cell[a]+=step[a];next[a]+=delta[a];
 }return null;
}
function overlaps(x,y,z){return x+1>player.x-.3 && x<player.x+.3 && y+1>player.y && y<player.y+1.8 && z+1>player.z-.3 && z<player.z+.3;}
function collides(x,y,z){for(let a=Math.floor(x-.3);a<=Math.floor(x+.3);a++)for(let b=Math.floor(y);b<=Math.floor(y+1.799);b++)for(let c=Math.floor(z-.3);c<=Math.floor(z+.3);c++)if(get(a,b,c))return true;return false;}
function clearTouch(){
 touchMove={x:0,y:0};touchJump=false;lookPointer=null;stickPointer=null;leftHeld=false;
 for(const release of touchReleases)release();
 $('#stickKnob').style.left='50%';$('#stickKnob').style.top='50%';resetBreaking();
}
function resumeTouch(){
 locked=true;$('#overlay').classList.toggle('hidden',true);syncTouchUI();
}
function pauseTouch(){
 locked=false;keys.clear();clearTouch();$('#overlay').classList.toggle('hidden',false);
 $('#play').innerHTML='Resume world <span>→</span>';syncTouchUI();
}
$('#play').addEventListener('click',()=>{
 if(!started||mode!==$('#mode').value)startMode($('#mode').value);
 if(touchMode)resumeTouch();else canvas.requestPointerLock();
});
function openInventory(){
 inventoryOpen=true;movingSlot=null;leftHeld=false;resetBreaking();keys.clear();
 renderInventory();$('#inventoryScreen').hidden=false;
 if(touchMode){locked=false;clearTouch();syncTouchUI();}else document.exitPointerLock();
}
function closeInventory(){
 for(const s of craftGrid)if(s&&!insertItems(inventory,s.id,s.count)){
  drops.push({x:player.x,y:player.y+.4,z:player.z,id:s.id,count:s.count,vy:0,age:0});
 }
 craftGrid=Array(9).fill(null);refreshBar();
 inventoryOpen=false;movingSlot=null;singleMode=false;$('#singleItem').textContent='Place one item';$('#inventoryScreen').hidden=true;
 if(touchMode)resumeTouch();else canvas.requestPointerLock();
}
$('#closeInventory').addEventListener('click',closeInventory);
document.addEventListener('pointerlockchange',()=>{
 if(touchMode)return;
 locked=document.pointerLockElement===canvas;
 $('#overlay').classList.toggle('hidden',locked||inventoryOpen);
 $('#play').innerHTML=locked?'Enter world <span>→</span>':'Resume world <span>→</span>';
 keys.clear();leftHeld=false;resetBreaking();syncTouchUI();
});
document.addEventListener('pointerlockerror',()=>{if(!inventoryOpen)$('#overlay').classList.toggle('hidden',false);});
document.addEventListener('mousemove',e=>{if(!locked||touchMode)return;player.yaw+=e.movementX*.0023;player.pitch=Math.max(-1.55,Math.min(1.55,player.pitch-e.movementY*.0023));});
document.addEventListener('keydown',e=>{
 if(inventoryOpen){if(!e.repeat&&(e.code==='KeyE'||e.code==='Escape')){e.preventDefault();closeInventory();}return;}
 if(!locked)return;
 if(touchMode&&e.code==='Escape'){pauseTouch();return;}
 if(['Space','KeyW','KeyA','KeyS','KeyD','KeyE'].includes(e.code))e.preventDefault();
 if(e.code==='KeyE'&&!e.repeat){openInventory();return;}
 keys.add(e.code);if(/^Digit[1-9]$/.test(e.code))select(Number(e.code.slice(-1))-1);
});
document.addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('wheel',e=>{if(locked&&!touchMode){e.preventDefault();select(selected+Math.sign(e.deltaY));}},{passive:false});
function placeOrEat(){
 const held=inventory[selected],food=held&&items[held.id-1].food;
 if(food){
  if(mode!=='survival'||health>=20){notify('Health is already full');return;}
  const restored=Math.min(food,20-health);health+=restored;
  if(!--held.count)inventory[selected]=null;
  updateHealth();refreshBar();notify('Ate chicken meat · +'+restored+' health');return;
 }
 const hit=raycast();if(!hit)return;
 if(hit.prev && !overlaps(...hit.prev)){
  const stack=inventory[selected];if(!stack||stack.id>blocks.length){notify('Select a block to place');return;}
  if(!set(...hit.prev,stack.id)){notify('World boundary reached');return;}
  if(mode==='survival'){if(!--stack.count)inventory[selected]=null;refreshBar();}rebuild();
 }
}
document.addEventListener('mousedown',e=>{if(!locked||touchMode)return;
 if(e.button===0){leftHeld=true;return;}
 if(e.button===2)placeOrEat();
});
document.addEventListener('mouseup',e=>{if(e.button===0){leftHeld=false;resetBreaking();}});
window.addEventListener('blur',()=>{leftHeld=false;keys.clear();clearTouch();});
function capture(el,e){if(el.setPointerCapture)el.setPointerCapture(e.pointerId);}
canvas.addEventListener('pointerdown',e=>{
 if(!touchMode||!locked||lookPointer)return;
 e.preventDefault();lookPointer={id:e.pointerId,x:e.clientX,y:e.clientY};capture(canvas,e);
});
canvas.addEventListener('pointermove',e=>{
 if(!lookPointer||lookPointer.id!==e.pointerId)return;
 const dx=e.clientX-lookPointer.x,dy=e.clientY-lookPointer.y;
 player.yaw+=dx*.004;player.pitch=Math.max(-1.55,Math.min(1.55,player.pitch-dy*.004));
 lookPointer.x=e.clientX;lookPointer.y=e.clientY;
});
function endLook(e){if(lookPointer&&lookPointer.id===e.pointerId)lookPointer=null;}
canvas.addEventListener('pointerup',endLook);canvas.addEventListener('pointercancel',endLook);canvas.addEventListener('lostpointercapture',endLook);
const stick=$('#joystick');
function moveStick(e){
 const r=stick.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
 const radius=r.width*.36,scale=Math.max(1,Math.hypot(dx,dy)/radius);
 touchMove={x:dx/scale/radius,y:-dy/scale/radius};
 $('#stickKnob').style.left='calc(50% + '+dx/scale+'px)';
 $('#stickKnob').style.top='calc(50% + '+dy/scale+'px)';
}
stick.addEventListener('pointerdown',e=>{if(!touchMode||!locked||stickPointer!==null)return;e.preventDefault();stickPointer=e.pointerId;capture(stick,e);moveStick(e);});
stick.addEventListener('pointermove',e=>{if(stickPointer===e.pointerId)moveStick(e);});
function endStick(e){if(stickPointer!==e.pointerId)return;stickPointer=null;touchMove={x:0,y:0};$('#stickKnob').style.left='50%';$('#stickKnob').style.top='50%';}
for(const event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,endStick);
function holdButton(id,onStart,onEnd){
 const el=$(id);let pointer=null;
 touchReleases.push(()=>{pointer=null;onEnd();});
 el.addEventListener('pointerdown',e=>{
  if(!touchMode||!locked||pointer!==null)return;e.preventDefault();pointer=e.pointerId;capture(el,e);onStart();
 });
 const end=e=>{if(pointer===e.pointerId){pointer=null;onEnd();}};
 for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,end);
}
holdButton('#touchBreak',()=>{leftHeld=true;},()=>{leftHeld=false;resetBreaking();});
holdButton('#touchJump',()=>{touchJump=true;},()=>{touchJump=false;});
holdButton('#touchPlace',placeOrEat,()=>{});
$('#touchPause').addEventListener('click',()=>{if(touchMode&&locked)pauseTouch();});
$('#touchInventory').addEventListener('click',()=>{if(touchMode&&locked)openInventory();});
$('#inputMode').addEventListener('change',setInputMode);setInputMode();
if(typeof window.matchMedia==='function'){
 const media=window.matchMedia('(pointer: coarse)');
 if(media.addEventListener)media.addEventListener('change',()=>{if(!locked)setInputMode();});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&touchMode&&locked)pauseTouch();});
const hardness=[.55,.45,1.65,1.1,.5,.3,.9,1.1];
const preferredTool=['shovel','shovel','pick','axe','shovel','axe','axe','axe'];
function resetBreaking(){
 breakCell=null;breakTime=0;$('#breakMeter').hidden=true;
}
function updateBreaking(dt,hit){
 if(!leftHeld||!hit){resetBreaking();return 0;}
 const k=key(...hit.cell);
 if(breakCell!==k){breakCell=k;breakTime=0;}
 const id=get(...hit.cell),held=inventory[selected],tool=held&&items[held.id-1];
 const effective=tool&&(tool.tool===preferredTool[id-1]||(id===6&&tool.tool==='sword'));
 const speed=effective?(tool.material==='stone'?4:2.5):1;
 const duration=mode==='creative' ? .25 : hardness[id-1]/speed;
 breakTime+=dt;
 const progress=Math.min(1,breakTime/duration);
 if(progress>=1){
  set(...hit.cell,0);if(mode==='survival')dropBlock(hit.cell,id);
  rebuild();resetBreaking();return 0;
 }
 $('#breakMeter').hidden=false;$('#breakMeter').firstElementChild.style.width=(progress*100)+'%';
 return progress;
}
// Thin wireframe around the targeted block.
const outline=gl.createBuffer();
const lines=[];for(let axis=0;axis<3;axis++)for(let a=0;a<2;a++)for(let b=0;b<2;b++){let p=[0,0,0],q=[0,0,0];p[axis]=-.003;q[axis]=1.003;p[(axis+1)%3]=q[(axis+1)%3]=a?1.003:-.003;p[(axis+2)%3]=q[(axis+2)%3]=b?1.003:-.003;lines.push(...p,...q);}
gl.bindBuffer(gl.ARRAY_BUFFER,outline);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(lines),gl.STATIC_DRAW);
const dropBuffer=gl.createBuffer();
const crackBuffer=gl.createBuffer();
const chickenBuffer=gl.createBuffer();
function updateChickens(dt){
 attackCooldown=Math.max(0,attackCooldown-dt);
 for(const c of chickens){
  c.flash=Math.max(0,c.flash-dt);
  if(Math.hypot(c.x-player.x,c.z-player.z)>48)continue;
  c.turn-=dt;
  if(c.turn<=0){c.yaw+=(Math.random()-.5)*Math.PI*1.6;c.turn=1+Math.random()*3;}
  const x=c.x+Math.sin(c.yaw)*dt*.65,z=c.z-Math.cos(c.yaw)*dt*.65;
  if(Math.abs(x)>WORLD_HALF-1||Math.abs(z)>WORLD_HALF-1){c.turn=0;continue;}
  const ix=Math.floor(x),iz=Math.floor(z);
  let floor=null;
  for(let y=Math.floor(c.y)+1;y>=Math.floor(c.y)-2;y--){
   if(get(ix,y-1,iz)&&!get(ix,y,iz)&&!get(ix,y+1,iz)){floor=y;break;}
  }
  if(floor===null){c.yaw+=Math.PI*.7;c.turn=.3;continue;}
  c.x=x;c.z=z;c.y=floor;c.walk+=dt*9;
 }
}
function rayBox(origin,dir,lo,hi){
 let near=0,far=5;
 for(let i=0;i<3;i++){
  if(Math.abs(dir[i])<1e-8){if(origin[i]<lo[i]||origin[i]>hi[i])return Infinity;continue;}
  let a=(lo[i]-origin[i])/dir[i],b=(hi[i]-origin[i])/dir[i];
  if(a>b){const t=a;a=b;b=t;}near=Math.max(near,a);far=Math.min(far,b);
  if(near>far)return Infinity;
 }
 return near;
}
function targetChicken(blockHit){
 const origin=[player.x,player.y+1.62,player.z],dir=direction();
 let target=null,best=blockHit?blockHit.distance:5;
 for(const c of chickens){
  if(Math.abs(c.x-player.x)>5||Math.abs(c.z-player.z)>5)continue;
  const d=rayBox(origin,dir,[c.x-.42,c.y,c.z-.5],[c.x+.42,c.y+1,c.z+.5]);
  if(d<best){best=d;target=c;}
 }
 return target;
}
function hitChicken(c){
 resetBreaking();if(attackCooldown>0)return;
 attackCooldown=.6;c.flash=.18;c.hp--;
 if(c.hp<=0){
  chickens=chickens.filter(v=>v!==c);
  if(mode==='survival')drops.push({x:c.x,y:c.y+.15,z:c.z,vy:0,id:18,count:1,age:0});
  notify(mode==='survival'?'Chicken dropped meat':'Chicken removed');
 }
}
function drawChickens(){
 const out=[];
 for(const c of chickens){
  if(Math.hypot(c.x-player.x,c.z-player.z)>44)continue;
  const cos=Math.cos(c.yaw),sin=Math.sin(c.yaw),bob=Math.abs(Math.sin(c.walk))*.025;
  function box(x,y,z,sx,sy,sz,t){
   faces.forEach((f,i)=>{
    const u0=(t*16+.05)/atlas.width,u1=(t*16+15.95)/atlas.width;
    const uv=[[u0,15.95/16],[u1,15.95/16],[u1,.05/16],[u0,.05/16]];
    for(const j of [0,1,2,0,2,3]){
     const v=f.v[j],lx=x+v[0]*sx,lz=z+v[2]*sz;
     out.push(c.x+cos*lx-sin*lz,c.y+y+v[1]*sy+bob,c.z+sin*lx+cos*lz,...uv[j],f.l);
    }
   });
  }
  const white=c.flash>0?13:11,step=Math.sin(c.walk)*.06;
  box(-.27,.25,-.32,.54,.44,.68,white);
  box(-.32,.34,-.18,.08,.28,.39,white);box(.24,.34,-.18,.08,.28,.39,white);
  box(-.19,.57,-.52,.38,.37,.36,white);
  box(-.11,.62,-.68,.22,.12,.18,12);box(-.055,.48,-.55,.11,.16,.1,13);
  box(-.15,.76,-.535,.07,.08,.035,14);box(.08,.76,-.535,.07,.08,.035,14);
  box(-.18,.02,step-.05,.09,.26,.1,12);box(.09,.02,-step-.05,.09,.26,.1,12);
  box(-.14,.48,.28,.28,.23,.16,white);
 }
 if(!out.length)return;
 gl.bindBuffer(gl.ARRAY_BUFFER,chickenBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.DYNAMIC_DRAW);
 attrs.forEach((a,i)=>gl.vertexAttribPointer(a,[3,2,1][i],gl.FLOAT,false,24,[0,12,20][i]));
 gl.drawArrays(gl.TRIANGLES,0,out.length/6);
}
function drawCracks(cell,progress){
 const vertices=[];
 faces.forEach((f,side)=>{
  if(get(cell[0]+f.d[0],cell[1]+f.d[1],cell[2]+f.d[2]))return;
  const origin=f.v[0].map((v,i)=>cell[i]+v+f.d[i]*.004);
  const u=f.v[1].map((v,i)=>v-f.v[0][i]),v=f.v[3].map((n,i)=>n-f.v[0][i]);
  function point(p){return origin.map((n,i)=>n+u[i]*p[0]+v[i]*p[1]);}
  function segment(a,b,width){
   const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
   const ox=-dy/len*width,oy=dx/len*width;
   const corners=[[a[0]+ox,a[1]+oy],[a[0]-ox,a[1]-oy],[b[0]-ox,b[1]-oy],[b[0]+ox,b[1]+oy]];
   for(const j of [0,1,2,0,2,3])vertices.push(...point(corners[j]));
  }
  for(let branch=0;branch<8;branch++){
   const angle=branch*Math.PI/4+noise(branch,side,11)*.3;
   let a=[.5,.5];
   for(let step=1;step<=4;step++){
    if(progress<(step-1)/4+.025)break;
    const radius=step*.17,wiggle=(noise(branch,step,side+20)-.5)*.19;
    const b=[Math.max(.015,Math.min(.985,.5+Math.cos(angle)*radius-Math.sin(angle)*wiggle)),
             Math.max(.015,Math.min(.985,.5+Math.sin(angle)*radius+Math.cos(angle)*wiggle))];
    segment(a,b,.006+progress*.008);
    if(step===2&&progress>.5){
     const end=[Math.max(.02,Math.min(.98,b[0]+Math.cos(angle+.9)*.19)),Math.max(.02,Math.min(.98,b[1]+Math.sin(angle+.9)*.19))];
     segment(b,end,.006+progress*.004);
    }
    a=b;
   }
  }
 });
 gl.bindBuffer(gl.ARRAY_BUFFER,crackBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.DYNAMIC_DRAW);
 gl.vertexAttribPointer(attrs[0],3,gl.FLOAT,false,0,0);
 gl.disableVertexAttribArray(attrs[1]);gl.vertexAttrib2f(attrs[1],.001,.001);
 gl.disableVertexAttribArray(attrs[2]);gl.vertexAttrib1f(attrs[2],.13);
 gl.drawArrays(gl.TRIANGLES,0,vertices.length/3);
 gl.enableVertexAttribArray(attrs[1]);gl.enableVertexAttribArray(attrs[2]);
}
function updateDrops(dt){
 for(const d of drops){
  d.age+=dt;d.vy-=18*dt;
  const target=d.y+d.vy*dt, x=Math.floor(d.x),z=Math.floor(d.z);
  let floor=-Infinity;
  for(let y=Math.floor(d.y);y>=Math.floor(target)-1;y--){
   if(get(x,y,z)&&y+1<=d.y+.001){floor=y+1;break;}
  }
  if(target<=floor){d.y=floor;d.vy=0;}else d.y=target;
 }
 drops=drops.filter(d=>d.y>BOTTOM-8);
}
function drawDrops(){
 if(!drops.length)return;
 const out=[];
 for(const d of drops){
  const size=.28, x=d.x-size/2,y=d.y+.08+Math.sin(d.age*3)*.045,z=d.z-size/2;
  faces.forEach((f,i)=>{
   const t=d.id<=blocks.length?blocks[d.id-1].faces[i]:items[d.id-1].food?13:(items[d.id-1].material==='stone'?3:4);
   const u0=(t*16+.05)/atlas.width,u1=(t*16+15.95)/atlas.width;
   const uv=[[u0,15.95/16],[u1,15.95/16],[u1,.05/16],[u0,.05/16]];
   for(const j of [0,1,2,0,2,3]){const v=f.v[j];out.push(x+v[0]*size,y+v[1]*size,z+v[2]*size,...uv[j],f.l);}
  });
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,dropBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.DYNAMIC_DRAW);
 attrs.forEach((a,i)=>gl.vertexAttribPointer(a,[3,2,1][i],gl.FLOAT,false,24,[0,12,20][i]));
 gl.drawArrays(gl.TRIANGLES,0,out.length/6);
}
let last=performance.now();
function frame(now){
 const dt=Math.min(.05,(now-last)/1000);last=now;
 if(locked){
  let f=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))+touchMove.y,s=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+touchMove.x;
  const norm=Math.max(1,Math.hypot(f,s)), speed=5*dt/norm;
  const dx=(Math.sin(player.yaw)*f+Math.cos(player.yaw)*s)*speed,dz=(-Math.cos(player.yaw)*f+Math.sin(player.yaw)*s)*speed;
  if(Math.abs(player.x+dx)<WORLD_HALF-.3&&!collides(player.x+dx,player.y,player.z))player.x+=dx;
  if(Math.abs(player.z+dz)<WORLD_HALF-.3&&!collides(player.x,player.y,player.z+dz))player.z+=dz;
  if((keys.has('Space')||touchJump)&&player.ground){player.vy=8;player.ground=false;}
  player.vy-=22*dt;const dy=player.vy*dt;
  if(!collides(player.x,player.y+dy,player.z)){
   player.y+=dy;player.ground=false;
   if(mode==='survival')fallTop=fallTop===null?player.y:Math.max(fallTop,player.y);
  }else{
   player.ground=dy<0;player.vy=0;
   if(player.ground&&mode==='survival'){
    const distance=fallTop===null?0:fallTop-player.y;
    fallTop=null;hurt(Math.max(0,Math.floor(distance-3)));
   }
  }
  if(player.y<BOTTOM-8){respawn();notify('You respawned. Inventory kept.');}
  updateChickens(dt);updateDrops(dt);if(mode==='survival')collect();
 }
 const w=Math.round(canvas.clientWidth*Math.min(devicePixelRatio,1.5)),h=Math.round(canvas.clientHeight*Math.min(devicePixelRatio,1.5));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 gl.viewport(0,0,w,h);gl.clearColor(.62,.80,.94,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const f=direction(),r=[Math.cos(player.yaw),0,Math.sin(player.yaw)],u=[-Math.sin(player.yaw)*Math.sin(player.pitch),Math.cos(player.pitch),Math.cos(player.yaw)*Math.sin(player.pitch)];
 gl.uniform3f(uniforms.eye,player.x,player.y+1.62,player.z);gl.uniform3fv(uniforms.forwardV,f);gl.uniform3fv(uniforms.rightV,r);gl.uniform3fv(uniforms.upV,u);gl.uniform1f(uniforms.aspect,w/h);
 updateChunks(player.x,player.z);drawChunks(player.x,player.z);
 drawDrops();drawChickens();
 let hit=raycast(),mob=locked?targetChicken(hit):null;
 $('#mobLabel').hidden=!mob;
 if(mob)$('#mobLabel').textContent='Chicken · '+mob.hp+'/3';
 let progress=0;
 if(mob){resetBreaking();if(leftHeld)hitChicken(mob);}
 else if(locked)progress=updateBreaking(dt,hit);
 if(progress>0&&hit)drawCracks(hit.cell,progress);
 hit=raycast();if(hit && locked&&!mob){
  // Reuse shader with a constant dark texel from the atlas and offset line vertices.
  gl.bindBuffer(gl.ARRAY_BUFFER,outline);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(lines.map((v,i)=>v+hit.cell[i%3])),gl.DYNAMIC_DRAW);
  gl.vertexAttribPointer(attrs[0],3,gl.FLOAT,false,0,0);gl.disableVertexAttribArray(attrs[1]);gl.vertexAttrib2f(attrs[1],.001,.001);gl.disableVertexAttribArray(attrs[2]);gl.vertexAttrib1f(attrs[2],.22);
  gl.drawArrays(gl.LINES,0,24);gl.enableVertexAttribArray(attrs[1]);gl.enableVertexAttribArray(attrs[2]);
 }
 $('#coords').textContent='X '+Math.floor(player.x)+'  Y '+Math.floor(player.y)+'  Z '+Math.floor(player.z);
 if(now>noticeUntil)$('#notice').textContent='';
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
