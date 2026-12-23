import React from 'react';
import { tr } from './zh-dict.js';
import {readGestures,setGesture} from './gestures.js';

export default function GestureResearch({editor,act,revision}) {
  let entries, error;
  try { entries=readGestures(editor); } catch(e) { error=e.message; }
  return <section className="panel quest-research"><div className="panel-heading"><div><h3>手势</h3></div></div>
    <p>选择此角色已学会的手势。对于通过事件教授的手势，对应的教学标记也会一并更新；修改它可能影响该手势能否再次被教授。</p>
    {error?<p role="alert">{error}</p>:<>
      <p>已学会 {entries.filter(g=>g.owned).length} / {entries.length} 个手势。</p>
      {entries.map(g=><label key={g.id} className="quest-flag"><input type="checkbox" checked={g.owned} onChange={event=>act(`设置手势 ${tr(g.name)}`,()=>setGesture(editor,g.id,event.target.checked))}/><span><strong>{tr(g.name)}</strong><small>手势 ID {g.id}{g.teachFlag!==null?` · 教学标记 ${g.teachFlag}`:' · 未识别教学标记'}{g.taught!==null&&g.taught!==g.owned?' · 教学标记与已学状态不一致':''}</small></span></label>)}
    </>}
    <p className="panel-note"><a href="https://www.bloodborne-wiki.com/2015/03/gestures.html" target="_blank" rel="noopener noreferrer">手势参考资料</a></p>
  </section>;
}
