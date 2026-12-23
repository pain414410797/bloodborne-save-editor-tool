import React, {useState} from 'react';
import { tr } from './zh-dict.js';
import LeagueResearch from './LeagueResearch.jsx';
import {HeldItemEditor} from './CovenantItems.jsx';
import {leagueFlag,setLeagueFlag} from './league-research.js';
import {questFlags} from './quest-flags.js';

const covenants=[
 {id:'executioners',name:'处刑者',rune:'Radiance',npc:'Alfred',info:'“光辉”与阿尔弗雷德的任务相关。相关任务状态标记描述其分支，但均未确认为加入誓约的开关。',url:'https://bloodborne.wiki.fextralife.com/Executioners'},
 {id:'vilebloods',name:'该隐赫斯特污血族',rune:'Corruption',npc:'Annalise, Queen of the Vilebloods',info:'可将血污奉献给安娜丽丝。污血名册由服务器保存；尚未确定记录奉献次数的可靠存档字段。',url:'https://bloodborne.wiki.fextralife.com/Cainhurst_Vilebloods',item:{id:704,name:'Blood Dregs'}},
 {id:'hunters',name:'猎人中的猎人',rune:'Hunter',npc:'Eileen the Crow',info:'“猎人”与伊琳的任务相关。她的遭遇与死亡标记属于相关任务线索，并非已确认的加入开关。',url:'https://bloodborne.wiki.fextralife.com/Hunter_of_Hunters'},
 {id:'league',name:'联盟',rune:'Impurity',url:'https://bloodborne.wiki.fextralife.com/The_League'},
 {id:'beast',name:'血之野兽',rune:"Beast's Embrace",info:'“兽之拥抱”与劳伦斯相关。尚未确定誓约奉献计数器。',url:'https://bloodborne.wiki.fextralife.com/The_Blood_Beast',flags:[{id:13401850,note:'劳伦斯相关首领事件；请通过“首领”页面安全修改首领状态。'}]},
 {id:'lumenwood',name:'路明伍德之裔',rune:'Milkweed',npc:'Adeline',info:'阿黛拉的脑脊液请求可获得“乳草”。三件脑脊液关键道具由游戏单独追踪；尚未确定可重复的誓约奉献计数器。',url:'https://bloodborne.wiki.fextralife.com/Lumenwood_Kin',keys:[4340,4341,4342]},
];
export default function CovenantResearch({editor,act,revision}) {
 const [selected,setSelected]=useState('league');const c=covenants.find(x=>x.id===selected);
 const runes=editor.upgrades.filter(u=>u.kind===2 && u.effects.some(id=>editor.effectInfo(id).name===c.rune));
 const flags=c.npc?(questFlags[c.npc]||[]):(c.flags||[]);
 return <div><div className="segmented" aria-label="誓约">{covenants.map(x=><button key={x.id} className={x.id===selected?'selected':''} aria-pressed={x.id===selected} onClick={()=>setSelected(x.id)}>{tr(x.name)}</button>)}</div>
 {c.id==='league'?<LeagueResearch editor={editor} act={act} revision={revision}/>:<section className="panel quest-research"><div className="panel-heading"><div><span className="eyebrow">实验功能</span><h3>{tr(c.name)}</h3></div></div><p>{c.info}</p><p>誓约符文 <strong>{tr(c.rune)}</strong>：{runes.length?runes.map(u=>tr(u.location)||'未知位置').join('、'):'在已解析强化中未找到'}。持有符文不代表任务状态。</p>
 {c.item&&<HeldItemEditor editor={editor} act={act} revision={revision} id={c.item.id} name={tr(c.item.name)}/>}
 {c.keys&&<p>已持有脑脊液关键道具：{c.keys.map((id,i)=>`#${i+1}：${editor.articles.some(a=>a.id===id)?'是':'未找到'}`).join(' · ')}。这些是各自独立的关键道具，并非奉献计数。</p>}
 <h4>相关标记</h4><p>这些是推断的任务、拾取或请求位。游戏可能重新计算它们；请在副本上测试。</p>{flags.map(item=>{let on=false,available=true;try{on=leagueFlag(editor,item.id);}catch{available=false;}return <label key={`${item.id}-${item.note}`} className="quest-flag"><input type="checkbox" checked={on} disabled={!available||c.id==='beast'} onChange={event=>act(`设置誓约标记 ${item.id}`,()=>setLeagueFlag(editor,item.id,event.target.checked))}/><span><strong>{item.id}</strong> · {tr(item.note)}<small>{available?'推断位置。':'位置不可用。'}</small></span></label>;})}
 <p className="panel-note"><a href={c.url} target="_blank" rel="noopener noreferrer">誓约参考资料</a> · 相关 NPC 标记也可在“NPC 任务”中查看。</p></section>}</div>;
}
