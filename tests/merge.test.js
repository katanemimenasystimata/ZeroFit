// Τρέξε: node tests/merge.test.js
const fs=require('fs'),assert=require('assert');global.window={};global.navigator={onLine:true};
(0,eval)(fs.readFileSync(__dirname+'/../store.js','utf8'));const m=window.__zStore.merge;
const eq=(a,b)=>assert.deepStrictEqual(a,b);
eq(m({a:1},{a:2},{a:1,b:3}),{a:2,b:3});                       // η δική μου αλλαγή και το καινούριο του server
eq(m({a:1,b:1},{b:1},{a:1,b:2}),{b:2});                       // έσβησα κάτι που δεν άλλαξε κανείς
eq(m({a:1},{},{a:5}),{a:5});                                  // έσβησα κάτι που στο μεταξύ άλλαξε: μένει
eq(m({a:1,b:1},{a:1,b:9},{b:1}),{b:9});                       // το έσβησε η άλλη συσκευή
eq(m({ex:{x:[1]}},{ex:{x:[1],y:[2]}},{ex:{x:[1],z:[3]}}),{ex:{x:[1],y:[2],z:[3]}});
eq(m(null,{a:1},{b:2}),{a:1,b:2});eq(m({a:[1]},{a:[1]},{a:[1,2]}),{a:[1,2]});
eq(m({a:[1]},{a:[2]},{a:[3]}),{a:[2]});eq(m({a:1},{a:1},{a:1}),{a:1});
console.log('merge ok');
