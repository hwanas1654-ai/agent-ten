import {createInterface} from 'node:readline'
import {readFileSync} from 'node:fs'
import {tools,run} from './kit.mjs'
const schema=x=>Array.isArray(x)?{type:'array',items:schema(x[0])}:typeof x==='object'?{type:'object',properties:Object.fromEntries(Object.entries(x).map(([k,v])=>[k,schema(v)])),required:Object.keys(x)}:{type:typeof x}
const list=Object.entries(tools).map(([name,t])=>{
 const inputSchema=schema(t.sample)
 if(name==='agent_pack')inputSchema.properties.mcpServers={type:'object'}
 if(name==='agent_proof')inputSchema.properties.rows.items={type:'object'}
 if(name==='agent_cache')inputSchema.properties.ops.items.required=['op','key','revision']
 return {name,description:t.description+' Example: '+JSON.stringify(t.sample),inputSchema}
})
function rpc(q){
 let {id,method,params}=q
 if(id===undefined)return
 const reply={jsonrpc:'2.0',id}
 try{
 if(method==='initialize')reply.result={protocolVersion:['2024-11-05','2025-03-26','2025-06-18','2025-11-25'].includes(params.protocolVersion)?params.protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'agent-ten',version:'0.1.0'}}
 else if(method==='ping')reply.result={}
 else if(method==='tools/list')reply.result={tools:list}
 else if(method==='tools/call'){
 try{reply.result={content:[{type:'text',text:JSON.stringify(run(params.name,params.arguments))}]}}
 catch(e){reply.result={isError:true,content:[{type:'text',text:e.message}]}}
 }else reply.error={code:-32601,message:'Unknown method'}
 }catch{reply.error={code:-32602,message:'Invalid parameters'}}
 console.log(JSON.stringify(reply))
}
const [cmd,file]=process.argv.slice(2)
if(!cmd||cmd==='mcp'){
 for await(const line of createInterface({input:process.stdin})){
 try{rpc(JSON.parse(line))}catch{console.log(JSON.stringify({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Invalid JSON'}}))}
 }
}else if(cmd==='list')console.log(JSON.stringify(list,null,2))
else if(cmd==='demo')for(let [name,t] of Object.entries(tools))console.log(name,JSON.stringify(run(name,t.sample)))
else console.log(JSON.stringify(run(cmd,JSON.parse(readFileSync(file||0,'utf8').replace(/^\uFEFF/,''))),null,2))
