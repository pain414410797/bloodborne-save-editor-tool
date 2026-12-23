import React from 'react';
import { tr } from './zh-dict.js';
import {leagueHeld,setHeldItem} from './league-research.js';

export function HeldItemEditor({editor,act,revision,id,name}) {
 return <div><p>持有 {tr(name)}：<strong>{leagueHeld(editor,id)}</strong>。这是物品数量，并非已奉献或已消耗的数量。</p><div className="form-grid">{['inventory','storage'].map(location=>{const items=editor.articles.filter(x=>x.family==='item'&&x.id===id&&x.location===location);const value=items.reduce((n,x)=>n+x.amount,0);return <form key={`${revision}-${id}-${location}`} onSubmit={event=>{event.preventDefault();const value=new FormData(event.currentTarget).get('quantity');act(`设置${location}中的 ${tr(name)}`,()=>setHeldItem(editor,id,location,value));}}><label className="field"><span className="field-label">{tr(name)} · {location}</span><input type="number" min="0" max="4294967295" name="quantity" defaultValue={value} required/></label><button className="button secondary" type="submit">设置数量</button></form>;})}</div></div>;
}
