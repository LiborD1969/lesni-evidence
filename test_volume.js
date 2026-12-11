const assert=require('node:assert/strict');
const {calculateVolume:f}=require('./calculateVolume.js');
const species=['SM','JD','MD','BO','BK','JV','LP','OS','DB','OL','JS','BR','TP','JL','DG'];
for(const sp of species){const r=f(sp,10,31,false);assert(r&&Number.isFinite(r.objem)&&r.objem>0,sp);}
const bo79=f('BO',7.9,31,true),bo80=f('BO',8,31,true),boNormal=f('BO',7.9,31,false);
assert(bo79.odecetKury>bo80.odecetKury);assert.equal(bo79.objem,0.58);assert.equal(bo80.objem,0.60);
assert.equal(bo80.odecetKury,boNormal.odecetKury);
assert(f('MD',10,31,true).odecetKury>f('MD',10,31,false).odecetKury);assert.equal(f('MD',10,31,true).objem,0.74);
assert.equal(f('SM',10,31,false).odecetKury,f('JD',10,31,false).odecetKury);
assert.equal(f('AK',10,31,false),null);
console.log('All coefficient-group and special-case tests passed');
for(const [sp,L,odd] of [['BO',7.9,true],['BO',8,true],['BO',7.9,false],['MD',10,true],['MD',10,false],['SM',10,false]])console.log(sp,L,odd,f(sp,L,31));
