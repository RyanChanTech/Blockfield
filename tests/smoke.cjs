// Run with: node tests/smoke.cjs
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
class Element {
 constructor(){this.children=[];this.listeners={};this.style={};this.value='survival';this.clientWidth=800;this.clientHeight=600;this.classList={toggle(){}};this.firstElementChild={style:{}};}
 append(...items){this.children.push(...items);}
 addEventListener(name,fn){this.listeners[name]=fn;}
 querySelector(selector){return this.children.find(c=>selector==='i'?c.tag==='i':c.className===selector.slice(1));}
 getContext(type){return type==='2d'?{fillRect(){},drawImage(){}}:gl;}
 toDataURL(){return 'data:image/png;base64,';}
 getBoundingClientRect(){return {left:0,top:0,width:100,height:100};}
 requestPointerLock(){document.pointerLockElement=this;document.listeners.pointerlockchange();}
}
const gl=new Proxy({}, {get(obj,k){
 if(k in obj)return obj[k];
 if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;
 if(k==='getAttribLocation')return (_,n)=>['pos','uv','shade'].indexOf(n);
 if(k==='getUniformLocation'||k.startsWith('create'))return ()=>({});
 return ()=>{};
}});
const elements=new Map();
const document={listeners:{},querySelector(s){if(!elements.has(s))elements.set(s,new Element());return elements.get(s);},createElement(tag){const e=new Element();e.tag=tag;return e;},addEventListener(n,f){this.listeners[n]=f;},exitPointerLock(){this.pointerLockElement=null;this.listeners.pointerlockchange();}};
const resultIcon=new Element();resultIcon.tag='i';
const resultAmount=new Element();resultAmount.className='amount';
document.querySelector('#craftResult').append(resultIcon,resultAmount);
const window={addEventListener(){},confirm:()=>true};
const storage=new Map();
const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
let frame;
const sandbox={document,window,localStorage,performance:{now:()=>0},requestAnimationFrame:f=>{frame=f;},devicePixelRatio:1,Float32Array,console};
const source=fs.readFileSync('game.js','utf8').replace('})();','globalThis.inspect=()=>({drops,inventory,craftGrid,player,breakTime,breakCell,leftHeld,locked,matchRecipe,seed,get,set,heightAt,snapshot,validateSave,chickens,hitChicken,updateChickens,targetChicken,hurt,select,health,touchMode,touchMove});})();');
vm.runInNewContext(source,sandbox);
document.querySelector('#play').listeners.click();
assert.equal(document.pointerLockElement,document.querySelector('#world'));
assert.equal(document.querySelector('#hotbar').children.length,9);
assert.equal(document.querySelector('#backpackGrid').children.length,27);
document.listeners.mousemove({movementX:0,movementY:600});
document.listeners.mousedown({button:0});
frame(16);
assert.equal(document.querySelector('#breakMeter').hidden,false);
assert.equal(sandbox.inspect().inventory.filter(Boolean).length,0);
for(let t=32;t<=720;t+=16)frame(t);
document.listeners.mouseup({button:0});
for(let t=736;t<=960;t+=16)frame(t);
assert.match(document.querySelector('#notice').textContent,/Collected/,JSON.stringify(sandbox.inspect()));
document.listeners.keydown({code:'KeyE',repeat:false,preventDefault(){}});
assert.equal(document.querySelector('#inventoryScreen').hidden,false);
assert.equal(document.pointerLockElement,null);
document.querySelector('#inventoryHotbar').children[0].listeners.click();
document.querySelector('#backpackGrid').children[0].listeners.click();
assert.ok(sandbox.inspect().inventory[9]);
sandbox.inspect().inventory[0]={id:4,count:2};
document.querySelector('#recipeBook').children[0].listeners.click();
assert.equal(sandbox.inspect().matchRecipe().id,7);
document.querySelector('#craftResult').listeners.click();
assert.ok(sandbox.inspect().inventory.some(s=>s&&s.id===7&&s.count===4));
document.querySelector('#recipeBook').children[1].listeners.click();
assert.equal(sandbox.inspect().matchRecipe().id,9);
document.querySelector('#craftResult').listeners.click();
assert.ok(sandbox.inspect().inventory.some(s=>s&&s.id===9&&s.count===4));
const state=sandbox.inspect();
state.inventory.fill(null);
state.inventory[0]={id:4,count:64};
state.inventory[1]={id:7,count:64};
state.inventory[2]={id:3,count:64};
state.inventory[3]={id:9,count:64};
const expected=[7,9,8,10,11,12,13,14,15,16,17];
for(let i=0;i<expected.length;i++){
 document.querySelector('#recipeBook').children[i].listeners.click();
 assert.equal(sandbox.inspect().matchRecipe().id,expected[i]);
 document.querySelector('#craftResult').listeners.click();
 assert.ok(sandbox.inspect().inventory.some(s=>s&&s.id===expected[i]));
}
sandbox.inspect().craftGrid.fill(null);
sandbox.inspect().craftGrid[8]={id:4,count:1};
assert.equal(sandbox.inspect().matchRecipe().id,7);
document.listeners.keydown({code:'KeyE',repeat:false,preventDefault(){}});
assert.equal(document.querySelector('#inventoryScreen').hidden,true);
assert.equal(document.pointerLockElement,document.querySelector('#world'));
const wildlife=sandbox.inspect(),chicken=wildlife.chickens[0];
assert.ok(chicken);
Object.assign(chicken,{x:wildlife.player.x,y:wildlife.player.y,z:wildlife.player.z-2});
wildlife.player.yaw=0;wildlife.player.pitch=-.5;
assert.equal(wildlife.targetChicken(null),chicken);
for(let i=0;i<3;i++){wildlife.updateChickens(.61);wildlife.hitChicken(chicken);}
assert.ok(sandbox.inspect().drops.some(d=>d.id===18));
wildlife.hurt(5);wildlife.inventory[0]={id:18,count:2};wildlife.select(0);
document.listeners.mousedown({button:2});
assert.equal(sandbox.inspect().health,19);
assert.equal(sandbox.inspect().inventory[0].count,1);
document.exitPointerLock();
document.querySelector('#mode').value='creative';
document.querySelector('#mode').listeners.change();
document.querySelector('#play').listeners.click();
frame(976);
assert.equal(document.querySelector('#modeLabel').textContent,'CREATIVE WORLD');
document.exitPointerLock();
const before=sandbox.inspect();
const elevations=new Set();
for(let x=-80;x<80;x+=8)for(let z=-80;z<80;z+=8)elevations.add(before.heightAt(x,z));
assert.ok(elevations.size>3);
assert.equal(before.get(0,-23,5),3);
before.set(2,-20,2,0);
const chickenCount=before.chickens.length;
document.querySelector('#saveName').value='Test world';
document.querySelector('#saveWorld').listeners.click();
assert.ok(storage.size);
before.set(2,-20,2,4);
document.querySelector('#saveList').value='Test world';
document.querySelector('#loadWorld').listeners.click();
assert.equal(sandbox.inspect().get(2,-20,2),0);
assert.equal(sandbox.inspect().seed,before.seed);
assert.equal(sandbox.inspect().chickens.length,chickenCount);
assert.equal(sandbox.inspect().validateSave({version:1}),false);
frame(992);
console.log('Gameplay, wildlife, healing, crafting, terrain and save/load smoke checks passed.');

