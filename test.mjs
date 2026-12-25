import {tools,run} from './kit.mjs'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
const checks=[
 x=>x.issues.length===3,x=>x.costUSD===1.2194&&x.netUSD===2.7806,x=>x.issues.length===3,x=>x.firstDivergence===2&&x.totalMs===230,x=>x.issues.length===3,x=>x[0].tool==='A',x=>!x.toml.includes('reader.mjs')&&x.toml.includes('enabled = false'),x=>x[0].status==='not found'&&x[1].status==='substring found',x=>x[0].score===31.2,x=>x[1].hit&&!x[2].hit]
let i=0
for(let [name,t] of Object.entries(tools)){
 assert(checks[i++](run(name,t.sample)),name)
 assert.throws(()=>run(name,{}))
}
assert(run('agent_proof',{expected:1,id:'id',rows:[{id:0}],required:[]}).pass)
assert(!run('agent_cache',{project:'other',ops:[tools.agent_cache.sample.ops[1]]})[0].hit)
assert.throws(()=>run('tool_bench',{runs:tools.tool_bench.sample.runs.map((r,i)=>({...r,task:String(i)}))}))
assert(!JSON.stringify(run('agent_pack',{mcpServers:{demo:{command:'node',env:{KEY:'SECRET'},args:['SECRET']}}})).includes('SECRET'))
assert(run('content_check',{...tools.content_check.sample,srt:'1\n00:00:00,000 --> 00:00:02,000\nHello'}).pass)
const queries=[['initialize',{protocolVersion:'2025-06-18'}],['tools/list',{}],...Object.entries(tools).map(([name,t])=>['tools/call',{name,arguments:t.sample}])]
const input=queries.map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n'
let p=spawnSync(process.execPath,['agent.mjs'],{cwd:import.meta.dirname,encoding:'utf8',input})
assert.equal(p.status,0)
const replies=p.stdout.trim().split('\n').map(s=>JSON.parse(s).result)
assert.equal(replies[1].tools.length,10)
checks.forEach((check,i)=>assert(check(JSON.parse(replies[i+2].content[0].text))))
console.log('PASS: 10 samples, 10 malformed inputs, 5 edge cases, MCP list and 10 stdio calls')


