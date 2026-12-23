import React from 'react';
import { tr } from './zh-dict.js';
import data from './gem-pool-data.json';
import {gemPool} from './gem-pool.js';
import {dungeonGemCategories} from './dungeon-gem-pool.js';
export default function GemPoolCalculator({record}) {
 const decoded=dungeonGemCategories(record),active=decoded.categories;
 const primary=active?gemPool(data,active,'primary'):[],secondary=active?gemPool(data,active,'secondary'):[];
 return <section className="gem-builder-secondary"><p>{decoded.error ? `宝石池不可用：${decoded.error}` : `地牢类别：${active.length?active.join(', '):'无（全部效果属于稀有池）'}。`}</p>{active&&<><p>结果复现 Tomb Prospectors 的宝石池模型，包含稀有池外效果。</p><div className="gem-filter-grid">{[[primary,'主效果'],[secondary,'附加效果']].map(([rows,title])=><div key={title}><strong>{title}</strong>{rows.map(row=><div key={row.name}>{tr(row.name)} · {row.chance.toFixed(4)}%</div>)}</div>)}</div><p className="panel-note">百分比表示效果池占比，并非完整的宝石掉落概率。敌人、品质、形状、诅咒与地牢规则仍需单独核对。固定主效果与半固定掉落另有规则。</p></>}<a href="https://docs.google.com/spreadsheets/d/1npy3OpuVDYmkrAZq98QkdjgU2aiIowNVTWrjR35PrrU/edit" target="_blank" rel="noopener noreferrer">Tomb Prospectors 宝石池计算器</a></section>;
}
