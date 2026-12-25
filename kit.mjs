/* Agent Ten 0.1 | No dependencies. Read-only analysis except in-memory cache. */
const cache=new Map(), fail=m=>{throw Error(m)}, num=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0?x:fail('Expected a nonnegative number'), str=x=>typeof x==='string'&&x.trim()?x:fail('Missing text or ID'), list=x=>Array.isArray(x)&&x.length?x:fail('Expected a nonempty array'), norm=x=>str(x).normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()
const unique=(xs,key)=>{let ids=new Set;for(const x of list(xs)){let k=str(x[key]);if(ids.has(k))fail('Duplicate '+key);ids.add(k)}return xs}
const report=issues=>({pass:!issues.length,issues})
const stats=a=>({count:a.length,total:a.reduce((s,x)=>s+x,0)})
export const tools={}
function add(name,title,description,sample,run){tools[name]={title,description,sample,run}}
add('agent_proof','결과물 검수','Check row count, unique IDs and required fields.',{expected:3,id:'id',required:['url'],rows:[{id:'a',url:'example.org'},{id:'a',url:''}]},a=>{
 const issues=[],ids=new Set, rows=a.rows
 if(!Array.isArray(rows)||!Number.isSafeInteger(num(a.expected)))fail('Invalid rows or count')
 if(rows.length!==a.expected)issues.push({expected:a.expected,actual:rows.length})
 rows.forEach((r,i)=>{for(let k of new Set([str(a.id),...a.required]))if(!Object.hasOwn(r,k)||!String(r[k]??'').trim())issues.push({row:i+1,missing:k})
 let id=String(r[a.id]??'').trim();if(id&&ids.has(id))issues.push({row:i+1,duplicate:id});ids.add(id)})
 return report(issues)
})
add('agent_cost','제작 원가','Compute USD contribution by job. Rates are USD per million tokens.',{jobs:[{id:'video',input:4000,output:1200,inRate:2,outRate:8,fees:1,revenue:4},{id:'post',input:500,output:100,inRate:2,outRate:8,fees:0.2,revenue:0}]},a=>{
 const round=x=>+num(Math.abs(x)).toFixed(8)*Math.sign(x)
 const jobs=unique(a.jobs,'id').map(j=>{let cost=round((num(j.input)*num(j.inRate)+num(j.output)*num(j.outRate))/1e6+num(j.fees));return {id:j.id,cost,net:round(num(j.revenue)-cost)}})
 return {jobs,costUSD:round(stats(jobs.map(x=>x.cost)).total),netUSD:round(stats(jobs.map(x=>x.net)).total)}
})
add('listing_check','상품 오류','Compare listing against catalog by SKU, price, unit and image URL syntax. Same currency only.',{catalog:[{sku:'A',price:9000,unit:'500g'}],listings:[{sku:'A',price:900,unit:'50g',image:'broken'}]},a=>{
 let issues=[],ref=new Map(unique(a.catalog,'sku').map(r=>[r.sku,r])),seen=new Set
 for(let r of list(a.listings)){let sku=str(r.sku),c=ref.get(sku)
 if(seen.has(sku))issues.push({sku,error:'duplicate'});seen.add(sku)
 if(!c)issues.push({sku,error:'unknown'})
 else for(let field of ['price','unit']){let convert=field==='price'?num:norm;if(convert(c[field])!==convert(r[field]))issues.push({sku,field,expected:c[field],actual:r[field]})}
 if(!URL.canParse(r.image)||!['https:','http:'].includes(new URL(r.image).protocol))issues.push({sku,error:'image URL'})}
 for(let sku of ref.keys())if(!seen.has(sku))issues.push({sku,error:'missing listing'})
 return report(issues)
})
add('agent_replay','실행 기록 비교','Replay ordered trace summaries without executing actions. Find divergence, errors and retries.',{baseline:['read','render','save'],events:[{step:'read',ms:20,ok:true},{step:'render',ms:120,ok:false},{step:'render',ms:90,ok:true}]},a=>{
 let events=list(a.events),base=list(a.baseline),seen=new Set,retries=[],errors=[],first=null,totalMs=0
 events.forEach(({step,ms,ok},i)=>{str(step);if(typeof ok!=='boolean')fail('ok must be boolean')
 totalMs+=num(ms);if(seen.has(step))retries.push(i+1);seen.add(step);if(!ok)errors.push(i+1)
 if(first===null&&(!ok||base[i]!==step))first=i+1})
 return {firstDivergence:first??(events.length<base.length?events.length+1:null),errors,repeatedSteps:retries,totalMs,missing:base.filter(x=>!seen.has(x))}
})
add('content_check','자막 검사','Audit SRT timing, overlaps, line width in characters and reading speed.',{srt:'1\n00:00:00,000 --> 00:00:02,000\nFirst line\n\n2\n00:00:01,800 --> 00:00:02,100\nThis sentence is too fast to read.',maxChars:28,maxCps:18},a=>{
 let issues=[],end=0,blocks=str(a.srt).trim().split(/\r?\n\s*\r?\n/)
 const time=t=>{let m=/^(\d{2,}):([0-5]\d):([0-5]\d)[,.](\d{3})$/.exec(t);return m?+m[1]*3600 + +m[2]*60 + +m[3]+m[4]/1000:NaN}
 blocks.forEach((b,i)=>{let lines=b.split(/\r?\n/);if(/^\d+$/.test(lines[0]))lines.shift()
 let [start,stop]=lines.shift().split(/\s+-->\s+/).map(time),flag=error=>issues.push({cue:i+1,error})
 if(!(stop>start))return flag('invalid timing')
 if(start<end)flag('overlap');end=Math.max(end,stop)
 if(!lines.join('').trim())flag('empty')
 if(lines.some(l=>[...l].length>num(a.maxChars)))flag('long line')
 if([...lines.join('')].length/(stop-start)>num(a.maxCps))flag('too fast')})
 return {cues:blocks.length,...report(issues)}
})
add('tool_bench','도구 성능 비교','Rank measured runs by pass rate, then tokens. Use identical task sets.',{runs:[{tool:'A',task:'1',ok:true,ms:50,tokens:650},{tool:'B',task:'1',ok:false,ms:12,tokens:110}]},a=>{
 let signature
 return [...Map.groupBy(list(a.runs),r=>str(r.tool))].map(([tool,rows])=>{
 let sig=JSON.stringify(unique(rows,'task').map(r=>r.task).sort());signature??=sig;if(sig!==signature)fail('Different tasks')
 let ms=rows.map(r=>num(r.ms)).sort((a,b)=>a-b)
 return {tool,n:rows.length,passRate:rows.filter(r=>typeof r.ok==='boolean'?r.ok:fail('Invalid ok')).length/rows.length,p95ms:ms[Math.ceil(ms.length*.95)-1],tokens:stats(rows.map(r=>num(r.tokens))).total}
 }).sort((a,b)=>b.passRate-a.passRate||a.tokens-b.tokens)
})
add('agent_pack','MCP 설정 변환','Generate disabled Codex TOML from Claude-style server names and known runtimes. Discards all args, paths and environment values.',{mcpServers:{reader:{command:'node',args:['reader.mjs']},other:{command:'custom'}}},a=>{
 let skipped=[],parts=[]
 for(let [k,v] of Object.entries(a.mcpServers)){if(!/^[a-zA-Z0-9_-]{1,48}$/.test(k)||!['node','npx','python','python3','uvx'].includes(v?.command)){skipped.push('unsupported entry');continue}
 parts.push('[mcp_servers.'+k+']\nenabled = false\ncommand = "'+v.command+'"\nargs = []')}
 return {toml:parts.join('\n\n'),skipped,notice:'Template only. Review executable and restore arguments locally.'}
})
add('source_check','인용 대조','Check normalized quotes against supplied excerpts. No live fetch or truth judgment.',{sources:[{id:'s1',text:'Annual sales rose 12% in 2025.'}],claims:[{id:'s1',quote:'rose 21%'},{id:'s1',quote:'rose 12%'}]},a=>{
 let m=new Map(unique(a.sources,'id').map(x=>[x.id,norm(x.text)]))
 return list(a.claims).map(({id,quote},i)=>{let t=m.get(str(id)),q=norm(quote),pos=t?.indexOf(q)
 return {claim:i+1,status:!t?'missing source':pos<0?'not found':'substring found',context:pos>=0?t.slice(Math.max(0,pos-32),pos+q.length+32):null}})
})
add('trend_gap','관심도 격차','Compare 0–100 scores on the same scale. Rank positive overseas growth with local gaps.',{topics:[{topic:'Robotics',global:88,previous:40,local:23},{topic:'Storage',global:70,previous:79,local:20}]},a=>{
 return unique(a.topics,'topic').map(({topic,global:g,previous:p,local:l})=>{
 if([g,p,l].some(x=>num(x)>100))fail('Score above 100')
 return {topic,gap:g-l,growth:g-p,score:Math.max(0,g-l)*Math.max(0,g-p)/100}
 }).sort((x,y)=>y.score-x.score)
})
add('agent_cache','중복 요청 캐시','Process-memory TTL cache. Use unique project, key and revision. No secrets. Operations put/get/delete.',{project:'demo',ops:[{op:'put',key:'post',revision:'v1',ttl:60,value:'draft'},{op:'get',key:'post',revision:'v1'},{op:'get',key:'post',revision:'v2'}]},a=>{
 const pending=new Map(cache),now=Date.now()
 for(let [id,v] of pending)if(v.until<=now)pending.delete(id)
 let results=list(a.ops).map(x=>{let id=JSON.stringify([str(a.project),str(x.key),str(x.revision)])
 if(id.length>512)fail('Key too long')
 if(x.op==='delete')return {deleted:pending.delete(id)}
 if(x.op==='put'){if(str(x.value).length>32000||!num(x.ttl)||x.ttl>86400)fail('Invalid size or TTL')
 pending.set(id,{value:x.value,until:now+x.ttl*1000});if(pending.size>128)pending.delete(pending.keys().next().value);return {stored:true}}
 if(x.op!=='get')fail('Invalid operation')
 return pending.has(id)?{hit:true,value:pending.get(id).value}:{hit:false}})
 cache.clear();for(let [k,v] of pending)cache.set(k,v);return results
})
export function run(name,data){if(!Object.hasOwn(tools,name))fail('Unknown tool');return tools[name].run(data)}
