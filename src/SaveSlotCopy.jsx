import React, {useEffect, useRef, useState} from 'react';
import { tr } from './zh-dict.js';
import {copySaveSlot, importSaveSlot, matchingSourceSlot, readSaveSlots} from './save-slots.js';
import {saveDownload} from './save-download.js';

export default function SaveSlotCopy({editor, revision, droppedFile}) {
  const [system,setSystem]=useState(null), [systemName,setSystemName]=useState(''), [target,setTarget]=useState(''), [error,setError]=useState('');
  const systemInput=useRef();
  async function download(bytes,name) { try { setError(''); await saveDownload(bytes,name); } catch(e) { setError(e?.message||String(e)); } }
  let source=null, slots, result, validationError='';
  try {
    if(system) {
      slots=readSaveSlots(system);
      source=matchingSourceSlot(system,editor.name,editor.original);
      if(target!=='') {
        if(source===null) result=importSaveSlot(system,Number(target),editor,{overwrite:true});
        else {
          const originalFace=editor.original.findIndex((_,i,a)=>i>=0xf000&&a[i]===70&&a[i+1]===65&&a[i+2]===67&&a[i+3]===69);
          const nameOffset=originalFace-34497;
          result=copySaveSlot(system,source,Number(target),editor.original.slice(nameOffset+1,nameOffset+33),{overwrite:true});
        }
      }
    }
  } catch(e) { validationError=e.message; }
  useEffect(()=>{ if(droppedFile?.file) openFile(droppedFile.file); },[droppedFile]);
  async function open(event) {
    const file=event.target.files?.[0]; event.target.value='';
    if(file) await openFile(file);
  }
  async function openFile(file) {
    try { const bytes=new Uint8Array(await file.arrayBuffer()); readSaveSlots(bytes); setSystem(bytes); setSystemName(file.name); setTarget(''); setError(''); }
    catch(e) {setSystem(null);setSystemName('');setTarget('');setError(e.message);}
  }
  const filename=target===''?'':`userdata${String(target).padStart(4,'0')}`;
  return <section className="panel"><h3>将角色复制到其他存档槽位</h3>
    <p className="panel-note">请先备份整个存档文件夹并关闭游戏。</p>
    <p>来源：<strong>{editor.name}</strong>{source!==null&&` · 槽位 ${source}`}</p>
    <div className="field"><span className="field-label">从目标存档文件夹选择 userdata0010，或将其拖放到此页面任意位置</span><div className="button-row"><input ref={systemInput} type="file" className="sr-only" aria-label="打开 userdata0010 系统文件" onChange={open}/><button type="button" className="button secondary" onClick={()=>systemInput.current.click()}>选择系统文件</button><span aria-live="polite">{systemName ? `已选择：${systemName}` : '未选择文件'}</span></div></div>
    {slots&&source===null&&<p className="panel-note">目标文件中没有此角色对应的菜单摘要。将依据角色数据与模板生成菜单摘要；在游戏更新前，部分预览信息可能不准确。</p>}
    {slots&&<label className="field"><span className="field-label">目标槽位</span><select value={target} onChange={e=>{setTarget(e.target.value);setError('');}}><option value="">选择目标槽位…</option>{slots.map(s=><option key={s.slot} value={s.slot} disabled={s.slot===source}>槽位 {s.slot} · {s.slot===source?'当前来源':s.occupied?`已占用${s.name?`（${s.name}）`:''}`:'空'}</option>)}</select></label>}
    {target!==''&&slots?.[Number(target)]?.occupied&&<div className="panel-note"><strong>警告：槽位 {target} 包含 {slots[Number(target)].name || '一个角色'}。</strong> 替换目标角色文件将覆盖该角色。请先备份整个存档文件夹。</div>}
    {(error||validationError)&&<p className="error-text" role="alert">{tr(error||validationError)}</p>}
    {result&&<><p className="panel-note">请下载两个文件并一同放入存档文件夹。角色文件包含最新编辑。在游戏更新前，菜单摘要可能仍显示来源角色的旧信息。</p><div className="button-row"><button className="button primary" onClick={()=>download(editor.bytes,filename)}>下载编辑后的角色为 {filename}</button><button className="button primary" onClick={()=>download(result,'userdata0010')}>下载 userdata0010</button></div></>}
  </section>;
}
