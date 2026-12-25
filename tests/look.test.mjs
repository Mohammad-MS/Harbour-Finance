import test from 'node:test';
import assert from 'node:assert/strict';
import {LOOKS,MAX_STYLES,cleanLook,pickLook,saveStyle,removeStyle,palette,contrast} from '../src/look.mjs';

test('damaged look data falls back to a usable look',()=>{
  for(const bad of [null,'x',[],{accent:'red;}',bg:1,glass:'9',radius:NaN,saved:'no'},{saved:[null,{id:'"><img>',name:'x'},{id:'my-1',name:' '}]}]){
    const look=cleanLook(bad);assert.match(look.accent,/^#[0-9A-F]{6}$/);assert.deepEqual(look.saved,[]);assert.equal(look.glass,7);assert.equal(look.radius,22);
  }
  assert.equal(cleanLook({active:'constructor',accent:'#112233'}).active,'');
});
test('a saved style survives storage and restores every setting',()=>{
  let look=saveStyle({...cleanLook(),accent:'#123456',bg:'#FEDCBA',glass:12,radius:4,backdrop:'wash'},' Mine ','my-1');
  look=cleanLook(JSON.parse(JSON.stringify(pickLook({...look,glass:3,radius:30},'ember'))));
  assert.equal(look.active,'ember');assert.equal(look.glass,3);
  look=pickLook(look,'my-1');
  assert.deepEqual([look.accent,look.bg,look.glass,look.radius,look.backdrop],['#123456','#FEDCBA',12,4,'wash']);
});
test('styles update by name, need a name, are limited and can be removed',()=>{
  let look=saveStyle(cleanLook(),'Mine','my-1');look=saveStyle({...look,accent:'#000000'},'mine','my-2');
  assert.equal(look.saved.length,1);assert.equal(look.saved[0].id,'my-1');assert.equal(look.saved[0].accent,'#000000');
  assert.throws(()=>saveStyle(look,'  ','my-3'));
  look=removeStyle(look,'my-1');assert.equal(look.active,'');assert.equal(look.saved.length,0);
  for(let i=0;i<MAX_STYLES;i++)look=saveStyle(look,'s'+i,'my-'+i);
  assert.throws(()=>saveStyle(look,'one more','my-x'));
});
test('text stays readable on every preset and on awkward custom colours',()=>{
  const custom=[['#777777','#777777'],['#FFFF00','#FFFFFF'],['#000000','#000000'],['#00FF00','#FF00FF']].map(([accent,bg])=>({accent,bg}));
  for(const look of [...Object.values(LOOKS),...custom].flatMap(l=>[l,{...l,backdrop:'wash',glass:18}])){const p=palette(look);
    for(const key of ['ink','muted','accentText','green','red','amber'])assert.ok(contrast(p[key],look.bg)>=4.4,`${key} on ${look.bg}: ${contrast(p[key],look.bg)}`);
    assert.ok(contrast(p.onAccent,look.accent)>=3);
  }
});
