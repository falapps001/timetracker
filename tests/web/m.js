
const fs=require('fs'),assert=require('assert');const src=fs.readFileSync(__dirname+'/../../data.js','utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const S={acts:[{id:'x',name:'X',u:5,order:0}]};
const f=new Function('S',cut('export const goalOf','let prevE').replace('export ','')+cut('const recA','\n')+'\n'+cut('function applyActs','// Dua perangkat')+';return {applyActs,recA,goalOf}')(S);
const goals={'2026-12-21':{min:2,max:0}};
assert(f.applyActs({x:{name:'X',u:5,order:0,goals}},[]));assert.deepEqual(S.acts[0].goals,goals);
assert(!f.applyActs({x:{name:'X',u:5,order:0,goals}},[]));assert(!('goals' in f.recA({id:'y',u:1})));
assert.deepEqual(f.goalOf({goals:{'<b>':{min:1},'2026-12-21':{min:'<i>',max:'3'}}}),{goals:{'2026-12-21':{min:0,max:3}}});console.log('sinkron OK');
