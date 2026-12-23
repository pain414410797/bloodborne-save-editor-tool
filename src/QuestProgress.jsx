import React, {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import { tr } from './zh-dict.js';
import {quests} from './quest-data.js';
import {questFlags,questStateRanges,inferQuestFlagGroups,readQuestFlag,writeQuestFlag} from './quest-flags.js';
import {inferredFlagGroupOffset} from './flag-group-layout.js';
import {describeKnownFlagIds} from './quest-flag-meanings.js';
import {labelCharacterEntities} from './npc-entity-labels.js';
import {isUnclassifiedQuestFlag} from './quest-flag-groups.js';
import {questPaths,questPathMinimumLevels} from './quest-paths.js';
import {layoutQuestGraph} from './quest-graph-layout.js';
import {centeredGraphScroll} from './quest-graph-viewport.js';
import eventIndex from './npc-event-index.json';
import {buildQuestFlagMapIndex,questFlagMapEvidence} from './quest-flag-map-evidence.js';
const flagMapIndex=buildQuestFlagMapIndex(eventIndex);

export default function QuestProgress({editor,act,revision,onOpenFlags}) {
 const [name,setName]=useState('Eileen the Crow'),[zoom,setZoom]=useState(1),[selected,setSelected]=useState(null),[heights,setHeights]=useState({});
 const viewport=useRef(null), drag=useRef(null);
 useEffect(()=>{setSelected(null);},[name]);
 function centerView(){const el=viewport.current;if(el){el.scrollLeft=centeredGraphScroll(el.scrollWidth,el.clientWidth);el.scrollTop=0;}}
 function startPan(e) { if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('button'))return; const el=viewport.current;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,left:el.scrollLeft,top:el.scrollTop};el.setPointerCapture(e.pointerId);el.classList.add('is-panning');e.preventDefault(); }
 function movePan(e) {const d=drag.current;if(!d||d.id!==e.pointerId)return;viewport.current.scrollLeft=d.left-(e.clientX-d.x);viewport.current.scrollTop=d.top-(e.clientY-d.y);}
 function stopPan(e) {if(drag.current?.id!==e.pointerId)return;drag.current=null;viewport.current?.classList.remove('is-panning');}
 const flags=questFlags[name]||[],range=questStateRanges[name],paths=questPaths[name]||[];
 const groups=useMemo(()=>inferQuestFlagGroups(editor.data),[editor.data]);
 const graph=useMemo(()=>layoutQuestGraph(paths,heights,questPathMinimumLevels[name]),[paths,heights,name]);
 useLayoutEffect(()=>{centerView();},[name,graph.width]);
 useLayoutEffect(()=>{
  const nodes=viewport.current?.querySelectorAll('[data-graph-flag]');
  if(!nodes?.length)return;
  const measure=()=>setHeights(previous=>{
   let next=previous;
   for(const node of nodes){const id=node.dataset.graphFlag, h=node.offsetHeight;if(h && previous[id]!==h){if(next===previous)next={...previous};next[id]=h;}}
   return next;
  });
  // Measure immediately, then follow font, layout and active-border changes.
  measure();
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);
  nodes.forEach(el=>observer?.observe(el));
  window.addEventListener('resize',measure);
  return ()=>{observer?.disconnect();window.removeEventListener('resize',measure);};
 },[name,paths]);
 function baseFor(id){const group=Math.floor(id/1000);return Object.hasOwn(groups,group)?groups[group]:inferredFlagGroupOffset(group);}
 function status(id){const base=baseFor(id);if(base==null)return null;try{return readQuestFlag(editor,id,base);}catch{return null;}}
 function toggle(id){const on=status(id);setSelected(id);if(on===null)return;act(`设置 NPC 标记 ${id} 为${on?'关':'开'}`,()=>writeQuestFlag(editor,id,baseFor(id),!on));}
 const byId=new Map(flags.map(f=>[f.id,f]));
 const note=id=>{const f=byId.get(id);return f?labelCharacterEntities(describeKnownFlagIds(f.note,id,flags)):'状态描述不可用';};
 const known=flags.filter(f=>range && f.id>=range[0]&&f.id<=range[1]&&!isUnclassifiedQuestFlag(f));
 const active=known.filter(f=>status(f.id)===true);
 const mapped=new Set(graph.nodes.map(n=>n.id)),unmapped=flags.filter(f=>!mapped.has(f.id));
 const unmappedSections=[...new Set(unmapped.map(f=>f.section||'相关标记'))];
 const coords=new Map(graph.nodes.map(n=>[n.id,n]));
 const node=(id,style)=>{const on=status(id),outgoing=style?paths.filter(([,from])=>from===id):[],maps=questFlagMapEvidence(flagMapIndex,id);return <button type="button" data-graph-flag={id} className={`quest-graph-node ${on===true?'is-active':''} ${selected===id?'is-selected':''}`} style={style} onClick={()=>toggle(id)} aria-pressed={on===null?undefined:on} disabled={on===null} title={tr(note(id))}><span className="quest-graph-node-header"><strong>{id}</strong><span>{on===null?'不可用':on?'已开启':'未开启'}</span></span><span className="quest-graph-note">{tr(note(id))}</span><span className="quest-graph-map"><strong>置位于：</strong> {maps.set.length?maps.set.join(' · '):'无索引地图事件'}</span><span className="quest-graph-map"><strong>检测于：</strong> {maps.checked.length?maps.checked.join(' · '):'无索引地图事件'}</span>{outgoing.map(([section,from,to,condition],i)=><span className="quest-graph-outcome" key={`${to}-${i}`}><strong>→ {to}</strong> · {tr(condition)}</span>)}</button>;};
 function edgePath(edge){const a=coords.get(edge.from),b=coords.get(edge.to),x1=a.x+a.width/2,y1=a.y+a.height,x2=b.x+b.width/2,y2=b.y,mid=(y1+y2)/2;return `M ${x1} ${y1} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}`;}
 const related=selected===null?[]:paths.filter(([,a,b])=>a===selected||b===selected);
 return <section className="panel quest-progress"><div className="panel-heading"><div><span className="eyebrow">实验功能</span><h3>任务流程</h3></div><button className="button secondary" onClick={()=>onOpenFlags(name)}>打开标记编辑器</button></div>
 <p>点击标记即可切换。箭头表示已研究的转移，虚线箭头为推测。其他分支与标记位置可能未知。每次点击只改变一个标记，而非整个任务状态。地图标签显示已索引的事件脚本写入与检测，可能涉及多个区域；对话脚本与未解析调用未完整索引。</p>
 <label className="field quest-progress-select"><span className="field-label">NPC</span><select value={name} onChange={e=>{setZoom(1);setName(e.target.value);}}>{quests.filter(q=>questFlags[q.name]).map(q=><option key={q.name} value={q.name}>{tr(q.name)}</option>)}</select></label>
 {active.length>0?<p className="quest-active-summary"><strong>此存档中已开启：</strong> {active.map(f=>f.id).join('、')}。同时存在多个活动状态可能表示存档冲突或异常。</p>:<p className="quest-active-summary">此 NPC 状态范围内未识别到已开启的状态，或其位置不可用。</p>}
 {graph.nodes.length>0?<><div className="quest-map-toolbar"><span>拖动或滚动以平移，使用按钮缩放。点击节点可切换其标记。</span><div className="button-row"><button type="button" className="button secondary" aria-label="缩小" onClick={()=>setZoom(z=>Math.max(.5,Math.round((z-.1)*10)/10))} disabled={zoom<=.5}>−</button><span aria-live="polite">{Math.round(zoom*100)}%</span><button type="button" className="button secondary" aria-label="放大" onClick={()=>setZoom(z=>Math.min(1.5,Math.round((z+.1)*10)/10))} disabled={zoom>=1.5}>+</button><button type="button" className="button secondary" onClick={()=>{setZoom(1);requestAnimationFrame(centerView);}}>重置视图</button></div></div>
 <div className="quest-map-viewport" ref={viewport} tabIndex={0} role="region" aria-label="任务流程图" onPointerDown={startPan} onPointerMove={movePan} onPointerUp={stopPan} onPointerCancel={stopPan} onLostPointerCapture={stopPan}><div className="quest-graph-bounds" style={{width:graph.width*zoom,height:graph.height*zoom}}><div className="quest-graph-stage" style={{width:graph.width,height:graph.height,left:`calc(50% - ${graph.width*zoom/2}px)`,transform:`scale(${zoom})`}}><svg className="quest-graph-edges" width={graph.width} height={graph.height} aria-hidden="true"><defs><marker id="quest-graph-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor"/></marker></defs>{graph.edges.map((edge,i)=><path key={`${edge.from}-${edge.to}-${i}`} d={edgePath(edge)} strokeDasharray={edge.inferred?'7 5':undefined} markerEnd="url(#quest-graph-arrow)"/>)}</svg>{graph.nodes.map(n=><React.Fragment key={n.id}>{node(n.id,{position:'absolute',left:n.x,top:n.y,width:n.width})}</React.Fragment>)}</div></div></div>
 {selected!==null&&<div className="quest-graph-details" aria-live="polite"><strong>标记 {selected}</strong><p>{tr(note(selected))}</p>{related.length>0&&<><h4>关联路径</h4><ul>{related.map(([section,from,to,condition],i)=><li key={i}><strong>{from} → {to}</strong> · {tr(condition)} <small>({tr(section)})</small></li>)}</ul></>}</div>}
 <p className="panel-note">仅绘制已研究的关联。标记可在未满足全部条件时被置位，游戏重新载入时也可能修改它。</p></>:<p>此 NPC 的转移路径尚未整理，可用标记列于下方。</p>}
 {unmapped.length>0&&<details className="quest-unmapped"><summary><strong>未整理关联路径的标记（{unmapped.length}）</strong></summary><p>这些标记包括其他状态、对话、奖励与研究项。点击可切换；其排列不代表存在转移关系。</p>{unmappedSections.map(section=><div key={section}><h4>{tr(section)}</h4><div className="quest-path-states">{unmapped.filter(f=>(f.section||'相关标记')===section).map(f=><React.Fragment key={`${section}-${f.id}`}>{node(f.id)}</React.Fragment>)}</div></div>)}</details>}
 </section>;
}
