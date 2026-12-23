import React, { useState } from 'react';
import { tr } from './zh-dict.js';
import DungeonEffects from './DungeonEffects.jsx';
import {dungeonSummary, setDungeonMapByte, AREA_NAMES, LAYOUT_NAMES} from './dungeon-record.js';
import { ACTIVE_FLAGS, formatHexRecord, parseHexRecord } from './chalice-engine.mjs';

export default function ChaliceBuilder({altar, template, act, editor, notify, onClose, onRecordChange, poolPanel}) {
  const [record,setRecord]=useState(()=>formatHexRecord(template?.bytes || altar.bytes));
  const [flagsMode,setFlagsMode]=useState('preserve');
  const [flags,setFlags]=useState(()=>formatHexRecord(altar.flags));
  const [error,setError]=useState('');
  const [rawOpen,setRawOpen]=useState(false);
  let bytes=null;try {bytes=parseHexRecord(record);} catch {}
  const summary=dungeonSummary(bytes);
  function updateRecord(next) {const value=formatHexRecord(next);setRecord(value);onRecordChange(value);}
  function apply() {
    try {
      const bytes=parseHexRecord(record);
      const chosenFlags=flagsMode==='preserve'?altar.flags:flagsMode==='active'?ACTIVE_FLAGS:parseHexRecord(flags);
      if(act(`祭坛 ${altar.slot}：自定义地牢`,()=>editor.replaceAltar(altar.slot,{bytes,flags:chosenFlags}))) {
        notify(`已将自定义地牢分配至祭坛 ${altar.slot}。`); onClose();
      }
      setError('');
    } catch(e) { setError(e.message); }
  }
  return <section className="panel chalice-builder" aria-label="自定义圣杯构建器">
    <div className="catalog-heading"><div><h2>自定义圣杯构建器</h2><p className="muted">祭坛 {altar.slot} · {template?`从 ${template.glyph} 开始`:'从当前祭坛开始'}</p></div><button type="button" className="button secondary" onClick={onClose}>关闭构建器</button></div>
    <p>按顺序编辑或粘贴全部 124 个字节，使用两位十六进制值并以空格或换行分隔。字节偏移从 00 开始。数值不会校验是否为可游玩地牢。</p>
    <p className="muted">研究表明字节 00 为地图标记，01 为区域/深度，02–03 为布局种子。后续字节包含服务器标识、特性与仪式数据；除非有意修改，请保留未知字节。</p>
    <section className="builder-section"><h3>地牢概览</h3>{summary?<><p>修改地图字段会同步更新记录中对应的副本，不同的副本会保留以供研究。</p><div className="dungeon-effects-grid"><label className="field"><span className="field-label">区域与深度</span><select value={bytes[1]} onChange={e=>updateRecord(setDungeonMapByte(bytes,1,Number(e.target.value)))}>{!Object.hasOwn(AREA_NAMES,bytes[1])&&<option value={bytes[1]}>{tr(summary.area)}</option>}{Object.entries(AREA_NAMES).map(([id,name])=><option key={id} value={id}>{tr(name)}</option>)}</select></label><label className="field"><span className="field-label">布局变体</span><select value={bytes[2]} onChange={e=>updateRecord(setDungeonMapByte(bytes,2,Number(e.target.value)))}>{!Object.hasOwn(LAYOUT_NAMES,bytes[2])&&<option value={bytes[2]}>{tr(summary.layout)}</option>}{Object.entries(LAYOUT_NAMES).map(([id,name])=><option key={id} value={id}>{tr(name)}</option>)}</select></label><label className="field"><span className="field-label">布局编号（0–99）</span><input type="number" min="0" max="99" step="1" key={bytes[3]} defaultValue={bytes[3]} onBlur={e=>{const n=Number(e.target.value);if(e.target.value.trim()!==''&&Number.isInteger(n)&&n>=0&&n<=99)updateRecord(setDungeonMapByte(bytes,3,n));else e.target.value=String(bytes[3]);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></label><span><strong>地图 ID</strong> · {summary.map}</span></div></>:<p>请输入完整记录以查看详情。</p>}{summary&&!summary.duplicate&&<p className="catalog-warning">重复的地图标识符与第一个不同；修改字段会保留另一份副本。分配前请核对记录。</p>}</section>
    <section className="builder-section"><h3>地牢效果与仪式</h3><DungeonEffects record={bytes} onChange={updateRecord}/></section>
    <section className="builder-section"><button type="button" className="button secondary" aria-expanded={rawOpen} aria-controls="raw-dungeon-record" onClick={()=>setRawOpen(open=>!open)}>编辑原始地牢记录</button>{rawOpen&&<label id="raw-dungeon-record" className="field"><span className="field-label">地牢记录 · 124 字节</span><textarea className="chalice-hex" aria-label="地牢记录十六进制字节" spellCheck="false" value={record} onChange={e=>{setRecord(e.target.value);onRecordChange(e.target.value);}}/></label>}</section>
    <label className="field"><span className="field-label">祭坛激活与进度标记</span><select value={flagsMode} onChange={e=>setFlagsMode(e.target.value)}><option value="preserve">保留当前祭坛标记</option><option value="active">设置标准激活标记（重置进度）</option><option value="custom">编辑全部 124 个标记字节</option></select></label>
    {flagsMode==='custom'&&<label className="field"><span className="field-label">激活与进度标记 · 124 字节</span><textarea className="chalice-hex" aria-label="祭坛标记十六进制字节" spellCheck="false" value={flags} onChange={e=>setFlags(e.target.value)}/></label>}
    <p className="catalog-warning">自定义布局、修改仪式或未知标记可能导致游戏崩溃或祭坛不可用。请保留备份。在空祭坛上保留标记可能使其保持未激活状态。</p>
    <p className="muted"><a href="https://docs.google.com/spreadsheets/d/1zFIzhnXHhYomlR-tFJcyk3cPywf1snqkDH900j6rtAI/edit?gid=935899711#gid=935899711" target="_blank" rel="noopener noreferrer">Tomb Prospectors 十六进制研究</a> · <a href="https://docs.google.com/spreadsheets/d/1nrXYpOyUj7k9ff0vdtF0F-7xDK5XNF-tD0ivY7gelbs/edit?gid=0#gid=0" target="_blank" rel="noopener noreferrer">测试圣杯笔记</a></p>
    {error&&<p className="error-text" role="alert">{error}</p>}<button type="button" className="button primary" onClick={apply}>将自定义地牢分配至祭坛 {altar.slot}</button>
    {poolPanel(updateRecord)}
  </section>;
}
