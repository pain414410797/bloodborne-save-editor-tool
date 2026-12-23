import React, {useState} from 'react';
import { tr } from './zh-dict.js';
import {quests} from './quest-data.js';
import {inferredFlagGroupOffset} from './flag-group-layout.js';
import {eileenCharacterCandidate, setEileenCharacterCandidate} from './eileen-research.js';
import {flagAddress, inferQuestFlagGroups, questFlags, questStateRanges, readQuestFlag, writeQuestFlag} from './quest-flags.js';
import eventIndex from './npc-event-index.json';
import characterCandidates from './npc-character-candidates.json';
import npcEffects from './npc-speffects.json';
import {npcInternalNames,internalNameSource} from './npc-internal-names.js';
import {characterCandidate, writeCharacterCandidate} from './npc-character-state.js';
import {characterEntityLabel,labelCharacterEntities} from './npc-entity-labels.js';
import {describeKnownFlagIds,relatedFlagMeanings} from './quest-flag-meanings.js';
import {isUnclassifiedQuestFlag} from './quest-flag-groups.js';

export default function QuestResearch({editor, act, revision, initialSearch = ''}) {
  const [search, setSearch] = useState(initialSearch);
  const [offsets, setOffsets] = useState({});
  const [customFlag, setCustomFlag] = useState('');
  const inferred = inferQuestFlagGroups(editor.data);
  function groupBase(id) {
    const group = Math.floor(id / 1000);
    if (Object.hasOwn(offsets, group)) {
      const value = offsets[group].trim();
      return /^\d+$/.test(value) ? Number(value) : null;
    }
    return Object.hasOwn(inferred,group) ? inferred[group] : inferredFlagGroupOffset(group);
  }
  function control({id, note}, questEntries=[]) {
    const base = groupBase(id);
    let checked = false, address = null;
    if (base !== null) try { address = flagAddress(editor,id,base); checked = readQuestFlag(editor,id,base); } catch {}
    const writes = eventIndex.flags[id] || [];
    const related = relatedFlagMeanings(note,id,questEntries);
    return <div key={id}><label className="quest-flag">
      <input type="checkbox" disabled={!address} checked={checked} onChange={event=>act(`设置 NPC 标记 ${id} 为${event.target.checked ? '开' : '关'}`,()=>writeQuestFlag(editor,id,base,event.target.checked))}/>
      <span><strong>{id}</strong> · {labelCharacterEntities(describeKnownFlagIds(note,id,questEntries))}{related.length>0&&<small>相关：{related.map(({id,meaning})=>`${id} — ${tr(meaning)}`).join(' · ')}</small>}<small>{address ? `存档偏移 +${address.offset-editor.flagOffset}，掩码 0x${address.mask.toString(16).padStart(2,'0')} · ${Object.hasOwn(offsets, Math.floor(id/1000)) ? '手动映射' : '推断映射'}` : `请在下方设置组 ${Math.floor(id/1000)} 的偏移以启用`}</small></span>
    </label>{writes.length>0&&<details className="quest-script-refs"><summary>脚本写入位置（{writes.length}）</summary><ul>{writes.map((site,i)=>{const checks=eventIndex.checks?.[site.checksKey];return <li key={i}>{site.map} · 事件 {site.event} · 指令 {site.instruction} · {site.action}{site.caller != null && ` · 由 ${site.caller} 调用，槽位 ${site.slot}`}{!!checks?.flags?.length&&<div>事件内某处检测的标记：{checks.flags.map(([flag,state])=>{const [context]=relatedFlagMeanings(String(flag),id,questEntries);return `${flag}${context ? `（${tr(context.meaning)}）` : ''} ${state?'开':'关'}`;}).join(', ')}</div>}{!!checks?.characters?.length&&<div>事件内某处检测的角色：{checks.characters.map(([id,state])=>`${id}${characterEntityLabel(id) ? ` (${characterEntityLabel(id)})` : ''} ${state?'已死亡':'存活'}`).join('、')}</div>}</li>;})}</ul><small>已安装脚本：字面写入及同文件调用解析出的参数。检测可能属于不同分支，不一定对应所选写入。未解析调用、公共事件调用与对话未纳入索引。</small></details>}</div>;
  }
  let eileenCharacter=null, eileenCharacterError='';
  try { eileenCharacter=eileenCharacterCandidate(editor); } catch (error) { eileenCharacterError=error.message; }
  function controlsFor(quest) {
    const flags = questFlags[quest.name];
    if (!flags) return <p className="panel-note">{quest.name === 'Blood Minister' ? '开场过场角色。在已检查的地图事件中，未确认其持续存在的 NPC 任务或复活标记；诊所窗口的角色是伊奥夫卡，而非血衣主教。' : '在已检查的脚本中未找到受支持的标记关联。'}</p>;
    const candidates=characterCandidates.filter(candidate=>candidate.npc===quest.name);
    const unknownFlags = flags.filter(isUnclassifiedQuestFlag);
    const knownFlags = flags.filter(flag=>!isUnclassifiedQuestFlag(flag));
    const sections = [...new Set(knownFlags.map(flag=>flag.section || '相关标记'))];
    const stateRange = questStateRanges[quest.name];
    let active = [];
    if (stateRange && groupBase(stateRange[0]) !== null) {
      try { active = flags.filter(flag=>!flag.marker && flag.id>=stateRange[0] && flag.id<=stateRange[1] && readQuestFlag(editor,flag.id,groupBase(flag.id))); } catch {}
    }
    return <div className="quest-flag-sections">
      {!!npcInternalNames[quest.name]?.length&&<details className="quest-entry"><summary><strong>NPC 内部名称</strong></summary><p>来自<a href={internalNameSource} target="_blank" rel="noopener noreferrer">内部名称数据挖掘资料</a>的日文名与英译。这些是 NPC 数据 ID，并非存档标记；不同变体可能使用不同 ID。</p>{npcInternalNames[quest.name].map(entry=><div key={entry.id}><strong>{tr(entry.official)} · NPC 数据 ID {entry.id}</strong><p>{entry.jp} · {tr(entry.translation)}{entry.note&&` · ${tr(entry.note)}`}</p></div>)}</details>}
      {!!npcEffects[quest.name]?.length&&<details className="quest-entry"><summary><strong>NPC 参数效果（参考）</strong></summary><p>摘录自 NPCs SpEffects.xlsx。ID 为 NPC 参数 ID，并非存档标记或可编辑宝石。数值描述游戏数据变体。</p>{npcEffects[quest.name].map((entry,i)=><div key={i}><strong>{tr(entry.name)} · {tr(entry.status)} · {tr(entry.location)}</strong><small> 参数 {entry.id} · {tr(entry.sheet)}</small><p>{entry.values.map(x=>`${tr(x.label)}: ${x.value}`).join(' · ')}</p></div>)}</details>}
      {candidates.length>0&&<details className="quest-entry"><summary><strong>候选角色状态位（{candidates.length}）</strong></summary><p>这些位置由已安装原版地图角色列表与观测到的伊琳状态位推断。它们可能表示当前加载地图的临时状态；其他角色的含义与顺序未知。角色数量吻合并不能证明布局一致。每个开关仅修改一个位；请备份并在可丢弃的存档上测试。</p>{candidates.map(candidate=>{let address=null,error='';try{address=characterCandidate(editor,candidate);}catch(e){error=e.message;}return <label className="quest-flag" key={`${candidate.map}-${candidate.entity}`}><input type="checkbox" disabled={!address} checked={address?.enabled || false} onChange={event=>act(`设置候选角色位 ${candidate.entity}`,()=>writeCharacterCandidate(editor,candidate,event.target.checked))}/><span><strong>{tr(candidate.label)}</strong> · {candidate.map} · 实体 {candidate.entity}<small>{address ? `候选索引 ${candidate.index} / ${candidate.count} · 字节 0x${address.offset.toString(16).toUpperCase()} · 掩码 0x${address.mask.toString(16).padStart(2,'0')} · 含义未知` : `不可用：${error}`}</small></span></label>;})}</details>}
      {stateRange && <p>根据脚本证据，状态范围 {stateRange[0]}–{stateRange[1]} 与此 NPC 相关。许多具体含义仍未知。游戏在设置新状态前常会清除整个范围；这些复选框每次仅修改一个位。{active.length>1 && ` 当前有多个状态标记同时开启（${active.map(flag=>flag.id).join('、')}）。`}</p>}
      {sections.map(section=><div key={section}><h4>{tr(section)}</h4>{quest.name==='Eileen the Crow' && section==='First encounter death research' && <label className="quest-flag"><input type="checkbox" disabled={!eileenCharacter} checked={eileenCharacter?.enabled || false} onChange={event=>act(`设置伊琳角色状态位为${event.target.checked?'开':'关'}`,()=>setEileenCharacterCandidate(editor,event.target.checked))}/><span><strong>亚南中心角色状态位</strong> · 在加载亚南中心时死亡后观测到；这似乎是临时的地图角色状态，而非永久任务标记。<small>{eileenCharacter ? `存档字节 0x${eileenCharacter.offset.toString(16).toUpperCase()} · 掩码 0x10 · 所提供抓包中为 0x3ED8E；地址可能不同` : `不可用：${eileenCharacterError}`}</small></span></label>}{knownFlags.filter(flag=>(flag.section || '相关标记') === section).map(flag=>control(flag,flags))}</div>)}
      {unknownFlags.length>0&&<details className="quest-entry associated-range"><summary><strong>关联范围内的标记（{unknownFlags.length}）</strong></summary><p>这些标记与此 NPC 相关，但各自的具体含义尚未确认。</p>{unknownFlags.map(flag=>control(flag,flags))}</details>}
    </div>;
  }
  const filtered = quests.filter(quest => `${quest.name} ${quest.area} ${quest.route} ${tr(quest.name)} ${tr(quest.area)} ${tr(quest.route)} ${quest.flags || ''} ${JSON.stringify(questFlags[quest.name] || [])} ${JSON.stringify(npcInternalNames[quest.name] || [])}`.toLowerCase().includes(search.toLowerCase()));
  const numericFlag = /^\d+$/.test(customFlag.trim()) ? Number(customFlag) : null;
  const calibrationGroups = [...new Set([1, ...Object.values(questFlags).flat().map(flag=>Math.floor(flag.id/1000)), ...(numericFlag !== null ? [Math.floor(numericFlag/1000)] : [])])].sort((a,b)=>a-b);
  return <section className="panel quest-research">
    <div className="panel-heading"><div><span className="eyebrow">实验功能</span><h3>NPC 任务与遭遇</h3></div></div>
    <p>高级控制：这些是单个事件位，而非经验证的任务或复活预设。推断与手动填写的地址可能有误；请备份存档并在可丢弃的副本上测试。游戏载入时可能覆写标记。</p>
    <p>已知情况下标记按事件顺序分组；分支为互斥选项，并非待办清单。第 1 组的偏移由多个存档中的初始任务状态推断，尚未通过在游戏中修改 NPC 进行验证。</p>
    <p>NPC 路线与首领、世界时间、其他角色及奖励相互作用。此列表包含本体与《老猎人》DLC；分支与详情请参考链接攻略。</p>
    <label className="field"><span className="field-label">搜索任务</span><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="名称、区域或标记…"/></label>
    <div className="quest-list">{filtered.map(quest=><details key={quest.name} className="quest-entry"><summary><strong>{tr(quest.name)}</strong><span>{tr(quest.area)}{quest.dlc ? ' · DLC' : ''}</span></summary><p>{tr(quest.route)}</p>{quest.rewards&&<p><strong>奖励：</strong> {tr(quest.rewards)}</p>}{quest.flags&&<p><strong>脚本研究：</strong> {tr(quest.flags)}</p>}{controlsFor(quest)}</details>)}{!filtered.length&&<p>无匹配的 NPC。</p>}</div>
    <details className="quest-entry"><summary><strong>全部候选全局状态范围</strong></summary>
      <p>范围 1000–1459 在公共事件脚本中初始化；1700–1819 包含额外的 NPC 相关标记。部分描述世界或 NPC 状态；未分配的范围及其顺序尚未确定。每个复选框仅修改一个位。</p>
      {[...Array.from({length:14},(_,i)=>[1000+i*20,1019+i*20]),[1280,1289],[1290,1299],...Array.from({length:8},(_,i)=>[1300+i*20,1319+i*20]),[1700,1719],[1720,1739],[1740,1759],[1760,1779],[1780,1799],[1800,1819]].map(([start,end])=><details key={start} className="quest-entry"><summary><strong>{start}–{end}</strong><span>{Object.entries(questStateRanges).filter(([,range])=>range[0]===start).map(([name])=>tr(name)).join('、') || '未分配'}</span></summary>{Array.from({length:end-start+1},(_,i)=>control({id:start+i,note:'原始状态位；含义可能未知'}))}</details>)}
    </details>
    <details className="quest-entry"><summary><strong>标记组校准与自定义标记</strong></summary>
      <p>组地址由标记池布局推断，仍可能有误。不受支持或相互冲突的组没有地址。请输入该 1000 标记组起始位置相对于编辑器标记基址（用户名偏移 + 68545）的字节偏移。留空可禁用该组。请勿输入绝对文件偏移。</p>
      {calibrationGroups.map(group=><label className="field quest-calibration" key={group}><span className="field-label">组 {group}（{group*1000}–{group*1000+999}） {inferred[group] != null ? `· 推断 +${inferred[group]}` : '· 未知'}</span><input type="number" min="0" step="1" placeholder={inferred[group] != null ? `推断：${inferred[group]}` : '相对组偏移'} value={offsets[group] ?? ''} onChange={event=>{const value=event.target.value;setOffsets(previous=>({...previous,[group]:value}));}}/><button type="button" className="text-button" onClick={()=>setOffsets(previous=>{const next={...previous};delete next[group];return next;})}>使用默认值</button></label>)}
      <label className="field"><span className="field-label">自定义事件标记 ID</span><input type="number" min="0" step="1" value={customFlag} onChange={event=>setCustomFlag(event.target.value)} placeholder="事件标记 ID"/></label>
      {Number.isSafeInteger(numericFlag) && numericFlag >= 0 && control({id:numericFlag,note:'自定义标记'})}
    </details>
    <p className="panel-note">资料来源：<a href="https://www.bloodborne-wiki.com/p/npcs.html" target="_blank" rel="noopener noreferrer">NPC 索引</a>, <a href="https://game-checklists.com/bloodborne/all-questlines/" target="_blank" rel="noopener noreferrer">任务清单</a>, <a href="https://github.com/Grimrukh/soulstruct-vanilla/blob/main/bloodborne/events/m24_01_00_00.evs.py" target="_blank" rel="noopener noreferrer">原版事件</a>, and <a href="https://github.com/Amanises-Yharnam-Together/BBSC-Yharnam-Together/blob/main/docs/HANDOFF.md" target="_blank" rel="noopener noreferrer">Yharnam Together 研究</a>。内容可能包含剧透。</p>
  </section>;
}
