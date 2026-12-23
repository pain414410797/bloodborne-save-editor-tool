import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';

import { createRoot } from 'react-dom/client';

import { SaveEditor, SHAPES, integer } from './save-engine.js';
import { registerExperimentalEffects } from './experimental-effects.js';
import { registerExperimentalItems } from './experimental-items.js';
import { registerExperimentalEquipment } from './experimental-equipment.js';
import {stumpRequestStates, clearStumpRequests} from './stump-requests.js';
import {saveDownload} from './save-download.js';

import { gemVisual, gemDisplayName } from './gem-icons.js';
import { tr } from './zh-dict.js';
import { isCurseEffect } from './gem-special.js';
import { primaryVariants, closestVariantForLevel } from './gem-edit.js';
import {baseStatValues} from './character-stat-rules.js';
import { matchesGemFilters } from './gem-filters.js';
import { normalizeGemEffectUnits } from './gem-effect-units.js';
import { runeIconFile } from './rune-icons.js';

import './style.css';
import './themes.css';
import Altars from './altars.jsx';
import ShortcutMap from './ShortcutMap.jsx';
import GemBuilder, {EffectField} from './GemBuilder.jsx';
import GemAvailability from './GemAvailability.jsx';
const QuestResearch = React.lazy(() => import('./QuestResearch.jsx'));
const QuestProgress = React.lazy(() => import('./QuestProgress.jsx'));
const CovenantResearch = React.lazy(() => import('./CovenantResearch.jsx'));
const GestureResearch = React.lazy(() => import('./GestureResearch.jsx'));
const SaveComparison = React.lazy(() => import('./SaveComparison.jsx'));
const SaveSlotCopy = React.lazy(() => import('./SaveSlotCopy.jsx'));
const ExperimentalEffects = React.lazy(() => import('./ExperimentalEffects.jsx'));
const HexEditor = React.lazy(() => import('./HexEditor.jsx'));
const ExperimentalItems = React.lazy(() => import('./ExperimentalItems.jsx'));
const ExperimentalEquipment = React.lazy(() => import('./ExperimentalEquipment.jsx'));



const themes = {
  dream: '猎人的梦境',
  blood: '血月',
  cathedral: '大教堂',
  midnight: '午夜',
};
const themeKey = 'bloodborne-editor-theme';

function readTheme() {
  try {
    const stored = localStorage.getItem(themeKey);
    if (Object.hasOwn(themes, stored)) return stored;
  } catch {
    // 浏览器存储不可用时，主题选择器仍可正常工作。
  }
  return 'dream';
}



const base = import.meta.env.BASE_URL;

const asset = path => `${base}assets/${path}`;

const categories = {all:'全部物品',consumable:'消耗品',material:'材料',rightHand:'变形武器',leftHand:'枪械',armor:'防具',key:'关键道具',chalice:'圣杯',research:'研究物品'};

const filterIcons = {consumable:'consumables',material:'materials',rightHand:'right_hand',leftHand:'left_hand',armor:'armor',key:'key',chalice:'chalices'};

const origins = ['温和者','孤身幸存者','坎坷童年','暴力过往','专业人士','退伍军人','贵族后裔','残酷命运','无用之人'];

const voices = {0:'年轻',1:'成熟',2:'苍老',41:'西蒙',40:'瓦尔特',42:'布拉多',17:'安娜丽丝',24:'冒牌医生',25:'偏执老者',26:'孤独老妇',27:'乞丐',28:'阿里安娜',32:'阿黛拉',34:'阿尔弗雷德',35:'伊琳',33:'朱拉',21:'米克拉什'};

const titles = {Overview:'角色',Inventory:'背包',Storage:'仓库',Upgrades:'宝石与符文',Bosses:'首领',Altars:'圣杯祭坛',Lamps:'灯台',Shortcuts:'捷径',WorldFlags:'世界设置',Quests:'NPC 任务',Gestures:'手势',SaveSlots:'复制 / 插入存档',Changes:'修改记录'};

function Icon({name,size=20,...props}) {

  const paths={flag:'M5 21V3 M5 4h13l-3 4 3 4H5',altar:'M4 21h16 M6 17h12v4H6z M8 13h8v4H8z M12 3v10 M9 6h6',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',bag:'M5 7h14l2 14H3L5 7z M8 7V5a4 4 0 0 1 8 0v2',box:'M3 7l9-4 9 4-9 4-9-4z M3 7v10l9 4 9-4V7 M12 11v10',gem:'M3 8l4-5h10l4 5-9 13L3 8z M3 8h18 M7 3l5 18 5-18',boss:'M5 3l14 18 M19 3L5 21 M3 15l6 6 M15 21l6-6 M4 4l4 1-3 3-1-4z M20 4l-4 1 3 3 1-4z',user:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-2a8 8 0 0 1 16 0v2',history:'M3 11a9 9 0 1 1 2 7 M3 4v7h7 M12 7v5l3 2',upload:'M12 16V3 M7 8l5-5 5 5 M4 15v6h16v-6',download:'M12 3v13 M7 11l5 5 5-5 M4 17v4h16v-4',arrow:'M4 12h16 M14 6l6 6-6 6',check:'M5 12l4 4L19 6',shield:'M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3z M8 12l3 3 5-6',search:'M10 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14 M15 15l6 6',plus:'M12 5v14 M5 12h14',close:'M6 6l12 12 M18 6L6 18',undo:'M9 4L3 10l6 6 M3 10h10a7 7 0 0 1 7 7',redo:'M15 4l6 6-6 6 M21 10H11a7 7 0 0 0-7 7',moon:'M20 14A9 9 0 0 1 10 4a9 9 0 1 0 10 10',file:'M6 2h8l5 5v15H5V2z M13 2v6h6 M8 13h8 M8 17h6',info:'M12 11v6 M12 7v1 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0'};

  paths.hand='M8 11V5a1.5 1.5 0 0 1 3 0v5 M11 9V3.5a1.5 1.5 0 0 1 3 0V10 M14 9V5a1.5 1.5 0 0 1 3 0v7 M17 10a1.5 1.5 0 0 1 3 0v5c0 3-2.5 6-5.5 6h-3c-2 0-3.5-1-4.5-2.5l-3.5-5a1.8 1.8 0 0 1 2.8-2.2L8 13';
  paths.flask='M9 3h6 M10 3v6l-5.5 9.5A2.3 2.3 0 0 0 6.5 22h11a2.3 2.3 0 0 0 2-3.5L14 9V3 M7.5 16h9 M10 19h.01 M14 18h.01';
  paths.lamp='M18 22c0-5-1-8-1-12V5c0-2-1.5-3-3.5-3 M11.5 3c-.8 0-1.3.7-1.4 1.5l-.5 1h2.6l-.5-1c-.1-.8-.5-1.5-1.2-1.5 M13 3c.8 0 1.3.7 1.4 1.5l.5 1h-2.6l.5-1c.1-.8.5-1.5 1.2-1.5 M11 5.5 9.5 9 M13.5 5.5 15 9 M10 9h4.5 M10.5 8h3.5 M9.8 10h4.9l-.5 2.3h-3.9l-.5-2.3z M12.2 10v2.3 M10.3 13h3.9 M10.8 13l1.4 1 1.4-1 M12.2 14v.8 M16.5 22h3';
  paths.bag='M4 7h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z M9 7V5h6v2 M7 7v13 M17 7v13';
  paths.box='M3 10V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v2 M3 10h18v10H3z M3 8h18 M7 4v16 M17 4v16 M10 10v3h4v-3';
  paths.altar='M5 21h14 M7 21V8a5 5 0 0 1 10 0v13 M9 20V8a3 3 0 0 1 6 0v12 M12 7v7 M10 10h4';
  paths.gem='M12 2l1.8 6 4.8-3-3 4.8 6 2.2-6 1.8 3 4.8-4.8-3-1.8 6-1.8-6-4.8 3 3-4.8-6-1.8 6-2.2-3-4.8 4.8 3L12 2z M12 8v8 M8 12h8';
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d={paths[name]||paths.grid}/></svg>;

}

