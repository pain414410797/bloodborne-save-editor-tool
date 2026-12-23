import React, { useEffect, useRef, useState } from 'react';
import { tr } from './zh-dict.js';
import { mapPoint } from './bbmap.js';

export default function ShortcutMap({mapId, mapName, maps, shortcuts, editor, selected, onSelect}) {
  const [zoom,setZoom]=useState(1), viewport=useRef(null);
  const chart=maps[mapId];
  useEffect(()=>{setZoom(1);if(viewport.current)viewport.current.scrollTo({left:0,top:0});},[mapId]);
  useEffect(()=>{
    if(!chart||!viewport.current||!selected)return;
    const shortcut=shortcuts.find(item=>item.eventFlag===selected),position=shortcut?.positions?.[0];if(!position)return;
    const point=mapPoint(chart,position),el=viewport.current,scale=el.clientWidth*zoom/chart.width;
    el.scrollTo({left:point.x*scale-el.clientWidth/2,top:point.y*scale-el.clientHeight/2,behavior:'smooth'});
  },[chart,selected,zoom,shortcuts]);
  const markers=chart?shortcuts.flatMap((shortcut,i)=>(shortcut.positions||[]).map((position,n)=>({...shortcut,...mapPoint(chart,position),index:i+1,point:n}))):[];
  const current=shortcuts.find(s=>s.eventFlag===selected);
  return <section className="shortcut-map" aria-label="捷径地图">
    <div className="shortcut-map-header"><div><h3>{tr(mapName)} 地图</h3><p>由游戏区域文件生成的地图。</p></div></div>
    {!chart&&<p className="shortcut-map-hint">此区域没有可用的内置地图。</p>}
    {chart&&<><div className="shortcut-map-tools"><span>{current ? `${tr(current.name)} · ${editor.shortcutEnabled(current.eventFlag)?'已开启':'未开启'}` : '请选择条目或地图标记'}</span><button type="button" className="button secondary" onClick={()=>setZoom(z=>Math.max(1,z/1.4))} disabled={zoom<=1} aria-label="缩小">−</button><span>{Math.round(zoom*100)}%</span><button type="button" className="button secondary" onClick={()=>setZoom(z=>Math.min(4,z*1.4))} disabled={zoom>=4} aria-label="放大">+</button></div><div className="shortcut-map-viewport" ref={viewport}>
      <svg key={mapId} className="shortcut-map-svg" viewBox={`0 0 ${chart.width} ${chart.height}`} style={{width:`${zoom*100}%`}} role="group" aria-label={`${tr(mapName)} 捷径位置`}>
        <image key={chart.image} href={`${import.meta.env.BASE_URL}${chart.image}`} x="0" y="0" width={chart.width} height={chart.height}/>
        {markers.map(shortcut=><g key={`${shortcut.eventFlag}-${shortcut.point}`} className={`shortcut-map-marker ${selected===shortcut.eventFlag?'selected':''} ${(shortcut.positions?.length||0)>1?'linked':''} ${editor.shortcutEnabled(shortcut.eventFlag)?'open':'locked'}`} role="button" tabIndex="0" aria-label={`${tr(shortcut.name)}：${editor.shortcutEnabled(shortcut.eventFlag)?'已开启':'未开启'}`} onClick={()=>onSelect(shortcut.eventFlag)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(shortcut.eventFlag);}}}><title>{tr(shortcut.name)}{shortcut.positions.length>1?'（可能关联多个点位）':''}</title><circle cx={shortcut.x} cy={shortcut.y} r="29"/><text x={shortcut.x} y={shortcut.y} textAnchor="middle" dominantBaseline="central">{shortcut.index}</text></g>)}
      </svg>
    </div><p className="shortcut-map-hint">紫色边框将同一复选框的可能位置归为一组；选中时会同时高亮。不同楼层的点位可能重叠。填充颜色反映当前编辑存档中的标记状态。</p></>}
    {current?.researchNote&&<p className="shortcut-map-hint">{tr(current.researchNote)}</p>}
    {!!current?.relatedObjects?.length&&<div className="shortcut-map-hint"><strong>相关游戏对象：</strong> {current.relatedObjects.map(o=>`${tr(o.entity)}（${tr(o.role)}，高度 ${o.position[1].toFixed(1)}）`).join('；')}。<span>由游戏事件指令关联；位置与标记行为不一定经过游戏内验证。</span>{!!current.relatedEvents?.length&&<div>相关事件：{current.relatedEvents.join('、')}。</div>}</div>}
  </section>;
}
