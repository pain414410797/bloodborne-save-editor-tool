import React, { useState } from 'react';
import { tr } from './zh-dict.js';
import { SaveEditor } from './save-engine.js';
import { compareSaves } from './save-comparison.js';
import { compareQuestFlags } from './quest-comparison.js';

export default function SaveComparison({editor, data, revision}) {
  const [other, setOther] = useState(null);
  const [error, setError] = useState('');
  async function open(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      setOther(new SaveEditor(bytes, data, file.name));
      setError('');
    } catch (e) { setError(`无法打开 ${file.name}：${e.message}`); }
  }
  const groups = other ? compareSaves(editor, other, data) : [];
  const questSummary = other ? compareQuestFlags(editor, other, data) : null;
  return <section className="panel" aria-label="存档对比">
    <div className="panel-heading"><div><span className="eyebrow">实验功能</span><h3>存档对比</h3></div></div>
    <p className="panel-note">将当前存档（含未保存的编辑）与另一份已解密角色存档对比。对比为只读。NPC 任务及相关标记的地址与说明为推断结果；某个位发生变化本身并不能确定 NPC 状态。不对比装备详情、宝石、符文、圣杯及未列出标记。</p>
    <label className="button secondary">选择对比存档<input className="sr-only" type="file" aria-label="选择对比存档" onChange={open}/></label>
    {error && <p className="error-text" role="alert">{error}</p>}
    {other && <><p className="panel-note">NPC 研究：已对比 {questSummary.compared} 个标记 ID；{questSummary.unavailable} 个不可用，原因包括推断组地址未知、冲突或超出存档范围。此处不应用 NPC 任务页面的手动映射。</p><p><strong>当前：</strong> {editor.name}（{editor.username}） · <strong>对比：</strong> {other.name}（{other.username}）</p>
      {!groups.length ? <p>对比字段中未发现差异。</p> : groups.map(group => <section key={group.title}><h3>{tr(group.title)} ({group.rows.length})</h3><div className="comparison-table-wrap"><table className="comparison-table"><thead><tr><th scope="col">字段</th><th scope="col">当前</th><th scope="col">对比</th></tr></thead><tbody>{group.rows.map((entry, i) => <tr key={i}><th scope="row">{tr(entry.label)}</th><td>{entry.left}</td><td>{entry.right}</td></tr>)}</tbody></table></div></section>)}
    </>}
  </section>;
}
