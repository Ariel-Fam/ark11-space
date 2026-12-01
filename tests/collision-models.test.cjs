const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const mod={exports:{}};
new Function('module','exports',ts.transpileModule(fs.readFileSync('components/game/collisionModels.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(mod,mod.exports);
const {COLLISION_MODEL_NAMES,COLLISION_MODEL_URLS}=mod.exports;

test('every supplied collision model has a valid optimized textured GLB',()=>{
  const sources=fs.readdirSync('public/models/web/collision').filter(n=>n.endsWith('.glb')).map(n=>n.slice(0,-4)).sort();
  const manifest=JSON.parse(fs.readFileSync('public/models/web/collision/manifest.json','utf8'));
  assert.deepEqual(manifest.map(item=>item.name).sort(),sources);
  assert.deepEqual([...COLLISION_MODEL_NAMES].sort(),sources);
  for(const url of COLLISION_MODEL_URLS){
    const buffer=fs.readFileSync('public'+url);
    assert.equal(buffer.toString('utf8',0,4),'glTF',url);
    assert.equal(buffer.readUInt32LE(8),buffer.length,url);
    const length=buffer.readUInt32LE(12);
    const gltf=JSON.parse(buffer.toString('utf8',20,20+length));
    assert.equal(gltf.meshes.length,1,url);
    assert.equal(gltf.meshes[0].primitives.length,1,url);
    const primitive=gltf.meshes[0].primitives[0];
    const positions=gltf.accessors[primitive.attributes.POSITION];
    assert.ok(positions.count>0,url);
    assert.ok(gltf.accessors[primitive.indices].count / 3 <= 35000,url+" respects the obstacle polygon budget");
    assert.ok(buffer.length < 2500000,url+" respects the download budget");
    for(let i=0;i<3;i++)assert.ok(Number.isFinite(positions.min[i])&&positions.max[i]>positions.min[i],url+' has nonzero finite bounds');
    assert.ok(gltf.materials[primitive.material].pbrMetallicRoughness.baseColorTexture,url+' retains color texture');
    assert.ok(!gltf.buffers[0].uri,url+' is self-contained');
    const entry=manifest.find(item=>item.name===url.split('/').pop().slice(0,-4));
    assert.equal(buffer.length,entry.bytes,url+' matches the asset manifest');
    assert.ok(buffer.length<entry.sourceBytes,url+' is smaller than recorded source');
  }
});
