import React from 'react';
import { tr } from './zh-dict.js';
import {LEAGUE_FLAGS,leagueFlag,setLeagueFlag,leagueCountCandidates,leagueHeld,setLeagueCount} from './league-research.js';
import {HeldItemEditor} from './CovenantItems.jsx';

export default function LeagueResearch({editor,act,revision}) {
  let count,error='';try{count=leagueCountCandidates(editor);}catch(e){error=e.message;}
  const groups=[...new Set(LEAGUE_FLAGS.map(x=>x.group))];
  const impurity=editor.upgrades.filter(u=>u.kind===2&&u.effects.some(id=>editor.effectInfo(id).name==='Impurity'));
  return <section className="panel quest-research">
    <div className="panel-heading"><div><span className="eyebrow">实验功能</span><h3>联盟</h3></div></div>
    <p>追踪联盟的污秽进度、瓦尔特及相关奖励标记。存档标记位置为推断结果；游戏可能重新计算部分标记。</p>
    <p>誓约符文 <strong>不洁</strong>：{impurity.length?impurity.map(u=>tr(u.location)||'未知位置').join('、'):'在已解析强化中未找到'}。</p>
    <h4>污秽</h4>
    <HeldItemEditor editor={editor} act={act} revision={revision} id={1700} name="未碾碎的污秽"/>
    {count?<><p>游戏使用标记 6800–6808 记录已碾碎的污秽数量。游戏事件数值读取器将最后一个标记视作低位；存档偏移仍为推断。</p><form key={`${revision}-count`} onSubmit={e=>{e.preventDefault();const value=new FormData(e.currentTarget).get('count');act('设置已碾碎污秽数量',()=>setLeagueCount(editor,value));}}><label className="field"><span className="field-label">已碾碎污秽（0–255）</span><input type="number" name="count" min="0" max="255" defaultValue={count.highFirst} required/></label><button className="button secondary" type="submit">设置碾碎数量</button></form><p className="panel-note">里程碑标记与两个中间值相互独立，不会由此控件修改；游戏可重新计算它们。请在副本上测试。原始位：<code>{count.bits}</code>。</p></>:<p>数量不可用：{error}</p>}
    <h4>奖励与进度</h4>
    <p>加入联盟可获得“不洁”。碾碎一个污秽后与瓦尔特对话可获得联盟手杖与联盟誓约；碾碎五个后穷尽他的对话可触发后续手势与头盔流程。持有物品并不能证明对应奖励事件已完成。</p>
    <p>持有联盟手杖：<strong>{leagueHeld(editor,131)>0?'是':'未找到'}</strong> · 持有联盟铁盔：<strong>{leagueHeld(editor,260000)>0?'是':'未找到'}</strong></p>
    {groups.map(group=><div key={group}><h4>{tr(group)}</h4>{LEAGUE_FLAGS.filter(x=>x.group===group).map(item=>{let checked=false,available=true;try{checked=leagueFlag(editor,item.id);}catch{available=false;}return <label className="quest-flag" key={item.id}><input type="checkbox" disabled={!available} checked={checked} onChange={event=>act(`设置联盟标记 ${item.id}`,()=>setLeagueFlag(editor,item.id,event.target.checked))}/><span><strong>{tr(item.label)}</strong> · 标记 {item.id}<small>{available?'推断存档位置；修改此位可能不会同步相关状态。':'标记位置不可用。'}</small></span></label>;})}</div>)}
    <details className="quest-entry"><summary><strong>污秽计数器原始位</strong></summary><p>两个中间值（6780–6787 与 6790–6797）以及合并值（6800–6808）的各个位。它们与背包变动的相互作用仍需测试。游戏可能覆写这些位。</p>{[...Array.from({length:8},(_,i)=>6780+i),...Array.from({length:8},(_,i)=>6790+i),...Array.from({length:9},(_,i)=>6800+i)].map(id=>{let checked=false,available=true;try{checked=leagueFlag(editor,id);}catch{available=false;}return <label className="quest-flag" key={id}><input type="checkbox" disabled={!available} checked={checked} onChange={event=>act(`设置联盟计数位 ${id}`,()=>setLeagueFlag(editor,id,event.target.checked))}/><span>标记 {id}</span></label>;})}</details>
    <p className="panel-note">资料来源：<a href="https://www.bloodborne-wiki.com/2015/11/the-league.html" target="_blank" rel="noopener noreferrer">联盟</a>、<a href="https://www.bloodborne-wiki.com/2015/11/valtr-master-of-league.html" target="_blank" rel="noopener noreferrer">瓦尔特</a>，以及已安装的游戏事件 6788、6789、6809。</p>
  </section>;
}