// Start a fresh simulated touch device.
elements.clear();document.listeners={};document.pointerLockElement=null;document.body=new Element();
document.querySelector('#craftResult').append(resultIcon,resultAmount);
const mobileWindow={...window,matchMedia:q=>({matches:q.includes('coarse'),addEventListener(){}})};
const mobile={...sandbox,window:mobileWindow,navigator:{maxTouchPoints:5,userAgent:'Android Mobile'}};
vm.runInNewContext(source,mobile);
assert.equal(mobile.inspect().touchMode,true);
document.querySelector('#play').listeners.click();
assert.equal(mobile.inspect().locked,true);
assert.equal(document.pointerLockElement,null);
assert.equal(document.querySelector('#touchControls').hidden,false);
const pointer=(id,x,y)=>({pointerId:id,clientX:x,clientY:y,preventDefault(){}});
const canvas=document.querySelector('#world');
canvas.listeners.pointerdown(pointer(1,200,200));
canvas.listeners.pointermove(pointer(1,230,190));
assert.ok(mobile.inspect().player.yaw>0);
canvas.listeners.pointerup(pointer(1,230,190));
const stick=document.querySelector('#joystick');
stick.listeners.pointerdown(pointer(2,50,10));
assert.ok(mobile.inspect().touchMove.y>0);
stick.listeners.pointerup(pointer(2,50,10));
assert.equal(mobile.inspect().touchMove.y,0);
const attack=document.querySelector('#touchBreak');
attack.listeners.pointerdown(pointer(3,0,0));
assert.equal(mobile.inspect().leftHeld,true);
attack.listeners.pointerup(pointer(3,0,0));
assert.equal(mobile.inspect().leftHeld,false);
document.querySelector('#touchInventory').listeners.click();
assert.equal(document.querySelector('#inventoryScreen').hidden,false);
document.querySelector('#closeInventory').listeners.click();
assert.equal(mobile.inspect().locked,true);
document.querySelector('#touchPause').listeners.click();
assert.equal(mobile.inspect().locked,false);
document.querySelector('#inputMode').value='desktop';
document.querySelector('#inputMode').listeners.change();
document.querySelector('#play').listeners.click();
assert.equal(mobile.inspect().touchMode,false);
assert.equal(document.pointerLockElement,canvas);
console.log('Touch detection, gestures, inventory, pause and desktop override checks passed.');
