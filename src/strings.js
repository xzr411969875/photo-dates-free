"use strict";
const $=id=>document.getElementById(id);
const words={
 free:['FREE','免费版'],plus:['BATCH','批量版'],help:['How it works','使用说明'],folder:['Choose folder','选择文件夹'],choose:['Choose files','选择文件'],sample:['Try sample','打开样例'],clear:['Clear','清空'],
 main:['Restore missing photo dates','找回照片的拍摄日期'],
 intro:['Match photos in an extracted Google Takeout folder to their JSON files. Review dates before saving new copies.','选择已解压的 Google Takeout 文件夹，让照片与 JSON 文件配对。先检查日期，再保存新副本。'],
 locked:['On this device only','仅在本机处理'],demo:['Practice folder','练习文件夹'],selection:['Your selection','已选文件'],ready:['Ready to repair','可以修复'],existing:['Already dated','已有日期'],copy:['Dated name only','仅按日期命名'],review:['Needs review','待核对'],all:['All media','全部媒体'],none:['No files selected','尚未选择文件'],audit:['Export CSV','导出 CSV'],
 name:['File','文件'],plan:['Result','检查结果'],capture:['Takeout date','导出记录日期'],inspector:['Review one file','核对单个文件'],sidecar:['Matching JSON','对应 JSON'],current:['Existing EXIF capture time','原有 EXIF 拍摄时间'],newtime:['Takeout capture time','导出记录中的拍摄时间'],timezone:['Display & write in','显示与写入时区'],zoneHelp:['UTC is the default. Choose the local time zone at capture. For trips, process locations separately.','默认 UTC。请选择拍摄地时区。跨时区旅行照片建议按地点分批处理。'],
 getOne:['Save repaired JPEG','保存修复后的 JPEG'],getCopy:['Save dated copy','保存日期命名副本'],keep:['Keep existing date','保留已有日期'],blocked:['Review before export','请先核对文件'],
 safety:['Keep your backup.','请保留备份。'],safeInfo:['JPEG copies receive capture dates. Other supported formats keep their original bytes and get dated names only. Existing dates and uncertain matches are skipped.','只给缺失拍摄时间的 JPEG 副本补写日期。其他支持的格式仅按日期命名，文件内容不变。已有日期和配对存疑的文件会跳过。'],
 limits:['Formats & limits','格式与限制'],privacy:['Privacy','隐私'],ask:['Use this selection?','载入新文件？'],replace:['This replaces the current on-screen list. No files on disk will change.','新列表会取代当前页面中的文件。磁盘上的原文件不会被修改。'],cancel:['Cancel','取消'],ok:['Continue','继续'],close:['Close','关闭'],error:['Unable to complete','未能完成'],busy:['Checking metadata…','正在检查元数据…'],exporting:['Preparing a copy…','正在生成副本…'],canceled:['Canceled. No new download was requested.','已取消，没有发起本次下载。'],sent:['Download requested. Check your Downloads folder.','已请求下载，请在浏览器下载列表中核对。'],
 filter:['Search file or folder','搜索文件名或目录'],blank:['No results. Clear the search or choose another filter.','没有符合条件的文件。请清除搜索或切换筛选项。'],prev:['Previous page','上一页'],next:['Next page','下一页'],select:['Choose an item from the list.','从左侧列表选择一个文件。'],skipped:['Skipped','跳过'],pickHint:['Choose files including their JSON companions, or try the practice folder.','请选择媒体和对应的 JSON 文件，或加载练习文件夹。'],
 missing:['The JPEG has no capture date. The new copy gets DateTimeOriginal and its UTC offset, with no image recompression.','JPEG 缺少拍摄日期。新副本会写入 DateTimeOriginal 和时区偏移，图像不会重新压缩。'],
 hasDate:['This JPEG already has a capture date. Compare the two times below. To protect existing information, it will be skipped.','这个 JPEG 已有拍摄日期。可以对照下方时间。为保护已有数据，本工具将跳过它。'],
 renameOnly:['Only the name of this copy will include the capture date. Embedded metadata will stay unchanged.','只在副本文件名里加入拍摄日期。不会写入内部元数据。'],
 ambiguous:['More than one match is possible. Put the correct pair in its own folder and try again.','候选不唯一，请把正确的文件和 JSON 单独放在同一文件夹内重试。'],
 unpaired:['No matching JSON in this folder. Extract all Takeout parts first and check that each pair is together.','同目录内找不到匹配的 JSON。请先解压所有 Takeout 分卷，确认两份文件在同一文件夹。'],
 conflict:['The JSON title does not confirm this filename. No date will be inferred.','JSON 标题无法确认文件归属，已停止配对。'],
 badJSON:['The JSON cannot be read. Check the archive for a complete copy.','JSON 格式异常或无法读取，请检查压缩包是否完整。'],
 sideLarge:['The JSON exceeds 1 MB. Check the pair manually.','JSON 超过 1 MB，请手动检查。'],
 noDate:['No usable photoTakenTime.timestamp. Upload and creation dates are never substituted.','没有可用的 photoTakenTime.timestamp。不会用上传时间或创建时间代替。'],
 empty:['This file contains no data.','文件为空。'],fileLarge:['Over 512 MB. This file will be skipped.','文件超过 512 MB，已跳过。'],
 jpeg:['Incomplete or unsupported JPEG structure. Use another copy.','JPEG 不完整或结构不受支持，请换用其他副本。'],motion:['Motion photos and multi-picture JPEGs need a dedicated editor.','动态照片或多图 JPEG 请使用专用编辑软件。'],
 exif:['Unrecognized or inconsistent metadata. Skipped to protect the file.','元数据格式异常或无法确认，已保守跳过。'],
 oversize:['Metadata is too large to update safely.','内部元数据过大，已跳过。'],readError:['The browser could not read this file. Choose the folder again.','浏览器无法读取该文件，请重新选择文件夹。'],
 changed:['The selected file changed during processing. Scan the folder again.','处理中发现文件已变化，请重新扫描。'],
 noMedia:['Choose an extracted folder with photos and their JSON files. ZIP files are not opened directly.','请选择已解压且含照片、配套 JSON 的文件夹。不能直接读取 ZIP 压缩包。'],
 scanLimit:['Choose a smaller folder, up to 40,000 files in total and 15,000 media items.','请按较小目录分批选择，每批最多 40,000 个文件，其中媒体最多 15,000 个。'],
 failed:['The export could not finish. Keep this window open and try a smaller selection.','导出未完成，请保持窗口开启并减少文件数量后重试。'],
 volumeLimit:['This part is too large. Try a smaller selection.','当前分卷过大，请缩小选择范围。'],
 zone:['This historical time zone has a non-standard offset. Try UTC.','该历史时区偏移不足整分钟，请改用 UTC。'],
 helpBody:[
 '1. Extract all parts of your Google Takeout archive on a computer. Keep the folder layout and the JSON files. Do not overwrite duplicate names.\n\n2. Choose a folder. Chrome may say “Upload” even though this offline page has no upload endpoint. Or choose both a photo and its JSON with Choose files.\n\n3. Check the date and set the time zone where the photo was taken. Only photoTakenTime.timestamp is used, never the upload date. Check dates around midnight.\n\n4. Save one sample copy and inspect Date taken in a photo viewer. The file creation date can still show today. Keep your archive until you have checked the results.',
 '1. 在电脑上解压 Google Takeout 的所有分卷。保留原目录和 JSON 文件，不要覆盖重名文件。\n\n2. 选择文件夹。浏览器可能使用“上传”字样，实际文件只在本机处理。也可以点击“选择文件”，同时选中媒体和对应 JSON。\n\n3. 核对拍摄时间，选择拍摄地时区。仅使用 photoTakenTime.timestamp，不会取上传时间。请留意跨午夜的照片。\n\n4. 保存一个副本，在看图软件里检查“拍摄日期”。文件创建时间仍可能显示为今天。核对完成前请保留备份。'],
 limitBody:[
 'Scans up to 40,000 selected files including 15,000 media items. Files over 512 MB or JSON over 1 MB are skipped. Use recent desktop Chrome or Edge. Processing time depends on the drive.\n\nCapture dates are written only to supported JPEG/JPG/JFIF copies without a date. PNG, HEIC, HEIF, GIF, WebP, AVIF, TIFF, common raw formats and video including MOV and MP4 are copied with a date prefix only. No GPS, captions, duplicate removal or album migration. Valid timestamps range from 1900 to 2099, excluding zero. The app uses the same folder, filename variants and JSON title. Uncertain matches, unsupported JPEGs and most motion-photo formats are skipped.\n\nCopying retains any existing location information. Review privacy before sharing. A destination library can interpret metadata differently.',
 '每次最多选择 40,000 个文件，其中媒体最多 15,000 个。媒体超过 512 MB、JSON 超过 1 MB 会跳过。使用近期版本的电脑 Chrome 或 Edge。耗时取决于磁盘速度。\n\n仅在支持的 JPEG、JPG、JFIF 缺失拍摄日期时向副本写入。PNG、HEIC、HEIF、GIF、WebP、AVIF、TIFF、常见 RAW 和 MOV、MP4 等视频仅复制并增加日期前缀。不补写 GPS 和说明文字，不去重或迁移相册。日期范围为 1900 至 2099，零值除外。按相同目录、文件名变体和 JSON 标题配对。不确定的匹配、不支持的 JPEG、常见动态照片将跳过。\n\n副本保留文件已有的位置信息，分享前请检查隐私。不同相册软件可能采用其他日期字段。'],
 privateBody:['Your media, sidecars and report are processed in memory in this browser. The app does not send them anywhere or save them to browser storage. Clear the list or close this tab to release the selection. Your own downloads stay on your device. Opening a product link goes to the website.','媒体、配对 JSON 和报告只在本机浏览器内存中处理，不会传出，也不会写入网站存储。清空或关闭页面即可释放所选文件。已下载的副本保留在设备上。主动打开购买链接会访问网站。']
};
let cn=document.documentElement.hasAttribute('data-lang')?document.documentElement.lang.startsWith('zh'):navigator.language.toLowerCase().startsWith('zh');
const t=key=>words[key]?.[cn?1:0]||key;
const assignText=(name,value)=>$(name).textContent=value;
const make=(type,txt,cls='')=>{const e=document.createElement(type);if(cls)e.className=cls;e.textContent=txt;return e};