function RuneImage({effectId, data, size = 35}) {
  const file = runeIconFile(effectId, data.upgrades);
  if (!file) return null;
  return <img className="upgrade-image" src={asset(`runes/${file}`)} width={size} height={size} alt="" title={tr(data.upgrades.runeEffects[effectId].name)} loading="lazy"/>;
}

function UpgradeImage({upgrade,data,size=35}) {
  if (upgrade?.kind === 2) {
    const effectId = upgrade.effects[0];
    return runeIconFile(effectId, data.upgrades)
      ? <RuneImage effectId={effectId} data={data} size={size}/>
      : <Icon name="moon" size={Math.min(size,40)}/>;
  }

  const visual=gemVisual(upgrade,data.upgrades);

  return visual?<img className="upgrade-image" src={asset(visual.image)} width={size} height={size} alt="" title={`${tr(visual.name)} · ${tr(visual.description)}`} loading="lazy" onError={event=>{const image=event.currentTarget;if(!image.dataset.fallback){image.dataset.fallback='true';image.src=asset(visual.fallback);}}}/>:<Icon name="gem" size={Math.min(size,40)}/>;

}

function upgradeName(upgrade,data) { return tr(gemVisual(upgrade,data.upgrades)?.name || gemDisplayName(data.upgrades.gemEffects[upgrade?.effects[0]]?.name) || data.upgrades.runeEffects[upgrade?.effects[0]]?.name || '未知强化'); }



