import React, { useEffect, useRef, useState } from 'react';
import { tr } from './zh-dict.js';
import { CATEGORY_NAMES, parseCatalog, parseHexRecord } from './chalice-engine.mjs';
import './chalice.css';
import ChaliceBuilder from './ChaliceBuilder.jsx';
import GemPoolCalculator from './GemPoolCalculator.jsx';

const catalogUrl = `${import.meta.env.BASE_URL}data/dungeons.json`;
const categoryName = key => tr(CATEGORY_NAMES[key] || key);
const altarName = altar => altar.empty ? '空' : altar.dungeon?.glyph || '未收录地牢';

export default function Altars({ editor, hidden, act, notify, Icon, Panel }) {
  const [catalog, setCatalog] = useState(null);
  const [catalogError, setCatalogError] = useState('');
  const [slot, setSlot] = useState(1);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [selected, setSelected] = useState(null);
  const [builder, setBuilder] = useState(null);
  const [draftRecord,setDraftRecord] = useState(null);
  const catalogInput = useRef(null);
  const loadRequest = useRef(0);

  async function loadCatalog(read) {
    const request = ++loadRequest.current;
    setCatalogError('');
    try {
      const entries = parseCatalog(await read());
      if (request !== loadRequest.current) return;
      setCatalog(entries);
      setSelected(null);
      setCategory('all');
      setQuery('');
      return entries.length;
    } catch (error) {
      if (request === loadRequest.current) setCatalogError(error.message);
    }
  }

  function loadBundledCatalog() {
    return loadCatalog(async () => {
      const response = await fetch(catalogUrl);
      if (!response.ok) throw Error('无法加载内置地牢目录。');
      return response.json();
    });
  }

  useEffect(() => {
    loadBundledCatalog();
    return () => { loadRequest.current++; };
  }, []);

  useEffect(() => {
    setSlot(1);
    setSelected(null);
    setBuilder(null);
  }, [editor]);

  async function importCatalog(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const count = await loadCatalog(async () => {
      if (file.size > 5 * 1024 * 1024) throw Error('请选择小于 5 MB 的目录文件。');
      return JSON.parse(await file.text());
    });
    if (count) notify(`本次会话已加载 ${count} 条地牢记录。`);
  }

  if (hidden) return null;
  const entries = catalog || [];
  const altars = editor.altars(entries);
  if (!altars.length) {
    return <Panel title="祭坛不可用"><p>此存档不包含受支持的祭坛结构。</p></Panel>;
  }
  const categories = [...new Set(entries.map(dungeon => dungeon.category))];
  const search = query.trim().toLowerCase();
  const filtered = entries.filter(dungeon =>
    ((category === 'all' && dungeon.category !== 'research_crash') || dungeon.category === category)
    && `${dungeon.glyph} ${dungeon.desc} ${tr(dungeon.desc)}`.toLowerCase().includes(search)
  );

  let poolRecord=builder ? (builder.template?.bytes || altars[slot-1].bytes) : selected?.bytes || (altars[slot-1].empty ? null : altars[slot-1].bytes);
  if(builder && draftRecord!==null) { try {poolRecord=parseHexRecord(draftRecord);} catch {poolRecord=null;} }
  const poolPanel = onPoolChange => <section className="builder-gem-pool"><h3>宝石池计算器</h3><p className="panel-note">{builder ? `来源：${builder.template ? `从 ${builder.template.glyph} 开始构建` : `从祭坛 ${slot} 开始构建`}${draftRecord !== null ? ' · 记录已编辑' : ''}。` : selected ? `来源：已选地牢 ${selected.glyph}。` : `来源：祭坛 ${slot} · ${altarName(altars[slot-1])}。`} 类别由效果字节读取，并随记录修改而更新。</p><GemPoolCalculator record={poolRecord} onRecordChange={onPoolChange} key={`${builder?.key || 'view'}-${selected?.id || ''}-${slot}`} /></section>;

  return <>
    <input type="file" className="sr-only" accept=".json,application/json" ref={catalogInput} aria-label="导入地牢目录" onChange={importCatalog} />
    <div className="altar-grid" aria-label="圣杯祭坛">
      {altars.map(altar => <button key={altar.slot} className={`altar-card ${slot === altar.slot ? 'selected' : ''}`} aria-pressed={slot === altar.slot} onClick={() => { setSlot(altar.slot); setBuilder(null); }}>
        <span className="altar-number" aria-hidden="true">{altar.slot}</span>
        <span className="altar-info">
          <span className="eyebrow">祭坛 {altar.slot}</span>
          <strong>{altarName(altar)}</strong>
          <small>{altar.empty ? '未分配地牢' : altar.dungeon ? categoryName(altar.dungeon.category) : '目录中无匹配'}</small>
        </span>
        {slot === altar.slot && <Icon name="check" size={16} />}
      </button>)}
    </div>
    <div className="button-row altar-build-actions"><button type="button" className="button secondary" onClick={() => {setDraftRecord(null);setBuilder({template:null, key:Date.now()});}}>从祭坛 {slot} 构建</button>{selected&&<button type="button" className="button secondary" onClick={() => {setDraftRecord(null);setBuilder({template:selected, key:Date.now()});}}>从 {selected.glyph} 构建</button>}</div>
    {builder&&<ChaliceBuilder key={builder.key} altar={altars[slot-1]} template={builder.template} editor={editor} act={act} notify={notify} onClose={()=>{setBuilder(null);setDraftRecord(null);}} onRecordChange={setDraftRecord} poolPanel={poolPanel}/>}
    <div className="catalog-heading">
      <h2>选择地牢</h2>
      <span className="muted">已选：祭坛 {slot} · {altarName(altars[slot - 1])}</span>
    </div>
    {catalogError && <div className="catalog-error" role="alert">
      <p>{catalogError}</p>
      <button className="button secondary" onClick={loadBundledCatalog}>重新加载内置目录</button>
    </div>}
    <div className="dungeon-layout">
      <section className="panel dungeon-catalog" aria-label="地牢列表">
        <div className="inventory-tools"><label className="search-input">
          <Icon name="search" size={18} />
          <input aria-label="搜索地牢" placeholder="搜索符文或描述" value={query} onChange={event => setQuery(event.target.value)} />
        </label></div>
        <div className="filter-tabs" aria-label="地牢分类">
          {[['all', '全部地牢'], ...categories.map(key => [key, categoryName(key)])].map(([key, name]) =>
            <button key={key} className={category === key ? 'selected' : ''} aria-pressed={category === key} onClick={() => setCategory(key)}>{name}</button>
          )}
        </div>
        <div className="list-summary">
          <span>{filtered.length} 个地牢</span>
          <button className="text-button" onClick={() => catalogInput.current.click()}>导入目录</button>
        </div>
        <div className="dungeon-list">
          {filtered.map(dungeon => <button key={dungeon.id} className={`dungeon-row ${selected?.id === dungeon.id ? 'selected' : ''}`} aria-pressed={selected?.id === dungeon.id} onClick={() => setSelected(dungeon)}>
            <span className="glyph">{dungeon.glyph}</span>
            <span className="dungeon-description">{tr(dungeon.desc)}</span>
            <span className="dungeon-category">{categoryName(dungeon.category)}</span>
          </button>)}
          {!filtered.length && <div className="empty-inline">
            <h3>{catalog ? '无匹配地牢' : catalogError ? '目录不可用' : '正在加载目录…'}</h3>
            {catalog && <button className="text-button" onClick={() => { setQuery(''); setCategory('all'); }}>清除筛选</button>}
          </div>}
        </div>
      </section>
      <div className="detail-column">
        {selected ? <Panel title="已选地牢">
          <div className="selected-glyph">{selected.glyph}</div>
          <span className="eyebrow">{categoryName(selected.category)}</span>
          <p className="selected-description">{tr(selected.desc)}</p>
          {['research','research_crash'].includes(selected.category) && <p className="catalog-warning">研究用地图 ID，并非符文。此记录由现有测试地牢模板构建，仅修改了地图标识符。说明针对特定游戏版本，在 shadPS4 上可能不同。请务必备份。<a href="https://docs.google.com/spreadsheets/d/1nrXYpOyUj7k9ff0vdtF0F-7xDK5XNF-tD0ivY7gelbs/edit?gid=0#gid=0" target="_blank" rel="noopener noreferrer">来源表格</a></p>}
          {selected.category === 'testing' && <p className="catalog-warning">测试与废弃内容地牢可能包含未完成的区域。请保留原始备份。</p>}
          <label className="field">
            <span className="field-label">目标祭坛</span>
            <select value={slot} onChange={event => setSlot(Number(event.target.value))}>
              {altars.map(altar => <option key={altar.slot} value={altar.slot}>祭坛 {altar.slot} · {altarName(altar)}</option>)}
            </select>
          </label>
          <p className="replace-note">替换地牢可能会重置此祭坛的进度。</p>
          <button className="button primary full" onClick={() => {
            if (act(`祭坛 ${slot}：${selected.glyph}`, () => editor.replaceAltar(slot, selected))) {
              notify(`已将 ${selected.glyph} 分配至祭坛 ${slot}。`);
            }
          }}>分配至祭坛 {slot}</button>
        </Panel> : <div className="selection-placeholder">
          <h3>请选择地牢</h3>
          <p>选择符文以查看说明并分配至祭坛。</p>
        </div>}
      </div>
    </div>
  </>;
}
