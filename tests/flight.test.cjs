const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
function load(path) {
  const code=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  const mod={exports:{}}; new Function('module','exports',code)(mod,mod.exports); return mod.exports;
}
const {deadzone,applyGamepad}=load('components/game/gamepad.ts');
const {segmentHitsBox,segmentHitsSphere}=load('components/game/collision.ts');
test('controller deadzone matches parkour-mall and preserves analog range',()=>{
  assert.equal(deadzone(.17),0);assert.equal(deadzone(-.18),0);
  assert.equal(deadzone(1),1);assert.equal(deadzone(-1),-1);
  assert.ok(Math.abs(deadzone(.59)-.5)<1e-8);assert.equal(deadzone(NaN),0);
});
test('X rises, Circle descends, R2 fires, L2 boosts; disconnect releases all inputs',()=>{
  const input={KeyW:true};const pad={connected:true,mapping:'standard',axes:[.59,-1,0,0],buttons:Array.from({length:16},()=>({value:0}))};
  pad.buttons[0].value=1;pad.buttons[7].value=.9;applyGamepad(input,pad);
  assert.equal(input.PadAscend,true);assert.equal(input.PadDescend,false);assert.equal(input.PadFire,true);assert.equal(input.PadBoost,false);
  pad.buttons[0].value=0;pad.buttons[1].value=1;pad.buttons[6].value=1;applyGamepad(input,pad);
  assert.equal(input.PadDescend,true);assert.equal(input.PadBoost,true);
  applyGamepad(input,null);assert.equal(input.PadFire,false);assert.equal(input.PadY,0);assert.equal(input.KeyW,true);
});
test('unsupported mapping is ignored',()=>{const input={};applyGamepad(input,{connected:true,mapping:'',axes:[1,1],buttons:[]});assert.equal(input.PadConnected,false);assert.equal(input.PadX,0)});
test('swept projectile hits thin obstacles and small spheres between frames',()=>{
  const a={x:0,y:0,z:0},b={x:0,y:0,z:-16};
  assert.equal(segmentHitsBox(a,b,[0,0,-8],[2,2,.2]),true);
  assert.equal(segmentHitsBox(a,b,[4,0,-8],[2,2,.2]),false);
  assert.equal(segmentHitsSphere(a,b,[0,0,-8],.5),true);
  assert.equal(segmentHitsSphere(a,b,[2,0,-8],.5),false);
  assert.equal(segmentHitsSphere(a,a,[0,0,0],1),true);
  assert.equal(segmentHitsBox(a,a,[0,0,0],[1,1,1]),true);
});

test('celestial collision catches a fast crossing and permits a near miss', () => {
  const center = [-160, 38, -560];
  const radius = 44 + 2.6 * 1.15;
  assert.equal(segmentHitsSphere({x:-260,y:38,z:-560},{x:-60,y:38,z:-560},center,radius),true);
  assert.equal(segmentHitsSphere({x:-260,y:86,z:-560},{x:-60,y:86,z:-560},center,radius),false);
  assert.equal(segmentHitsSphere({x:-160,y:38,z:-560},{x:-160,y:38,z:-560},center,radius),true);
});
