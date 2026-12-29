const assert = require('node:assert/strict');
const {readFileSync, readdirSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');
const root = join(__dirname, '..');
const source = name => readFileSync(join(root, name), 'utf8');

function setup() {
  const state = {activeFile:'journal.csv', activeRows:[{note:'keep'}], serverOk:true};
  const calls = [];
  const ctx = vm.createContext({
    state, alert() {}, updateCaseHint() {}, rebuildSourceDropdowns() {}, syncDisk() {},
    apiJson: async (url, opts) => { calls.push(opts?.method || 'GET'); throw Error('offline'); },
    localStorage: {setItem() { throw Error('full'); }}, LS:{cases:'cases'}
  });
  vm.runInContext(source('knowledge.js'), ctx);
  ctx.applyCatalogFromCsv(source('du-lieu/danh-muc/cay-trong.csv'),source('du-lieu/danh-muc/trieu-chung.csv'));
  const app = source('app.js');
  vm.runInContext(app.slice(app.indexOf('let savingCases'), app.indexOf('/* ---------------- Tabs')),ctx);
  return {ctx, calls, state};
}

test('Failed journal read never triggers an overwrite, failed saves preserve rows', async () => {
  const {ctx, calls, state} = setup();
  assert.equal(await ctx.saveCases([],state.activeFile,true),false);
  assert.deepEqual(calls,['GET']);
  assert.equal(await ctx.saveCases([]),false);
  state.serverOk = false;
  assert.equal(await ctx.saveCases([]),false);
  assert.deepEqual(state.activeRows,[{note:'keep'}]);
});

test('A new file cannot replace an existing file, even with different case',async ()=>{
  const {ctx,state} = setup();
  let writes = 0;
  ctx.apiJson=async (url,opts)=>{if(opts)writes++;return {datasets:[{name:'JOURNAL.csv'}]};};
  assert.equal(await ctx.saveCases([],state.activeFile,false,true),false);
  assert.equal(writes,0);
});

test('Quoted fields round-trip and truncated CSV is rejected',()=>{
  const {ctx}=setup();
  const row={cropId:'cachua',symptomIds:['loang_ung'],label:'moc_suong',note:'Ghi, "chú"\nhai dòng'};
  const csv=ctx.serializeCasesCsv([row]);
  assert.equal(ctx.parseCasesCsv(csv,true)[0].note,row.note);
  assert.throws(()=>ctx.parseCasesCsv(csv.slice(0,-1),true));
  assert.throws(()=>ctx.parseCasesCsv(csv.replace('loang_ung','unknown'),true));
  assert.throws(()=>ctx.parseCasesCsv('ma_cay,ma_cay,ma_benh,cac_trieu_chung',true));
  const dir='du-lieu/mau-huan-luyen';
  for (const name of readdirSync(join(root,dir)).filter(n=>n.endsWith('.csv'))) {
    const data = source(join(dir,name));
    const rows = ctx.parseCsvRows(data);
    const unknown = rows.slice(1).filter(row=>!vm.runInContext('Object.keys(CLASS_INDEX)',ctx).includes(row[2]));
    if (unknown.length) {
      assert.throws(()=>ctx.parseCasesCsv(data,true), new RegExp(unknown[0][2]));
      assert.equal(ctx.parseCasesCsv(data).length,rows.length-1-unknown.length);
    } else {
      assert.equal(ctx.parseCasesCsv(data,true).length,rows.length-1,name);
    }
  }
});

test('A catalog mismatch blocks editing and leaves the original file untouched', async () => {
  const {ctx,state,calls} = setup();
  state.journalError='Unknown label';
  assert.equal(await ctx.saveCases([]),false);
  assert.deepEqual(calls,[]);
  assert.deepEqual(state.activeRows,[{note:'keep'}]);
});
