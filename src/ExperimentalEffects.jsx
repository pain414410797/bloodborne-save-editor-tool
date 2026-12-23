import React, {useState} from 'react';
import { tr } from './zh-dict.js';
import { SHAPES } from './save-engine.js';

export default function ExperimentalEffects({data, editor, act, notify}) {
  const [kind,setKind]=useState('gem');
  const [researchPage,setResearchPage]=useState('identified');
  const groups=data['experimental-effects'].filter(g=>g.kind===kind && (researchPage==='inferred' ? g.inferred : !g.inferred));
  const hasInferred=data['experimental-effects'].some(g=>g.kind===kind && g.inferred);
  const [groupIndex,setGroupIndex]=useState(0), [choice,setChoice]=useState(''), [shape,setShape]=useState(1);
  const group=groups[groupIndex], selected=group.ids.find(x=>String(x.id)===choice);
  function add() {
    if (!selected) return;
    const reference=data['rune-templates'].find(t=>t.id===group.reference);
    const template=group.kind==='gem'
      ? {kind:1,source:0x80016094,shape:Number(shape),effects:[selected.id,0xffffffff,0xffffffff,0xffffffff,0xffffffff,0xffffffff]}
      : reference && {kind:2,source:reference.source,shape:reference.shape,effects:[selected.id,0xffffffff,0xffffffff,0xffffffff,0xffffffff,0xffffffff]};
    if (!template) {notify('没有可用的基础符文模板。',true);return;}
    if (act(`添加实验性${group.kind==='gem'?'宝石':'符文'}：${selected.id}`,()=>editor.addUpgrade(template,'inventory'))) notify(`已将实验性${group.kind==='gem'?'宝石':'符文'}添加到背包。`);
  }
  return <section className="panel"><div className="panel-heading"><div><span className="eyebrow">实验功能</span><h3>废弃宝石与符文效果</h3></div></div>
    <div className="cut-navigation"><div className="cut-nav-group"><span className="cut-nav-label">强化类型</span><div className="segmented cut-type-tabs" aria-label="强化类型"><button type="button" className={kind==='gem'?'selected':''} aria-pressed={kind==='gem'} onClick={()=>{setKind('gem');setResearchPage('identified');setGroupIndex(0);setChoice('');}}>血宝石</button><button type="button" className={kind==='rune'?'selected':''} aria-pressed={kind==='rune'} onClick={()=>{setKind('rune');setResearchPage('identified');setGroupIndex(0);setChoice('');}}>卡里尔符文</button></div></div>
    <div className="cut-nav-group cut-nav-secondary"><span className="cut-nav-label">研究状态</span><div className="segmented cut-status-tabs" aria-label="废弃效果研究页面"><button type="button" className={researchPage==='identified'?'selected':''} aria-pressed={researchPage==='identified'} onClick={()=>{setResearchPage('identified');setGroupIndex(0);setChoice('');}}>已确认效果</button><button type="button" disabled={!hasInferred} className={researchPage==='inferred'?'selected':''} aria-pressed={researchPage==='inferred'} onClick={()=>{setResearchPage('inferred');setGroupIndex(0);setChoice('');}}>推测候选</button></div></div></div>
    {group.inferred&&<p className="catalog-warning"><strong>推测候选。</strong> {tr(group.evidence)} 这些是研究线索，并非对应效果的确认匹配。</p>}
    <p className="panel-note">这些效果 ID 存在于已安装的 1.09 游戏参数中。其名称与行为可能缺失、未完成或与游戏中不同。记录使用标准宝石或相关符文模板。</p>
    <label className="field"><span className="field-label">效果系列</span><select value={groupIndex} onChange={e=>{setGroupIndex(Number(e.target.value));setChoice('');}}>{groups.map((g,i)=><option key={g.label} value={i}>{tr(g.label)} ({g.kind})</option>)}</select></label>
    <label className="field"><span className="field-label">效果 ID</span><select value={choice} onChange={e=>setChoice(e.target.value)}><option value="">选择效果…</option>{group.ids.map(x=><option key={x.id} value={x.id}>{x.id}{x.rank?` · 等级 ${x.rank} · 消耗档位 ${Math.floor(x.id/100)%10}`:''} · spEffect {x.spEffect}{x.observation?` · parameter ${tr(x.observation)}`:''}</option>)}</select></label>
    {group.kind==='gem'&&<label className="field"><span className="field-label">宝石形状</span><select value={shape} onChange={e=>setShape(e.target.value)}>{Object.entries(SHAPES).filter(([id])=>Number(id)!==0x80000000).map(([id,name])=><option key={id} value={id}>{tr(name)}</option>)}</select></label>}
    {group.label==='Weapon sound silencing'&&<p>社区报告：从敌人背后开火可能不会惊动它们。</p>}
    {group.label==='HP change on attack (unknown behavior)'&&<p>效果 157620 指向 spEffect 57620，后者引用 58620。社区研究将该系列描述为紫色。</p>}
    {group.label.includes('after boss defeat')&&<p>社区研究描述为击败首领后的临时效果。</p>}
    {selected?.id===160620&&<p>游戏数据将最大生命值设为 43.75%（降低 56.25%）。</p>}{selected?.id===161620&&<p>游戏数据将最大耐力设为 62.5%（降低 37.5%）。</p>}<button className="button primary" disabled={!selected} onClick={add}>添加到背包</button>
    <details><summary>仍在研究中的效果</summary><p>其他玩家击败首领时攻击提升、内脏攻击解除异常状态、血瓶效果增强、法力恢复，以及据称消耗耐力时降低耐力的效果，此处尚未对应到已确认的具体效果。仅凭紫色宝石外观无法判断效果。现有的“猎人”誓约符文具备耐力恢复，“光辉”誓约符文增强血瓶回复；它们可在普通符文选择器中找到，但未确认为废弃效果的对应项。推测的耐力恢复候选另行列于“推测候选”。</p></details>
    <p className="panel-note"><a href="https://www.bloodborne-wiki.com/2017/12/data-mining.html" target="_blank" rel="noopener noreferrer">社区宝石研究</a> · <a href="https://www.bloodborne-wiki.com/2018/01/datamined-caryll-rune-effects.html" target="_blank" rel="noopener noreferrer">数据挖掘符文效果</a></p>
  </section>;
}