function Field({label,value,onCommit,max=0xffffffff,icon,help}) {

  const [draft,setDraft]=useState(String(value));const [error,setError]=useState('');

  useEffect(()=>{setDraft(String(value));setError('');},[value]);

  function commit(){try{const n=integer(draft,max);onCommit(n);setError('');}catch(e){setError(e.message);}}

  return <label className={`field ${error?'invalid':''}`}><span className="field-label">{icon&&<img src={asset(`stats/${icon}.png`)} alt=""/>}{label}</span><input aria-label={label} type="number" min="0" max={max} value={draft} style={String(value).length>6?{fontSize:'12px'}:undefined} onChange={e=>setDraft(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter')e.target.blur();}}/>{(error||help)&&<small className={error?'error-text':''}>{error||help}</small>}</label>;

}

function Panel({title,kicker,children,action,className=''}) { return <section className={`panel ${className}`}><div className="panel-heading"><div>{kicker&&<span className="eyebrow">{kicker}</span>}<h3>{title}</h3></div>{action}</div>{children}</section>; }

function SelectField({label,value,options,onChange}) { return <label className="field"><span className="field-label">{label}</span><select aria-label={label} value={value} onChange={e=>onChange(Number(e.target.value))}>{!options.some(([v])=>Number(v)===Number(value))&&<option value={value}>未知 ({value})</option>}{options.map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>; }

function Modal({title,children,onClose,confirmDraft=false}) {

  const ref=useRef(),draftChanged=useRef(false);useEffect(()=>{ref.current.showModal();const close=()=>onClose();ref.current.addEventListener('cancel',close);return()=>ref.current?.removeEventListener('cancel',close);},[]);

  return <dialog ref={ref} onInputCapture={()=>{if(confirmDraft)draftChanged.current=true;}} onClickCapture={e=>{if(confirmDraft&&e.target.closest('.picker-row, .gem-effect-options button, .gem-effect-current button'))draftChanged.current=true;}} onClick={e=>{if(e.target===ref.current&&(!confirmDraft||!draftChanged.current||window.confirm('放弃此宝石草稿？')))onClose();}}><div className="modal-head"><h3>{title}</h3><button className="icon-button" aria-label="关闭对话框" onClick={onClose}><Icon name="close"/></button></div>{children}</dialog>;

}

const lampAreaOrder = ['Central Yharnam','Cathedral Ward','Upper Cathedral Ward','Old Yharnam','Hemwick Charnel Lane','Forbidden Woods','Byrgenwerth','Yahar’gul','Cainhurst','Abandoned Old Workshop','Lecture Building','Nightmare Frontier','Nightmare of Mensis','Hunter’s Nightmare','Research Hall','Fishing Hamlet'];

function LampCheckbox({label, lamps, editor, act, className = ''}) {
  const ref = useRef(null);
  const enabled = lamps.filter(lamp => editor.lampEnabled(lamp.eventFlag)).length;
  const all = enabled === lamps.length;
  useLayoutEffect(() => { if (ref.current) ref.current.indeterminate = enabled > 0 && !all; }, [enabled, all]);
  return <label className={`lamp-checkbox ${className}`}><input ref={ref} type="checkbox" checked={all} onChange={event => { const checked=event.target.checked; act(`${checked ? '解锁' : '锁定'}${tr(label)}`,()=>editor.setLamps(lamps.map(lamp=>lamp.eventFlag),checked)); }}/><span>{tr(label)}</span>{lamps.length>1&&<small>{enabled}/{lamps.length}</small>}</label>;
}

function LampSettings({lamps, editor, act}) {
  return <section className="lamp-settings" aria-label="灯台"><div className="lamp-settings-intro"><p>提前传送到首领灯台可能导致问题。DLC 墓碑可能需要额外激活。</p></div><LampCheckbox label="全部灯台" lamps={lamps} editor={editor} act={act} className="lamp-all"/><div className="lamp-area-grid">{lampAreaOrder.map(area=>{const entries=lamps.filter(lamp=>lamp.area===area);return entries.length?<section className="lamp-area" key={area}><LampCheckbox label={tr(area)} lamps={entries} editor={editor} act={act} className="lamp-area-toggle"/><div className="lamp-area-items">{entries.map(lamp=><LampCheckbox key={lamp.eventFlag} label={tr(lamp.name)} lamps={[lamp]} editor={editor} act={act}/>)}</div></section>:null;})}</div></section>;
}

function ShortcutCheckbox({label, shortcuts, editor, act, className = '', onSelect, global = false}) {
  const ref = useRef(null);
  const enabled = shortcuts.filter(shortcut => editor.shortcutEnabled(shortcut.eventFlag)).length;
  const all = global ? editor.allShortcutsEnabled() : enabled === shortcuts.length;
  useLayoutEffect(() => { if (ref.current) ref.current.indeterminate = enabled > 0 && !all; }, [enabled, all]);
  return <label className={`lamp-checkbox ${className}`}><input ref={ref} type="checkbox" checked={all} onFocus={onSelect} onChange={event => { const checked=event.target.checked; onSelect?.();act(`${checked ? '开启' : '封锁'} ${tr(label)}`,()=>global?editor.setAllShortcuts(checked):editor.setShortcuts(shortcuts.map(shortcut=>shortcut.eventFlag),checked)); }}/><span>{tr(label)}</span>{shortcuts.length>1&&<small>{enabled}/{shortcuts.length}</small>}</label>;
}

function ShortcutSettings({shortcuts, charts, editor, act}) {
  const [selected,setSelected]=useState(null);
  const maps=[...new Set(shortcuts.map(shortcut=>shortcut.map))];
  const [mapIndex,setMapIndex]=useState(()=>Math.max(0,maps.indexOf('m24_01_00_00')));
  const mapId=maps[mapIndex], entries=shortcuts.filter(shortcut=>shortcut.map===mapId), mapName=tr(entries[0]?.area || mapId);
  function moveMap(delta){setSelected(null);setMapIndex(i=>(i+delta+maps.length)%maps.length);}
  return <section className="lamp-settings" aria-label="捷径">
    <p className="panel-note">标记与物件关联为推断结果；部分可能同时影响多个物件或流程进度。</p>
    <ShortcutCheckbox label="全部列出的捷径标记" shortcuts={shortcuts} editor={editor} act={act} className="lamp-all" global/>
    <div className="shortcut-map-nav"><button type="button" className="button secondary" onClick={()=>moveMap(-1)}>上一张地图</button><div><strong>{mapName}</strong><small>{mapId} · {mapIndex+1} / {maps.length}</small></div><button type="button" className="button secondary" onClick={()=>moveMap(1)}>下一张地图</button></div>
    <div className="shortcut-layout"><section className="lamp-area"><div className="lamp-area-toggle">{mapName} · {entries.length} 项</div><div className="lamp-area-items">{entries.map((shortcut,i)=><div key={shortcut.eventFlag} className={selected===shortcut.eventFlag?'shortcut-entry selected':'shortcut-entry'}><ShortcutCheckbox label={`${i+1}. ${tr(shortcut.name)}${shortcut.positions?.length ? '' : '（无坐标）'}`} shortcuts={[shortcut]} editor={editor} act={act} onSelect={()=>setSelected(shortcut.eventFlag)}/><small>标记 {shortcut.eventFlag}{shortcut.positions?.length>1?' · 可能关联多个点位':''}</small></div>)}</div></section><ShortcutMap mapId={mapId} mapName={mapName} maps={charts} shortcuts={entries} editor={editor} selected={selected} onSelect={setSelected}/></div>
  </section>;
}

function GemProperties({upgrade,data,editor,act}) {
  const effects=data.upgrades.gemEffects, primary=upgrade.effects[0], info=effects[primary];
  const variants=primaryVariants(primary,effects), levels=[...new Set(variants.map(v=>v.level).filter(n=>n>0))].sort((a,b)=>a-b);
  const curses=upgrade.effects.map(id=>isCurseEffect(effects[id]));
  const cursed=curses.some(Boolean), primaryCursed=curses[0];
  return <div className="gem-properties"><p className="panel-note">等级与阶数由主效果决定。修改其中任一项会在同一效果系列中切换并可能改变数值。部分特殊或未知效果没有对应变体。</p>
    <label className="field"><span className="field-label">品质</span><select aria-label="宝石品质" value={primary} disabled={!variants.length} onChange={e=>act('修改宝石品质',()=>editor.setEffect(upgrade,0,Number(e.target.value)))}>{!variants.length&&<option value={primary}>{info?.rating||'不可用'}</option>}{variants.map(v=><option key={v.id} value={v.id}>{v.rating} · {tr(effects[v.id].effect)}</option>)}</select></label>
    <label className="field"><span className="field-label">阶数</span><select aria-label="宝石阶数" value={info?.level||0} disabled={!levels.length} onChange={e=>{const target=closestVariantForLevel(variants,e.target.value,Number(info?.rating)||1);if(target)act('修改宝石阶数',()=>editor.setEffect(upgrade,0,target.id));}}>{!levels.length&&<option value={info?.level||0}>{info?.level||'不可用'}</option>}{levels.map(level=><option key={level} value={level}>{level===7?'7 · 深渊':level}</option>)}</select></label>
    <label className="lamp-checkbox"><input type="checkbox" checked={cursed} disabled={primaryCursed} onChange={e=>act(e.target.checked?'添加宝石诅咒':'移除宝石诅咒',()=>editor.setGemCursed(upgrade,e.target.checked))}/>已诅咒</label><p className="panel-note">启用时会向空效果槽添加增加耐力消耗的诅咒；关闭时会清除已识别的负面效果。未知效果也可能是诅咒。{primaryCursed?' 需更换负面的主效果才能解除其诅咒。':''}</p>
  </div>;
}

export default function App(){
  const [theme, setTheme] = useState(readTheme);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(themeKey, theme);
    } catch {
      // 本次会话内保留所选主题。
    }
  }, [theme]);
  const [informationOpen, setInformationOpen] = useState(false);
  const [experimentalTab, setExperimentalTab] = useState('league');
  const [questView,setQuestView]=useState('flags');
  const [questFlagSearch,setQuestFlagSearch]=useState('');
  const [saveError, setSaveError] = useState('');
  const [statWarning, setStatWarning] = useState([]);

  const [gemFilters,setGemFilters]=useState({shape:'all',effect:'',curse:'all',rating:'all'});
  const [droppedSystemFile,setDroppedSystemFile]=useState(null);
  const [data,setData]=useState(null),[loadError,setLoadError]=useState(''),[editor,setEditor]=useState(null),[page,setPage]=useState('Overview'),[revision,render]=useState(0),[busy,setBusy]=useState(false),[notice,setNotice]=useState(null),[demo,setDemo]=useState(false),[modal,setModal]=useState(null),[search,setSearch]=useState(''),[category,setCategory]=useState('all'),[selected,setSelected]=useState(null),[upgradeKind,setUpgradeKind]=useState(1),[upgradeLocation,setUpgradeLocation]=useState('all');

  useEffect(()=>{window.scrollTo(0,0);},[page,editor,informationOpen]);

  const fileInput=useRef(),appearanceInput=useRef(),noticeTimer=useRef();

  useEffect(()=>{Promise.all(['items','weapons','armors','bosses','upgrades','gem-sources','rune-templates','experimental-effects','experimental-items','experimental-equipment','offsets','locations','lamps','shortcuts','shortcut-auxiliary','maps/manifest'].map(async n=>{const r=await fetch(`${base}data/${n}.json`);if(!r.ok)throw Error(`无法加载 ${n}，请刷新页面重试。`);const value=await r.json();return [n,n==='upgrades'?normalizeGemEffectUnits(value):value];})).then(x=>setData(registerExperimentalEquipment(registerExperimentalItems(registerExperimentalEffects(Object.fromEntries(x)))))).catch(e=>setLoadError(e.message));return()=>clearTimeout(noticeTimer.current);},[]);

  const notify=(text,error=false)=>{setNotice({text,error});clearTimeout(noticeTimer.current);noticeTimer.current=setTimeout(()=>setNotice(null),5500);};

  const update=()=>render(n=>n+1);

  function act(label,fn){try{if(editor.transaction(label,fn))update();return true;}catch(e){notify(e.message,true);return false;}}

  function navigate(p){setInformationOpen(false);setDroppedSystemFile(null);setPage(p);setSearch('');setCategory('all');setSelected(null);}

  async function openFile(file,isDemo=false){if(!file)return;if(!data){setSaveError(loadError || '编辑器数据仍在加载，请稍后重试。');return;}setBusy(true);setSaveError('');try{const bytes=new Uint8Array(await file.arrayBuffer());const next=new SaveEditor(bytes,data,file.name);setEditor(next);setStatWarning([]);setDemo(isDemo);navigate('Overview');setModal(null);}catch(e){setSaveError(`无法打开 ${file.name}：${e?.message || '文件无法读取，或不是受支持的存档。'}`);}finally{setBusy(false);if(fileInput.current)fileInput.current.value='';}}

  async function example(){try{setBusy(true);const name='userdata0000';const r=await fetch(`${base}${name}`);if(!r.ok)throw Error('示例存档不可用。');await openFile(new File([await r.arrayBuffer()],name),true);}catch(e){notify(e.message,true);}finally{setBusy(false);}}

  async function download(bytes,name){try{return await saveDownload(bytes,name);}catch(error){notify(error?.message||String(error),true);return false;}}
  async function exportSave(){if(await download(editor.bytes,editor.name))notify(demo?'示例存档已保存。':'编辑后的存档已保存。');}

  const changed=editor?.changedBytes||0;

  useEffect(()=>{const warn=e=>{if(changed){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[changed]);

  useEffect(()=>{const key=e=>{if(!editor||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?editor.redo():editor.undo();update();}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[editor]);

  const pickFile=()=>{if(changed)setModal({type:'replace'});else fileInput.current.click();};

  const inventory=editor?.articles.filter(a=>a.location===(page==='Storage'?'storage':'inventory')||(page==='Inventory'&&a.location==='key'))||[];

  const q=search.toLowerCase();const filtered=inventory.filter(a=>(category==='all'||category===a.category)&&`${a.info.item_name} ${tr(a.info.item_name)} ${a.id}`.toLowerCase().includes(q));

  const current=selected===null?null:editor?.articles.find(a=>a.offset===selected);

  const upgrade=selected===null?null:editor?.upgrades.find(u=>u.offset===selected);

  const visibleUpgrades=editor?.upgrades.filter(u=>u.kind===upgradeKind&&u.location!=='unreferenced'&&(upgradeLocation==='all'||u.location===upgradeLocation)&&(u.kind!==1||matchesGemFilters(u,gemFilters,data.upgrades,id=>editor.effectInfo(id)))&&(`${u.effects.map(id=>JSON.stringify(editor.effectInfo(id))).join(' ')} ${gemVisual(u,data.upgrades)?.name||''} ${gemVisual(u,data.upgrades)?.description||''}`.toLowerCase().includes(search.toLowerCase()) || `${u.effects.map(id=>tr(editor.effectInfo(id).effect)).join(' ')} ${tr(gemVisual(u,data.upgrades)?.name||'')} ${tr(gemVisual(u,data.upgrades)?.description||'')}`.toLowerCase().includes(search.toLowerCase())))||[];

  function statsPanel(){return <Panel title="属性"><div className="attributes">{['Vitality','Endurance','Strength','Skill','Bloodtinge','Arcane'].map(n=><Field key={n} label={n} icon={n.toLowerCase()} value={editor.stats[n]} onCommit={v=>{let warnings=[];if(act(`设置属性 ${n} 为 ${v}`,()=>{warnings=editor.setCharacterAttribute(n,v);}))setStatWarning(warnings);}}/>)}</div><div className="panel-note">当计算结果可写入存档字段时，等级会由属性自动计算；也可手动修改。基础生命值：{baseStatValues(editor.stats).hp ?? '未知'} · 基础耐力：{baseStatValues(editor.stats).stamina ?? '未知'}。属性变化时，未受加成的完整生命与耐力值会同步更新。耐力还会同步更新对应的中毒、流血与疾病抗性，并计入已识别的装备防具。含不明加成的数值将保留。若资源不同步，请使用“重置基础生命与耐力”。</div>{statWarning.length>0&&<div className="panel-note" role="alert"><strong>抗性警告：</strong> {statWarning.join(' ')}</div>}</Panel>;}

  return <div className="app-shell">

    <input ref={fileInput} type="file" className="sr-only" aria-label="打开已解密的角色存档" onChange={e=>openFile(e.target.files[0])}/>

    <input ref={appearanceInput} type="file" className="sr-only" aria-label="导入外观" onChange={async e=>{const f=e.target.files[0];if(f){const b=new Uint8Array(await f.arrayBuffer());act('导入外观',()=>editor.importAppearance(b));}e.target.value='';}}/>

    <div className="workspace">

    <header className="topbar"><div className="app-title">血源诅咒存档编辑器{editor&&<span className="current-file">{editor.name}</span>}</div><div className="toolbar">
      <label className="theme-picker">
        <Icon name="moon" size={16}/>
        <span className="sr-only">主题</span>
        <select value={theme} onChange={event => setTheme(event.target.value)}>
          {Object.entries(themes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      {editor&&<><button className="icon-button" aria-label="撤销" title="撤销 (Ctrl+Z)" disabled={!editor.history.length} onClick={()=>{editor.undo();update();}}><Icon name="undo" size={17}/></button><button className="icon-button" aria-label="重做" title="重做 (Ctrl+Shift+Z)" disabled={!editor.redoHistory.length} onClick={()=>{editor.redo();update();}}><Icon name="redo" size={17}/></button><div className="toolbar-divider"/></>}<button className="button secondary" disabled={!data||busy} onClick={pickFile}>打开存档</button>{editor&&<button className="button primary" onClick={exportSave}>下载存档</button>}</div></header>

    {editor && <nav className="section-tabs" aria-label="编辑器分区">
      {Object.entries({...titles, Experimental:'实验功能', HexEditor:'字节编辑器'}).map(([value, label]) => {
        const active = !informationOpen && page === value;
        return <button key={value} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined} onClick={() => navigate(value)}>
          <span className="section-icon"><Icon name={{Overview:'grid',Inventory:'bag',Storage:'box',Upgrades:'gem',Bosses:'boss',Character:'user',Altars:'altar',Lamps:'lamp',Shortcuts:'flag',WorldFlags:'flag',Quests:'user',Gestures:'hand',SaveSlots:'file',Changes:'history',Experimental:'flask',HexEditor:'file'}[value]} size={18}/></span>
          {label}{value === 'Changes' && editor.history.length > 0 && <span className="nav-count">{editor.history.length}</span>}
        </button>;
      })}
      <button className={informationOpen ? 'active' : ''} aria-current={informationOpen ? 'page' : undefined} onClick={() => setInformationOpen(true)}>
        <span className="section-icon"><Icon name="info" size={18}/></span>
        关于
      </button>
    </nav>}

    <main onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f){if(page==='SaveSlots'&&editor)setDroppedSystemFile({file:f});else if(changed)setModal({type:'drop',file:f});else openFile(f);}}}>

    {saveError&&<div className="save-error" role="alert"><span>{tr(saveError)}</span><button className="icon-button" aria-label="关闭存档错误提示" onClick={()=>setSaveError('')}><Icon name="close" size={16}/></button></div>}

    {informationOpen && <section className="information-page" aria-labelledby="information-title">
      <div className="page-heading"><h1 id="information-title">关于</h1></div>
      <div className="panel">
        <p>独立编辑器由 <strong>Argagaes</strong> 制作。中文汉化版仅翻译界面文案，代码逻辑与原版一致。</p>
        <ul>
          <li><a href="https://github.com/Argagaes/bloodborne-save-editor-tool" target="_blank" rel="noopener noreferrer">Bloodborne Save Editor Standalone（GitHub 原项目）</a></li>
          <li><a href="https://github.com/Noxde/Bloodborne-save-editor" target="_blank" rel="noopener noreferrer">Noxde 的血源诅咒存档编辑器（GitHub）</a></li>
          <li><a href="https://gist.github.com/Noxde/a29f699f4175bf315d9bd4baeebefb66" target="_blank" rel="noopener noreferrer">Noxde 的圣杯地牢目录（GitHub Gist）</a></li>
          <li><a href="https://discord.com/invite/Ax6YByr" target="_blank" rel="noopener noreferrer">The Tomb Prospectors Discord</a> —— 圣杯地牢、宝石与数据挖掘研究</li>
          <li><a href="https://github.com/Amanises-Yharnam-Together/BBSC-Yharnam-Together" target="_blank" rel="noopener noreferrer">Yharnam Together</a> —— 地图渲染与地图数据</li>
        </ul>
        <aside className="research-invitation"><strong>协助改进编辑器</strong><span>欢迎提供想法、研究存档、数据挖掘与发现。可在 Discord 联系 <b>@argagaes</b>。</span></aside>
        <p className="panel-note">依据 GPL-3.0 许可发布。版本 {__APP_VERSION__}。</p>
      </div>
    </section>}

    <div hidden={informationOpen}>
    {!editor?<section className="open-screen">

      <h1>打开存档</h1>

      <p>打开已解密的《血源诅咒》角色文件，即可查看并编辑存档。</p>

      <div className="dropzone"><div className="button-row"><button className="button primary" onClick={pickFile} disabled={!data||busy}>{busy?'正在打开…':!data?'正在加载…':'选择文件'}</button><button className="button secondary" disabled={!data||busy} onClick={example}>使用示例存档</button></div><p>也可以将文件拖放到此处。</p><code>userdata0000, userdata0001, …</code></div>

      <div className="format-notes"><p>请使用 shadPS4 的角色文件，或已解密的 PlayStation 存档。不支持加密导出的存档。</p><p>所有编辑均在本机完成。完成后请下载编辑后的文件；原文件不会被覆盖。</p></div>

      <aside className="research-invitation"><strong>协助改进编辑器</strong><span>欢迎提供想法、研究存档、数据挖掘与发现。可在 Discord 联系 <b>@argagaes</b>。</span></aside>

      {loadError&&<p role="alert" className="error-text">{loadError}</p>}

    </section>:<>

      {demo&&<div className="demo-banner"><span>已载入示例存档。</span><button className="text-button" onClick={pickFile}>打开自己的存档</button></div>}

      <div className="page-heading"><h1>{page==='Experimental'?'实验功能':page==='HexEditor'?'字节编辑器':titles[page]}</h1><span className={`save-status ${changed?'pending':''}`}>{changed?`已修改 ${changed.toLocaleString()} 个字节`:'无修改'}</span></div>

      {page==='Overview'&&<>

        <div className="character-summary"><div><strong>{editor.username}</strong><span>{origins[editor.stats.Origin]||'未知出身'} · {editor.stats.Ng?`二周目+${editor.stats.Ng}`:'一周目'}</span></div></div>

        <div className="overview-grid">{statsPanel()}<Panel title="通用"><div className="attributes general-fields">{[['Level','等级'],['Echoes','血之回响'],['Insight','灵视'],['Health','当前生命（全部数值）'],['Stamina','当前耐力（全部数值）']].map(([key,label])=><Field key={key} label={label} icon={key.toLowerCase()} value={editor.stats[key]} onCommit={v=>{let warnings=[];if(act(`Set ${label} to ${v}`,()=>{if(key==='Insight')warnings=editor.setCharacterInsight(v);else editor.setStat(key,v);}) && key==='Insight')setStatWarning(warnings);}}/>)}</div><p className="panel-note">灵视还会同步更新对应的狂乱抗性与兽性，并计入已识别的装备防具。重置会将三处保存的生命与耐力值恢复为未受加成的原始基础值并补满两条槽。符文加成与临时效果可能需要由游戏重新施加。</p><button className="button secondary" onClick={()=>{if(act('重置基础生命与耐力',()=>editor.resetBaseResources()))notify('已重置基础生命与耐力。');}}>重置基础生命与耐力</button></Panel></div>

        <div className="character-grid"><Panel title="身份"><form onSubmit={e=>{e.preventDefault();const v=new FormData(e.target).get('hunterName');act('修改猎人名称',()=>editor.setName(v));}}><label className="field"><span className="field-label">猎人名称</span><div className="input-action"><input key={editor.username} name="hunterName" aria-label="猎人名称" defaultValue={editor.username} maxLength={16} required/><button className="button secondary" type="submit">应用</button></div></label></form><div className="form-grid"><SelectField label="性别" value={editor.stats.Gender} options={[[0,'女性'],[1,'男性']]} onChange={v=>act('修改性别',()=>editor.setStat('Gender',v))}/><SelectField label="出身" value={editor.stats.Origin} options={origins.map((o,i)=>[i,o])} onChange={v=>act('修改出身',()=>editor.setCharacterOrigin(v))}/><SelectField label="声音" value={editor.stats.Voice} options={Object.entries(voices)} onChange={v=>act('修改声音',()=>editor.setStat('Voice',v))}/><SelectField label="周目" value={editor.stats.Ng} options={Array.from({length:8},(_,i)=>[i,i?`新游戏 +${i}`:'新游戏'])} onChange={v=>act('修改周目',()=>editor.setStat('Ng',v))}/><Field label="游玩时长（毫秒）" value={editor.u32(8)} onCommit={v=>act('修改游玩时长',()=>editor.put(8,v))}/></div></Panel><div className="character-secondary"><Panel title="外观"><p className="muted">导入或导出 235 字节的外观文件。</p><div className="button-row"><button className="button secondary" onClick={()=>download(editor.appearance(),`${editor.username}.face`)}><Icon name="download" size={16}/>导出脸型</button><button className="button secondary" onClick={()=>appearanceInput.current.click()}><Icon name="upload" size={16}/>导入脸型</button></div></Panel><Panel title="位置"><label className="field"><span className="field-label">传送至灯台</span><select aria-label="传送至灯台" defaultValue="" onChange={e=>{const p=data.locations[Number(e.target.value)];act(`传送至 ${tr(p.name)}`,()=>editor.teleport(p));e.target.value='';}}><option value="" disabled>选择目的地…</option>{data.locations.map((p,i)=><option key={i} value={i}>{tr(p.name)}</option>)}</select></label>{editor.coordinates()?<form key={revision} onSubmit={e=>{e.preventDefault();const f=new FormData(e.target);act('修改猎人坐标',()=>editor.setCoordinates(['x','y','z'].map(n=>f.get(n))));}}><div className="coordinate-grid">{editor.coordinates().map((v,i)=><label className="field" key={i}><span className="field-label">{'XYZ'[i]}</span><input name={'xyz'[i]} aria-label={`坐标 ${'XYZ'[i]}`} type="number" step="any" defaultValue={v.toFixed(3)} required/></label>)}</div><button className="button secondary" type="submit">应用坐标</button></form>:<p>此存档不支持坐标编辑。</p>}</Panel></div></div>

        <div className="file-bar"><Icon name="file"/><div><strong>{editor.name}</strong><span>{(editor.bytes.length/1024).toFixed(1)} KB · 已解密的角色存档</span></div><button className="text-button" onClick={()=>download(editor.original,`${editor.name}.bak`)}><Icon name="download" size={15}/>下载原始备份</button></div>

      </>}

      {(page==='Inventory'||page==='Storage')&&<div className="inventory-layout"><section className="panel inventory-panel"><div className="inventory-tools"><div className="search-input"><Icon name="search" size={18}/><input aria-label="搜索背包" placeholder="按物品名称或 ID 搜索…" value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="button-row"><button className="button secondary" onClick={()=>setModal({type:'add',filter:'rightHand'})}><Icon name="plus" size={16}/>添加武器</button><button className="button primary" onClick={()=>setModal({type:'add'})}><Icon name="plus" size={16}/>添加物品</button></div></div><div className="filter-tabs">{Object.entries(categories).map(([key,label])=><button className={category===key?'selected':''} key={key} onClick={()=>setCategory(key)}>{filterIcons[key]&&<img src={asset(`filters/${filterIcons[key]}.png`)} alt=""/>}{label}</button>)}</div><div className="list-summary">{filtered.length} 项<span>数量</span></div><div className="item-list">{filtered.slice(0,250).map(a=><button key={a.offset} className={`item-row ${selected===a.offset?'selected':''}`} onClick={()=>setSelected(a.offset)}><div className="item-image">{a.info.item_img?<img src={asset(`itemImages/${a.info.item_img}`)} alt="" loading="lazy"/>:<Icon name="bag"/>}</div><div><strong>{tr(a.info.item_name)}{a.family==='weapon'&&a.level>0?` +${a.level}`:''}</strong><small>{categories[a.category]} · #{a.id}</small></div><span className="item-amount">{a.amount}</span></button>)}{!filtered.length&&<div className="empty-inline"><h3>未找到物品</h3><p>请更换搜索词，或向此容器添加物品。</p></div>}{filtered.length>250&&<p className="panel-note">仅显示前 250 条结果，请缩小搜索范围以查看更多。</p>}</div></section><div className="detail-column">{current?<Panel title={tr(current.info.item_name)} key={`${selected}-${revision}`}><div className="detail-art">{current.info.item_img&&<img src={asset(`itemImages/${current.info.item_img}`)} alt={current.info.item_name}/>}</div><p className="item-description">{tr(current.info.item_desc)}</p>{current.family==='item'&&current.category!=='key'&&<Field label="数量" value={current.amount} onCommit={v=>act(`将 ${tr(current.info.item_name)} 数量改为 ${v}`,()=>editor.quantity(current,v))}/>}<button className="button secondary full" onClick={()=>setModal({type:'transform',article:current})}>转换物品 <Icon name="arrow" size={16}/></button>{(current.family==='weapon'||current.family==='armor')&&<p className="panel-note">移除前请先在游戏中卸下此{current.family==='weapon'?'武器':'防具'}。{current.family==='weapon'?' 镶嵌的宝石会退回同一背包或仓库。':''}</p>}<button className="button secondary full" onClick={()=>{if(act(`移除 ${tr(current.info.item_name)}`,()=>editor.removeArticle(current)))setSelected(null);}}>移除{current.family==='weapon'?'武器':'物品'}</button>{current.family==='weapon'&&<Field label="武器强化等级" max={10} value={current.level} onCommit={v=>act(`将 ${tr(current.info.item_name)} 强化至 +${v}`,()=>editor.weaponLevel(current,v))}/ >}{current.family==='weapon'&&current.slots.length>0&&<div className="slot-list"><span className="eyebrow">宝石槽</span>{current.slots.map((slot,i)=><div className="slot" key={slot.offset}><SelectField label={`槽位 ${i+1}`} value={slot.shape} options={Object.entries(SHAPES)} onChange={v=>act(`修改槽位 ${i+1} 形状`,()=>editor.slotShape(slot,v))}/>{slot.gem?<><div className="equipped-gem"><div className="item-image"><UpgradeImage upgrade={editor.upgrades.find(u=>u.id===slot.gem)} data={data}/></div><div><small>{tr(upgradeName(editor.upgrades.find(u=>u.id===slot.gem),data))}</small>{gemVisual(editor.upgrades.find(u=>u.id===slot.gem),data.upgrades)&&<small className="gem-meta">{tr(gemVisual(editor.upgrades.find(u=>u.id===slot.gem),data.upgrades).description)}</small>}</div></div><button className="text-button" onClick={()=>act('卸下血宝石',()=>editor.unequip(slot,current.location==='storage'?'storage':'inventory'))}>卸下宝石</button></>:<button className="text-button" disabled={slot.shape===0x80000000} onClick={()=>setModal({type:'equip',slot,location:current.location})}>装备宝石 <Icon name="plus" size={13}/></button>}</div>)}</div>}</Panel>:<div className="selection-placeholder"><h3>未选择物品</h3><p>请选择一件物品进行编辑。</p></div>}</div></div>}

      {page==='Upgrades'&&<div className="upgrade-full-layout"><section className="panel"><div className="inventory-tools"><div className="segmented"><button className={upgradeKind===1?'selected':''} onClick={()=>{setUpgradeKind(1);setSelected(null);}}>血宝石</button><button className={upgradeKind===2?'selected':''} onClick={()=>{setUpgradeKind(2);setSelected(null);}}>卡里尔符文</button></div><button className="button primary" onClick={()=>setModal({type:'addUpgrade',kind:upgradeKind})}><Icon name="plus" size={16}/>添加{upgradeKind===1?'宝石':'符文'}</button><select aria-label="强化所在位置" value={upgradeLocation} onChange={e=>setUpgradeLocation(e.target.value)}>{['all','inventory','storage','equipped'].map(l=><option key={l} value={l}>{l==='all'?'全部位置':tr(l)}</option>)}</select></div><div className="search-input inset"><Icon name="search" size={18}/><input aria-label="搜索强化" placeholder="搜索强化或效果…" value={search} onChange={e=>setSearch(e.target.value)}/></div>{upgradeKind===1&&<div className="gem-filter-grid"><label><span>形状</span><select value={gemFilters.shape} onChange={e=>setGemFilters({...gemFilters,shape:e.target.value})}><option value="all">全部形状</option>{Object.entries(SHAPES).filter(([v])=>Number(v)!==0x80000000).map(([v,label])=><option key={v} value={v}>{tr(label)}</option>)}</select></label><label><span>效果</span><input value={gemFilters.effect} onChange={e=>setGemFilters({...gemFilters,effect:e.target.value})} placeholder="效果名称或 ID"/></label><label><span>诅咒</span><select value={gemFilters.curse} onChange={e=>setGemFilters({...gemFilters,curse:e.target.value})}><option value="all">全部宝石</option><option value="cursed">已识别诅咒</option><option value="uncursed">无已识别诅咒</option></select></label><label><span>品质</span><select value={gemFilters.rating} onChange={e=>setGemFilters({...gemFilters,rating:e.target.value})}><option value="all">全部品质</option>{Array.from({length:20},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></label><p className="panel-note">诅咒检测基于已知效果；未知效果也可能是诅咒。位置请从上方选择。</p></div>}<div className="item-list">{visibleUpgrades.map(u=><div key={u.id} className="upgrade-card"><button className={`item-row upgrade-row ${selected===u.offset?'selected':''}`} onClick={()=>setModal({type:u.kind===1?'editGem':'editRune',id:u.id})}><div className="item-image gem-icon"><UpgradeImage upgrade={u} data={data}/></div><div className="upgrade-row-content"><strong>{upgradeName(u,data)}</strong><small>{tr(u.location)}{gemVisual(u,data.upgrades)?` · ${tr(gemVisual(u,data.upgrades).description)}`:''}</small>{u.kind===1&&<span className="upgrade-row-effects">{u.effects.map((id,i)=><small key={i}><b>{i+1}.</b> {tr(editor.effectInfo(id).effect)}</small>)}</span>}{u.kind===2&&<small>{tr(editor.effectInfo(u.effects[0]).effect)}</small>}</div><Icon name="arrow" size={16}/></button>{<div className="upgrade-card-actions"><button type="button" className="text-button" onClick={()=>act(u.kind===1?'克隆血宝石':'克隆卡里尔符文',()=>u.kind===1?editor.cloneGem(u):editor.cloneRune(u))}>克隆</button><button type="button" className="text-button" disabled={!['inventory','storage'].includes(u.location)} title={!['inventory','storage'].includes(u.location)?`请先在游戏中卸下此${u.kind===1?'宝石':'符文'}`:undefined} onClick={()=>act(u.kind===1?'移除血宝石':'移除卡里尔符文',()=>editor.removeUpgrade(u))}>移除</button></div>}</div>)}{!visibleUpgrades.length&&<div className="empty-inline"><h3>未找到强化</h3><p>请更换位置、强化类型或搜索词。</p></div>}</div></section></div>}
      {page==='Bosses'&&<><div className="section-toolbar"><div className="search-input"><Icon name="search" size={18}/><input aria-label="搜索首领" placeholder="查找首领…" value={search} onChange={e=>setSearch(e.target.value)}/></div><span className="quiet">已击败 {data.bosses.filter(b=>editor.bossDead(b)).length} / {data.bosses.length}</span></div><div className="boss-grid">{data.bosses.filter(b=>b.name.toLowerCase().includes(search.toLowerCase())||tr(b.name).toLowerCase().includes(search.toLowerCase())).map((b,i)=><div className="boss-card" key={b.name}><span className="boss-number">{String(i+1).padStart(2,'0')}</span><div><h3>{tr(b.name)}</h3><span className={editor.bossDead(b)?'dead-text':'alive-text'}>{editor.bossDead(b)?'已击败':'存活'}</span></div><select aria-label={`${tr(b.name)} 状态`} value={editor.bossDead(b)?'dead':'alive'} onChange={e=>act(`${e.target.value==='dead'?'击败':'复活'} ${tr(b.name)}`,()=>editor.setBoss(b,e.target.value==='dead'))}><option value="alive">存活</option><option value="dead">已击败</option></select></div>)}</div></>}


      <Altars editor={editor} hidden={page!=='Altars'} act={act} notify={notify} Icon={Icon} Panel={Panel}/>

      {page==='Lamps'&&<Panel title="Lamps">
        <LampSettings lamps={data.lamps} editor={editor} act={act}/>
      </Panel>}

      {page==='Shortcuts'&&<Panel title="Shortcuts">
        <ShortcutSettings shortcuts={data.shortcuts} charts={data['maps/manifest']} editor={editor} act={act}/>
      </Panel>}

      {page==='Quests'&&<><div className="segmented quest-view-tabs" aria-label="NPC 任务视图"><button className={questView==='flags'?'selected':''} aria-pressed={questView==='flags'} onClick={()=>setQuestView('flags')}>全部标记</button><button className={questView==='progress'?'selected':''} aria-pressed={questView==='progress'} onClick={()=>setQuestView('progress')}>任务流程</button></div><React.Suspense fallback={<p>加载中…</p>}>{questView==='flags'?<QuestResearch editor={editor} act={act} revision={revision} initialSearch={questFlagSearch}/>:<QuestProgress editor={editor} act={act} revision={revision} onOpenFlags={name=>{setQuestFlagSearch(name);setQuestView('flags');}}/>}</React.Suspense></>}
      {page==='Gestures'&&<React.Suspense fallback={<p>加载中…</p>}><GestureResearch editor={editor} act={act} revision={revision}/></React.Suspense>}
      {page==='SaveSlots'&&<React.Suspense fallback={<p>加载中…</p>}><SaveSlotCopy key={editor.name} editor={editor} revision={revision} droppedFile={droppedSystemFile}/></React.Suspense>}
      {page==='HexEditor'&&<React.Suspense fallback={<p>加载中…</p>}><HexEditor editor={editor} data={data} act={act} revision={revision}/></React.Suspense>}
      {page==='Experimental'&&<><div className="segmented" aria-label="实验功能分类"><button className={experimentalTab==='league'?'selected':''} aria-pressed={experimentalTab==='league'} onClick={()=>setExperimentalTab('league')}>誓约</button><button className={experimentalTab==='effects'?'selected':''} aria-pressed={experimentalTab==='effects'} onClick={()=>setExperimentalTab('effects')}>废弃效果</button><button className={experimentalTab==='items'?'selected':''} aria-pressed={experimentalTab==='items'} onClick={()=>setExperimentalTab('items')}>物品研究</button><button className={experimentalTab==='equipment'?'selected':''} aria-pressed={experimentalTab==='equipment'} onClick={()=>setExperimentalTab('equipment')}>装备研究</button><button className={experimentalTab==='comparison'?'selected':''} aria-pressed={experimentalTab==='comparison'} onClick={()=>setExperimentalTab('comparison')}>存档对比</button></div><div className="experimental-content"><React.Suspense fallback={<p>加载中…</p>}>{experimentalTab==='league'?<CovenantResearch editor={editor} act={act} revision={revision}/>:experimentalTab==='effects'?<ExperimentalEffects data={data} editor={editor} act={act} notify={notify}/>:experimentalTab==='items'?<ExperimentalItems data={data} editor={editor} act={act} notify={notify}/>:experimentalTab==='equipment'?<ExperimentalEquipment data={data} editor={editor} act={act} notify={notify}/>:<SaveComparison key={editor.name} editor={editor} data={data} revision={revision}/>}</React.Suspense></div></>}

      {page==='WorldFlags'&&<Panel title="世界设置">
        <div className="world-action">
          <div><strong>信使树桩动画</strong><p>若赠送动画反复触发，可检查并清除待处理的装饰请求。此操作不会移除信使装饰。</p></div>
          <button className="button secondary" onClick={()=>{try{const count=stumpRequestStates(editor).filter(item=>item.enabled).length;if(!count){notify('未发现待处理的信使树桩请求。');return;}if(act('清除信使树桩请求',()=>clearStumpRequests(editor)))notify(`已清除 ${count} 条待处理的信使请求。`);}catch(e){notify(e.message,true);}}}>检查并清除</button>
        </div>
        <div className="world-action">
          <div><strong>恢复玛利亚的对话</strong><p>启用与玛利亚交战前的对话。</p></div>
          <button className="button secondary" onClick={()=>act("恢复玛利亚的对话",()=>editor.worldFlag('maria'))}>恢复</button>
        </div>
        <div className="world-action">
          <div><strong>人偶摇篮曲</strong><p>恢复 1.0 版本的摇篮曲。</p></div>
          <button className="button secondary" onClick={()=>act("启用人偶摇篮曲",()=>editor.worldFlag('lullaby'))}>启用</button>
        </div>
        <div className="world-action">
          <div><strong>嗜血猎人</strong><p>启用与“猎人”符文协作者的遭遇。</p></div>
          <button className="button secondary" onClick={()=>act('启用嗜血状态',()=>editor.worldFlag('bloodAddled'))}>启用</button>
        </div>
        <div className="world-action">
          <div><strong>击败首领后的联机</strong><p>在首领已被击败的区域重新启用联机。</p></div>
          <button className="button secondary" onClick={()=>act('启用击败首领后的联机',()=>editor.worldFlag('multiplayer'))}>启用</button>
        </div>
        <div className="world-action">
          <div><strong>伊兹圣杯故障修复</strong><p>修复此存档中的伊兹圣杯故障。</p></div>
          <button className="button secondary" onClick={()=>{
            const previousEdit = editor.history.at(-1);
            if (act('修复伊兹圣杯故障', () => editor.fixIsz())) {
              notify(editor.history.at(-1) === previousEdit ? '无需修复伊兹圣杯。' : '已应用伊兹圣杯修复。');
            }
          }}>应用</button>
        </div>
      </Panel>}

      {page==='Changes'&&<Panel title="修改记录" kicker={`与原文件相差 ${changed.toLocaleString()} 个字节`} action={<button className="button secondary" disabled={!changed} onClick={()=>setModal({type:'reset'})}>重置全部修改</button>}><div className="history-list">{[...editor.history].reverse().map((h,i)=><div className="history-row" key={i}><span className="history-dot"/><div><strong>{tr(h.label)}</strong><small>第 {editor.history.length-i} 次修改</small></div><Icon name="check" size={17}/></div>)}{!editor.history.length&&<div className="empty-inline"><h3>无修改</h3></div>}</div><div className="panel-note">内存中最多保留 40 步撤销。请下载编辑后的存档以保存成果。</div></Panel>}

    </>}
    </div>

    {!editor && <footer><button className="text-button" onClick={() => setInformationOpen(open => !open)}>{informationOpen ? '返回编辑器' : '关于'}</button></footer>}

    </main></div>

    {notice&&<div className={`toast ${notice.error?'error':''}`} role={notice.error?'alert':'status'}><Icon name={notice.error?'info':'check'} size={18}/>{tr(notice.text)}<button className="icon-button" aria-label="关闭通知" onClick={()=>setNotice(null)}><Icon name="close" size={16}/></button></div>}

    {modal?.type==='editRune'&&(()=>{const rune=editor.upgrades.find(u=>u.id===modal.id&&u.kind===2);if(!rune)return null;const effects=data.upgrades.runeEffects,entries=Object.entries(effects).filter(([id,e])=>Number(id)!==0xffffffff&&e.name);return <Modal title={`编辑 ${upgradeName(rune,data)}`} onClose={()=>setModal(null)}><div className="gem-editor-dialog"><p className="panel-note">修改立即生效且可撤销。可按名称、效果或 ID 搜索。</p><SelectField label="符文类型" value={rune.shape} options={[[1,'标准'],[2,'誓约']]} onChange={v=>act('修改符文类型',()=>editor.setShape(rune,v))}/><div className="gem-builder-effects">{rune.effects.map((id,i)=><EffectField key={i} index={i} value={id} curseSlot={false} showCategory={false} entries={entries} effects={effects} onChange={value=>act(`修改符文效果 ${i+1}`,()=>editor.setEffect(rune,i,value))}/>)}</div><div className="picker-footer"><button type="button" className="button primary" onClick={()=>setModal(null)}>完成</button></div></div></Modal>;})()}
    {modal?.type==='editGem'&&(()=>{const gem=editor.upgrades.find(u=>u.id===modal.id&&u.kind===1);if(!gem)return null;const effects=data.upgrades.gemEffects,entries=Object.entries(effects).filter(([id,e])=>Number(id)!==0xffffffff&&e.name);return <Modal title={`编辑 ${upgradeName(gem,data)}`} onClose={()=>setModal(null)}><div className="gem-editor-dialog"><p className="panel-note">修改立即生效且可撤销。可按名称、效果或 ID 搜索；使用引号可精确匹配。</p><SelectField label="宝石形状" value={gem.shape} options={Object.entries(SHAPES).filter(([v])=>Number(v)!==0x80000000)} onChange={v=>act('修改宝石形状',()=>editor.setShape(gem,v))}/><GemProperties upgrade={gem} data={data} editor={editor} act={act}/><div className="gem-builder-effects">{gem.effects.map((id,i)=><EffectField key={i} index={i} value={id} entries={entries} effects={effects} onChange={value=>act(`修改宝石效果 ${i+1}`,()=>editor.setEffect(gem,i,value))}/>)}</div><GemAvailability primary={gem.effects[0]} shape={gem.shape} extra={gem.effects.slice(1)} effects={effects}/><div className="picker-footer"><button type="button" className="button primary" onClick={()=>setModal(null)}>完成</button></div></div></Modal>;})()}
    {modal&&!['editGem','editRune'].includes(modal.type)&&<Modal confirmDraft={modal.type==='addUpgrade'&&modal.kind===1} title={{add:'添加物品',transform:'转换物品',effect:'选择效果',addUpgrade:modal.kind===1?'添加血宝石':'添加卡里尔符文',equip:'装备血宝石',replace:'打开另一个存档？',drop:'打开另一个存档？',reset:'重置全部修改？'}[modal.type]} onClose={()=>setModal(null)}>{modal.type==='addUpgrade'&&modal.kind===1?<GemBuilder data={data} onAdd={template=>{if(act('添加血宝石',()=>editor.addUpgrade(template,upgradeLocation==='storage'?'storage':'inventory')))setModal(null);}}/>:['add','transform','effect','equip','addUpgrade'].includes(modal.type)?<Picker modal={modal} data={data} editor={editor} onApply={(value,quantity)=>{const m=modal;let ok;if(m.type==='add')ok=act(`添加 ${tr(value.info.item_name)}`,()=>editor.addItem(value.id,quantity,page==='Storage'?'storage':'inventory',value.family));if(m.type==='transform')ok=act(`转换为 ${tr(value.info.item_name)}`,()=>editor.transform(m.article,value.id));if(m.type==='effect')ok=act(`修改强化效果 ${m.index+1}`,()=>editor.setEffect(m.upgrade,m.index,value.id));if(m.type==='equip')ok=act('装备血宝石',()=>editor.equip(m.slot,value));if(m.type==='addUpgrade')ok=act(`添加 ${tr(value.info.item_name)}`,()=>editor.addUpgrade(value.template,upgradeLocation==='storage'?'storage':'inventory'));if(ok)setModal(null);}}/>:<><p className="muted">{modal.type==='reset'?'此操作会恢复原始文件并清空本次会话的修改记录。':'如需保留当前修改，请先下载再替换存档。'}</p><div className="button-row modal-actions"><button className="button secondary" onClick={()=>setModal(null)}>取消</button>{modal.type!=='reset'&&<button className="button secondary" onClick={exportSave}>下载当前存档</button>}<button className="button primary" onClick={()=>{if(modal.type==='reset'){setEditor(new SaveEditor(editor.original,data,editor.name));setSelected(null);update();}else if(modal.type==='drop')openFile(modal.file);else fileInput.current.click();setModal(null);}}>{modal.type==='reset'?'重置修改':'继续'}</button></div></>}</Modal>}

  </div>;

}

function Picker({modal,data,editor,onApply}){

  const [query,setQuery]=useState(''),[chosen,setChosen]=useState(null),[quantity,setQuantity]=useState('1'),[filter,setFilter]=useState(modal.filter||'all'),[newShape,setNewShape]=useState(1);
  const [effectFilter,setEffectFilter]=useState(modal.type==='effect'&&modal.upgrade.kind===1&&modal.index===5?'curse':'all');

  let options=[];

  if(modal.type==='effect')options=[{id:0xffffffff,info:{item_name:'无效果',item_desc:'清除此效果槽'}},...Object.entries(modal.upgrade.kind===1?data.upgrades.gemEffects:data.upgrades.runeEffects).map(([id,v])=>({id:Number(id),info:{item_name:tr(v.name),item_desc:tr(v.effect)},isCurse:isCurseEffect(v)}))];

  else if(modal.type==='addUpgrade') {
    options=data['rune-templates'].map(t=>{const template={kind:2,source:t.source,shape:t.shape,effects:t.effects},info=data.upgrades.runeEffects[t.id];return {id:t.id,template,info:{item_name:tr(info.name),item_desc:`${tr(info.effect)} · ${t.shape===2?'誓约':'记忆'} · 效果 ${t.id}`}};});
  }
  else if(modal.type==='equip')options=editor.upgrades.filter(u=>u.kind===1&&u.location===(modal.location==='storage'?'storage':'inventory')&&(u.shape===63||u.shape===modal.slot.shape)).map(u=>({...u,info:{item_name:upgradeName(u,data),item_desc:`${tr(editor.effectInfo(u.effects[0]).effect)}${gemVisual(u,data.upgrades)?' · '+tr(gemVisual(u,data.upgrades).description):''}`}}));

  else {for(const [category,items] of Object.entries(data.items))if(category!=='research')for(const [id,info]of Object.entries(items))options.push({id:Number(id),category,info,family:'item'});for(const[category,items]of Object.entries(data.weapons))if(category!=='research')for(const[id,info]of Object.entries(items))options.push({id:Number(id),category,info,family:'weapon'});for(const[id,info]of Object.entries(data.armors))if(!info.experimental)options.push({id:Number(id),category:'armor',info,family:'armor'});if(modal.type==='transform')options=options.filter(o=>o.family===modal.article.family);}

  const filtered=options.filter(o=>(filter==='all'||o.category===filter)&&(effectFilter!=='curse'||o.id===0xffffffff||o.isCurse)&&`${o.info.item_name} ${o.info.item_desc} ${tr(o.info.item_name)} ${tr(o.info.item_desc)} ${o.id}`.toLowerCase().includes(query.toLowerCase()));

  return <><div className="picker-search"><div className="search-input"><Icon name="search" size={17}/><input autoFocus aria-label="搜索目录" placeholder="搜索目录…" value={query} onChange={e=>setQuery(e.target.value)}/></div>{modal.type==='effect'&&modal.upgrade.kind===1&&<select aria-label="效果类型" value={effectFilter} onChange={e=>{setEffectFilter(e.target.value);setChosen(null);}}><option value="all">全部效果</option><option value="curse">已识别诅咒</option></select>}{['add','transform'].includes(modal.type)&&<select aria-label="目录分类" value={filter} onChange={e=>setFilter(e.target.value)}>{Object.entries(categories).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>}{modal.type==='addUpgrade'&&modal.kind===1&&<select aria-label="新宝石形状" value={newShape} onChange={e=>setNewShape(Number(e.target.value))}>{Object.entries(SHAPES).filter(([v])=>Number(v)!==0x80000000).map(([v,label])=><option key={v} value={v}>{tr(label)}</option>)}</select>}</div>{modal.type==='addUpgrade'&&modal.kind===1&&<p className="panel-note">选择主效果与形状；添加后可继续编辑附加效果。存档模板保留原始形状。优先使用固定效果来源，其余效果使用标准来源。组合未与自然掉落表核对。</p>}<div className="picker-results">{filtered.slice(0,100).map((o,i)=><button className={`picker-row ${chosen===o.id||chosen===o.offset?'selected':''}`} key={o.offset??o.id??i} onClick={()=>setChosen(modal.type==='equip'?o.offset:o.id)}>{modal.type==='equip'?<span className="item-image"><UpgradeImage upgrade={o} data={data}/></span>:(modal.type==='effect'||modal.type==='addUpgrade')?<RuneImage effectId={o.id} data={data} size={32}/>:o.info.item_img&&<img src={asset(`itemImages/${o.info.item_img}`)} alt="" loading="lazy"/>}<span><strong>{tr(o.info.item_name)}</strong><small>{tr(o.info.item_desc)}</small></span>{(chosen===o.id||chosen===o.offset)&&<Icon name="check" size={17}/>}</button>)}{!filtered.length&&<div className="empty-inline"><p>{modal.type==='equip'?'此背包中没有可装备的适配散落宝石。':'无匹配结果，请更换搜索词。'}</p></div>}</div><div className="picker-footer"><span className="quiet">{filtered.length>100?'前 100 项，共 ':''}{filtered.length.toLocaleString()} 条结果</span>{modal.type==='add'&&<label className="quantity-inline">数量<input aria-label="新增物品数量" type="number" min="1" max="4294967295" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>}<button className="button primary" disabled={chosen===null} onClick={()=>{const value=options.find(o=>(modal.type==='equip'?o.offset:o.id)===chosen);if(value)onApply(value,quantity);}}> {modal.type==='add'?'添加物品':modal.type==='addUpgrade'?`添加${modal.kind===1?'宝石':'符文'}`:modal.type==='equip'?'装备宝石':'应用修改'}<Icon name="check" size={16}/></button></div></>;

}

class AppErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = {error:null}; }
  static getDerivedStateFromError(error) { return {error}; }
  render() {
    if (this.state.error) return <main className="app-error" role="alert"><h1>无法显示存档</h1><p>存档可能无效或不受支持。请打开另一个存档继续。</p><p>{this.state.error?.message || '发生意外错误。'}</p><button className="button primary" onClick={()=>this.setState({error:null})}>返回编辑器</button></main>;
    return this.props.children;
  }
}

const root = import.meta.hot?.data.root ?? createRoot(document.getElementById('root'));

if (import.meta.hot) import.meta.hot.data.root = root;

root.render(<AppErrorBoundary><App/></AppErrorBoundary>);
