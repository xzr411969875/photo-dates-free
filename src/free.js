"use strict";
Object.assign(words,{
 tryBatch:['Repair in batches · $9 once ↗','批量修复 · 一次付 9 美元 ↗'],
 details:['Free scans, CSV audit and one copy at a time. Batch edition organizes ZIPs by month.','免费扫描、导出 CSV 和逐张保存。批量版可按年月分目录打包下载。']
});
const edition={
 label:'free',
 init(){},
 refresh(){const link=$('offer');link.href='https://photodates.pages.dev/'+(cn?'zh/':'')+'#buy';link.textContent=t('tryBatch');assignText('details',t('details'))},
 reset(){}
};
