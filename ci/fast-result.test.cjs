'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const result=require('./fast-result.cjs');
const adapter=require('./docs-policy/controller.cjs');
const repo='antoniodowling/file-validation-wizard', head='a'.repeat(40), base='b'.repeat(40);
function snapshot(filename='src/main.ts') {
  return {pr:{state:'open',draft:false,user:{login:'antoniodowling',id:26848379},labels:[],
    base:{ref:'main',sha:base,repo:{full_name:repo}},head:{sha:head,repo:{full_name:repo}},changed_files:1},
    shared:1,files:[{filename}],reviews:[],threads:[]};
}
test('inactive mode and incomplete or untrusted candidates never succeed',async()=>{
  const s=snapshot();
  assert.equal((await result.assess({s,mode:'off'})).state,'pending');
  assert.equal((await result.assess({s,mode:undefined})).state,'pending');
  for(const changes of [{shared:2},{files:[]},{pr:{...s.pr,draft:true}},{pr:{...s.pr,head:{repo:{full_name:'foreign/repo'}}}}])
    assert.equal((await result.assess({s:{...s,...changes},mode:'lean'})).state,'failure');
});
test('current owner review, holds and objections are enforced',async()=>{
  const s=snapshot();
  assert.match((await result.assess({s,mode:'lean'})).description,/owner review/);
  for(const changed of [{pr:{...s.pr,labels:[{name:'merge-hold'}]}},
    {reviews:[{id:9,user:{id:1},state:'CHANGES_REQUESTED'}]}])
    assert.match((await result.assess({s:{...s,...changed},mode:'lean'})).description,/hold/);
});
test('CI control changes require successful validation and current review',async()=>{
  const s=snapshot('ci/fast-ci.py');
  s.reviews=[{id:7,user:{id:26848379,login:'antoniodowling'},state:'COMMENTED',commit_id:head,
    submitted_at:'2026-10-27T00:00:00Z',body:`LGTM\n<!-- chatgpt-hourly-pr-review:v1 head=${head} -->`}];
  const original=adapter.workflowCI;
  try {
    for(const state of ['pending','failure','success']){
      adapter.workflowCI=async()=>({state,description:'Validation result'});
      assert.equal((await result.assess({s,mode:'lean'})).state,state);
    }
  } finally { adapter.workflowCI=original; }
});
test('success describes the owner review that was actually required',async()=>{
  const s=snapshot();
  s.reviews=[{id:7,user:{id:26848379,login:'antoniodowling'},state:'COMMENTED',commit_id:head,
    submitted_at:'2026-10-27T00:00:00Z',body:`LGTM\n<!-- chatgpt-hourly-pr-review:v1 head=${head} -->`}];
  const original=adapter.workflowCI;
  try {
    adapter.workflowCI=async()=>({state:'success',description:'Current code CI passed; no review requirement'});
    assert.equal((await result.assess({s,mode:'lean'})).description,'Current-head validation and owner review passed');
  } finally { adapter.workflowCI=original; }
});

test('metadata relay reevaluates live holds but never qualifies as source CI',async t=>{
  const gate=require('./docs-policy/integration.cjs');
  const s=snapshot();
  s.pr.number=7;
  s.pr.head.ref='candidate';
  s.pr.labels=[{name:'merge-hold'}];
  s.reviews=[{id:7,user:s.pr.user,state:'COMMENTED',commit_id:head,submitted_at:'2026-10-27T00:00:00Z',
    body:`LGTM\n<!-- chatgpt-hourly-pr-review:v1 head=${head} -->`}];
  t.mock.method(adapter,'snapshot',async()=>s);
  t.mock.method(gate,'currentPolicySource',async()=>true);
  const run={id:8,path:'.github/workflows/review-activity.yml',status:'completed',event:'pull_request',
    head_sha:head,head_branch:s.pr.head.ref,repository:{full_name:repo},head_repository:{full_name:repo}};
  const published=[];
  const notify=changes=>result.control({context:{eventName:'workflow_run',payload:{workflow_run:{id:8}}},
    github:{rest:{actions:{getWorkflowRun:async()=>({data:{...run,...changes}}),listWorkflowRuns:'runs'},
      pulls:{list:'prs'}},paginate:async(endpoint,args)=>{
        if(endpoint==='prs')return [s.pr];
        assert.equal(args.workflow_id,'fast-ci.yml');
        return [];
      }},mode:'lean',publish:async status=>published.push(status)});
  for(const change of [{status:'in_progress'},{path:'other.yml'},{head_sha:base},{head_branch:'other'},
      {head_repository:{full_name:'fork/repo'}},{repository:{full_name:'other/repo'}},{event:'push'}])
    await notify(change);
  assert.deepEqual(published,[]);
  await notify({});
  assert.deepEqual(published.map(p=>p.state),['pending','failure']);
  assert.match(published.at(-1).description,/hold/);
  s.pr.labels=[];
  await notify({});
  assert.equal(published.at(-1).state,'pending');
  assert.match(published.at(-1).description,/CI handoff/);
  await notify({event:'pull_request_review'});
  assert.equal(published.length,6);
  assert.ok(published.every(p=>p.sha===head && p.contextName==='Fast CI' && p.state!=='success'));
});

test('public PR event routing keeps publication on main and the relay unprivileged',()=>{
  const workflow=name=>require('node:fs').readFileSync(`.github/workflows/${name}.yml`,'utf8');
  const relay=workflow('review-activity');
  assert.match(relay,/^permissions: \{\}$/m);
  assert.doesNotMatch(relay,/uses:|secrets\.|environment:|pull_request_target/);
  assert.match(relay,/pull_request:\n    branches: \[main\]\n    types: \[edited, labeled, unlabeled, closed\]/);
  for(const [publisher,source] of [['fast-ci-result','Fast CI'],['docs-automerge','Validate handoff']]){
    const text=workflow(publisher);
    assert.doesNotMatch(text,/^  pull_request(?:_target)?:/m);
    assert.match(text,/workflow_run:\n    workflows: .*Review activity/);
    assert.ok(text.includes(source));
    assert.match(text,/ref: refs\/heads\/main/);
    assert.match(text,/persist-credentials: false/);
    assert.match(text,/permission-statuses: write/);
  }
});
