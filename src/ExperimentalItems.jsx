import React,{useState} from 'react';
import { tr } from './zh-dict.js';

const classes={gesture:'手势记录',internal:'内部或动作记录',alternate:'备用物品记录',material:'材料',key:'关键道具',unknown:'未命名记录'};
const notes={4007:'Wiki 译名：教堂孤儿院 2 楼钥匙。对应区域与用途仅为推测。',4008:'Wiki 译名：大学钥匙。其用途仅为推测。',7101:'Wiki 中有名称；在已检查的安装数据中未找到对应物品行。',7102:'Wiki 中有名称；在已检查的安装数据中未找到对应物品行。',11120:'Wiki 译名：石帽。在已检查的安装数据中未找到对应物品行。',11250:'Wiki 将其描述为可能更强的燃烧瓶变体。',11310:'Wiki 推测这是一种秘法武器附魔。'};
export default function ExperimentalItems({data,editor,act,notify}) {
  const [query,setQuery]=useState(''),[availability,setAvailability]=useState('present'),[selectedId,setSelectedId]=useState(null);
  const items=data['experimental-items'];
  const filtered=items.filter(item=>(availability==='all'||(availability==='present'?item.present:!item.present))&&`${item.id} ${item.name} ${tr(item.name)} ${item.internalName || ''} ${classes[item.classification]}`.toLowerCase().includes(query.toLowerCase()));
  const selected=items.find(item=>item.id===selectedId);
  function add() {
    if(!selected?.present || !data.items.research?.[selected.id]) return;
    if(act(`添加实验物品 ${tr(selected.name)}（#${selected.id}）`,()=>editor.addItem(selected.id,1,'inventory','item'))) notify(`已将 ${tr(selected.name)} 添加到背包。`);
  }
  return <section className="panel experimental-items"><div className="panel-heading"><div><span className="eyebrow">实验功能</span><h3>物品研究</h3></div></div>
    <p className="panel-note">与已检查的 CUSA03173 1.09 物品参数对照后，常规目录中缺失的 Wiki 物品 ID。存在参数行并不能证明物品未被使用、可获取、安全或有效。内部动作与手势可能无法作为背包物品使用。</p>
    <div className="inventory-tools"><label className="search-input"><span className="sr-only">搜索研究物品</span><input aria-label="搜索研究物品" value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索名称、ID 或类型…"/></label><select aria-label="物品可用性" value={availability} onChange={e=>setAvailability(e.target.value)}><option value="present">游戏数据中存在</option><option value="missing">游戏数据中未找到</option><option value="all">全部结果</option></select></div>
    <p className="muted">{filtered.length} 项 · 内部记录的名称来自 Wiki 翻译或推测。</p>
    <div className="inventory-layout"><div className="item-list research-items-list">{filtered.map(item=><button type="button" className={`picker-row ${selectedId===item.id?'selected':''}`} aria-pressed={selectedId===item.id} key={item.id} onClick={()=>setSelectedId(item.id)}><span><strong>{tr(item.name)}</strong><small>#{item.id} · {classes[item.classification]} · {item.present?'已找到参数':'在已检查参数中未找到'}</small></span></button>)}</div><div className="detail-column">{selected?<section className="panel"><h3>{tr(selected.name)}</h3><p>物品 ID： <strong>{selected.id}</strong> · 存档物品 ID：<code>0x{(0x40000000+selected.id).toString(16).toUpperCase().padStart(8,'0')}</code></p><p>{classes[selected.classification]} · {selected.present?'在已安装的 1.09 数据中找到物品参数':'在已检查数据中未找到物品参数'}</p><p>{tr(selected.researchNote || notes[selected.id]) || (selected.classification==='gesture'?'与手势相关的物品行。未证实添加后可解锁该手势。':selected.classification==='internal'?'内部或动作相关的参数行。':'Wiki 中列出了此名称。')}</p>{selected.nameSource&&<p className="panel-note">{tr(selected.nameSource)}{selected.internalName&&` · 旧名称：${selected.internalName}`}. 关联物品名称均为推测。</p>}{selected.present&&<p>参数字段：物品类型 {selected.goodsType}，分类 {selected.goodsCategory}，引用 {selected.refId}，最大持有数 {selected.maxNum}。</p>}<button type="button" className="button primary" disabled={!selected.present||!data.items.research?.[selected.id]} onClick={add}>向背包添加 1 个</button>{!selected.present&&<p className="panel-note">无法添加：已检查的游戏参数中没有匹配行。</p>}</section>:<div className="selection-placeholder"><h3>请选择物品</h3><p>选择一项以查看研究笔记。</p></div>}</div></div>
    <p className="panel-note"><a href="https://www.bloodborne-wiki.com/2018/01/datamined-item-ids.html" target="_blank" rel="noopener noreferrer">Wiki 物品 ID 研究与译名笔记</a> · <a href="https://www.bloodborne-wiki.com/2020/07/datamined-internal-names.html" target="_blank" rel="noopener noreferrer">内部名称参考资料</a></p>
  </section>;
}
