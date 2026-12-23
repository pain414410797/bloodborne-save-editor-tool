import React from 'react';
import { tr } from './zh-dict.js';
import {gemAvailability, glyphEvidence} from './gem-availability.js';

export default function GemAvailability({primary,shape,extra,effects}) {
  const assessment=gemAvailability(primary,shape,extra,effects), evidence=glyphEvidence(primary,effects);
  return <section className="gem-pool-reference" aria-live="polite"><p className="panel-note"><strong>{tr(assessment.label)}</strong> · {tr(assessment.detail)}</p>
    {evidence&&<details><summary>{tr(evidence.section)} 的符文研究</summary><p className="panel-note">这些是社区报告的刷取示例，包含编辑过的地牢。它们与此效果系列相关，但不一定匹配此宝石的形状、附加效果或诅咒。</p><ul>{evidence.records.map((record,i)=><li key={i}>{tr(record.description)}{record.edited?' · 已编辑宝石池或地牢':''}</li>)}</ul></details>}
  </section>;
}
