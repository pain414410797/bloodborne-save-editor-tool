import React, {useMemo,useRef,useState} from 'react';
import { tr } from './zh-dict.js';
import {hexOffset,parseHexBytes,staticSaveMap,writeHexBytes} from './hex-editor.js';
import './hex-editor.css';
const ROW=16, ROW_HEIGHT=30, VIEW_ROWS=42, MAX_SCROLL_HEIGHT=8000000;
const hex=value=>value.toString(16).toUpperCase().padStart(2,'0');
export default function HexEditor({editor,data,act,revision}) {
  const viewport=useRef(null);
  const [scrollTop,setScrollTop]=useState(0), [selected,setSelected]=useState(0), [fieldId,setFieldId]=useState(''), [jump,setJump]=useState(''), [draft,setDraft]=useState(''), [error,setError]=useState('');
  const map=useMemo(()=>staticSaveMap(editor,data),[editor,data,revision]);
  const field=map.fields.find(f=>`${f.section}:${f.name}`===fieldId);
  const contextRegion=field && map.regions.find(r=>field.start>=r.start && field.start+field.length<=r.start+r.length);
  const rowCount=Math.ceil(editor.bytes.length/ROW);
  const scale=Math.min(1,MAX_SCROLL_HEIGHT/(rowCount*ROW_HEIGHT));
  const firstRow=Math.max(0,Math.min(Math.max(0,rowCount-VIEW_ROWS),Math.floor(scrollTop/(ROW_HEIGHT*scale))-8));
  const lastRow=Math.min(rowCount,firstRow+VIEW_ROWS);
  const topSpace=Math.round(firstRow*ROW_HEIGHT*scale);
  const bottomSpace=Math.max(0,Math.round((rowCount-lastRow)*ROW_HEIGHT*scale));
  const selectedFields=map.fields.filter(f=>selected>=f.start&&selected<f.start+f.length);
  const selectedRegions=map.regions.filter(r=>selected>=r.start&&selected<r.start+r.length);
  function selectByte(offset,scroll=false) {setSelected(offset);setDraft(hex(editor.bytes[offset]));setError('');if(scroll && viewport.current){const top=Math.floor(offset/ROW)*ROW_HEIGHT*scale;viewport.current.scrollTop=top;setScrollTop(viewport.current.scrollTop);}}
  function chooseField(value) {setFieldId(value);const f=map.fields.find(x=>`${x.section}:${x.name}`===value);if(f)selectByte(f.start,true);}
  function jumpTo(e) {e.preventDefault();const text=jump.trim();if(!/^(?:0x[0-9a-f]+|[0-9]+)$/i.test(text)){setError('请输入十进制偏移，或以 0x 开头的十六进制偏移。');return;}const n=Number(text);if(!Number.isSafeInteger(n)||n<0||n>=editor.bytes.length){setError('偏移超出此存档范围。');return;}selectByte(n,true);}
  function apply(e) {e.preventDefault();try {const bytes=parseHexBytes(draft);if(selected+bytes.length>editor.bytes.length)throw Error('字节范围超出存档。');if(act(`修改 ${hexOffset(selected)} 处的 ${bytes.length} 个字节`,()=>writeHexBytes(editor,selected,bytes)))setError('');}catch(err){setError(err.message);}}
  const lines=[];for(let row=firstRow;row<lastRow;row++)lines.push(row*ROW);
  return <section className="panel hex-editor"><div className="panel-heading"><div><span className="eyebrow">实验功能</span><h3>存档字节编辑器</h3></div></div>
    <p className="hex-intro">浏览整个存档并以十六进制编辑字节。地址与标签会根据当前存档重新计算。未知字节也可编辑。直接修改可能损坏存档，请务必备份。若修改导致编辑器无法读取必要结构，将被拒绝。</p>
    <div className="hex-controls"><label className="field"><span className="field-label">查找已知字段</span><select value={fieldId} onChange={e=>chooseField(e.target.value)}><option value="">选择字段…</option>{[...new Set(map.fields.map(f=>f.section))].map(section=><optgroup key={section} label={tr(section)}>{map.fields.filter(f=>f.section===section).map(f=><option key={`${f.section}:${f.name}`} value={`${f.section}:${f.name}`}>{tr(f.name)} · {hexOffset(f.start)}</option>)}</optgroup>)}</select></label>
    <label className="field"><span className="field-label">浏览已知区域</span><select value="" onChange={e=>{const r=map.regions[Number(e.target.value)];if(r){setFieldId('');selectByte(r.start,true);}}}><option value="">选择区域…</option>{map.regions.map((r,i)=><option key={r.name} value={i}>{tr(r.name)} · {hexOffset(r.start)}</option>)}</select></label>
    <form onSubmit={jumpTo} className="hex-jump"><label className="field"><span className="field-label">跳转到偏移</span><input value={jump} onChange={e=>setJump(e.target.value)} placeholder="0x000000 或十进制"/></label></form></div>
    <div className="hex-description">{field?<><strong>高亮字段：{tr(field.name)}</strong> · {hexOffset(field.start)}–{hexOffset(field.start+field.length-1)} · {tr(field.detail)}{contextRegion&&<> · 所在区域：{tr(contextRegion.name)}</>}</>:<span>选择字段可高亮其字节。点击任意字节即可编辑。</span>}</div>
    <p className="hex-scroll-hint">滚动浏览存档 · 共 {editor.bytes.length.toLocaleString()} 字节</p>
    <div className="hex-table-wrap" ref={viewport} onScroll={e=>setScrollTop(e.currentTarget.scrollTop)} tabIndex={0} aria-label="可滚动的存档字节"><table className="hex-table"><thead><tr><th scope="col">偏移</th>{Array.from({length:ROW},(_,i)=><th key={i} scope="col">{hex(i)}</th>)}<th scope="col">ASCII</th></tr></thead><tbody>{topSpace>0&&<tr className="hex-spacer" aria-hidden="true"><td colSpan={18} style={{height:topSpace}}/></tr>}{lines.map(row=><tr className="hex-data-row" key={row}><th scope="row">{hexOffset(row)}</th>{Array.from({length:ROW},(_,i)=>{const offset=row+i;if(offset>=editor.bytes.length)return <td key={i}/>;const highlighted=field&&offset>=field.start&&offset<field.start+field.length;const context=contextRegion&&offset>=contextRegion.start&&offset<contextRegion.start+contextRegion.length;return <td key={i}><button type="button" className={`hex-byte ${context?'in-region':''} ${highlighted?'highlighted':''} ${offset===selected?'selected':''}`} aria-label={`字节 ${hexOffset(offset)}：${hex(editor.bytes[offset])}`} aria-pressed={offset===selected} onClick={()=>selectByte(offset)}>{hex(editor.bytes[offset])}</button></td>;})}<td className="hex-ascii">{Array.from(editor.bytes.slice(row,Math.min(row+ROW,editor.bytes.length)),b=>b>=32&&b<=126?String.fromCharCode(b):'.').join('')}</td></tr>)}{bottomSpace>0&&<tr className="hex-spacer" aria-hidden="true"><td colSpan={18} style={{height:bottomSpace}}/></tr>}</tbody></table></div>
    <div className="hex-detail"><strong>选中字节：{hexOffset(selected)} · {hex(editor.bytes[selected])}</strong>{selectedFields.length>0&&<p>已知字段：{selectedFields.map(f=>`${tr(f.name)}（${tr(f.detail)}）`).join('；')}</p>}{selectedRegions.length>0?<p>区域：{selectedRegions.map(r=>tr(r.name)).join(' / ')}。{selectedRegions.map(r=>tr(r.detail)).join(' ')}</p>:<p>此字节未识别所属区域。</p>}</div>
    <form className="hex-edit" onSubmit={apply}><label className="field"><span className="field-label">从 {hexOffset(selected)} 开始写入字节</span><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="例如 01 FF 00" spellCheck="false"/><small>每字节两位十六进制数；多个字节用空格分隔。此操作会覆写字节，不会改变文件大小。</small></label><button type="submit" className="button primary">应用字节</button></form>{error&&<p role="alert" className="error-text">{error}</p>}
  </section>;
}
