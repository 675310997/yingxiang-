/**
 * 映相 · Face Aura 前端交互逻辑
 * 保持与 /api/analyze 契约 100% 兼容，新增 SVG 雷达图、分步分析进度条与原生 Canvas 报告长图导出。
 */

const dimensions = [
  {
    icon: '◉',
    title: '五官分析',
    subtitle: 'FEATURES · 细节的平衡',
    metrics: [
      ['眼部', 8.3, '自然舒展，视觉焦点'],
      ['鼻部', 8.1, '线条流畅，比例协调'],
      ['唇部', 8.6, '轮廓柔和，自然饱满'],
      ['眉部', 7.7, '眉眼呼应，清爽自然'],
    ],
  },
  {
    icon: '◇',
    title: '骨相分析',
    subtitle: 'STRUCTURE · 轮廓的韵律',
    metrics: [
      ['轮廓流畅度', 8.7, '转折柔和，线条连贯'],
      ['面部比例', 8.0, '整体均衡，视觉舒适'],
      ['下颌线条', 7.7, '清晰自然，富有层次'],
      ['立体层次', 8.6, '光影过渡柔和'],
    ],
  },
  {
    icon: '✧',
    title: '皮相分析',
    subtitle: 'TEXTURE · 质感的表达',
    metrics: [
      ['视觉细腻度', 8.4, '柔和细腻，自然质感'],
      ['肤色均匀感', 7.5, '整体自然，色调协调'],
      ['光泽表现', 8.5, '清透柔亮，富有生机'],
      ['整体状态', 8.4, '干净清新，轻盈舒展'],
    ],
  },
];

const insights = [
  [
    '◉',
    '眼部的灵动感',
    '示例中的眼部风格强调舒展感与自然神态。眉眼之间的留白，会影响整体视觉节奏。',
    '可以尝试：清晰眉形与轻盈眼妆，让眼神成为焦点。',
  ],
  [
    '△',
    '鼻部的协调感',
    '观察鼻部时，可以关注它与眉眼、唇部之间的关系。侧面光线常能呈现更丰富的层次。',
    '可以尝试：使用柔和侧光拍照，保留真实的明暗变化。',
  ],
  [
    '⌣',
    '唇部的柔和感',
    '唇色、边缘清晰度与表情共同构成视觉印象。自然的质感也可以很有表现力。',
    '可以尝试：低饱和唇色，或保留本来的自然唇色。',
  ],
  [
    '⌁',
    '脸型的线条感',
    '发型、领口和拍摄角度都能改变轮廓的视觉表达。可以通过搭配探索喜欢的比例。',
    '可以尝试：调整脸侧碎发，观察不同轮廓的效果。',
  ],
  [
    '◇',
    '骨相的层次感',
    '立体感来自轮廓与光影的共同作用。不同光线中的变化，比单张照片的评分更有参考价值。',
    '可以尝试：窗边斜侧光，寻找舒服自然的角度。',
  ],
  [
    '✧',
    '皮相的质感',
    '照片中的质感会受到光线、滤镜、清晰度与妆容影响。这份示例不判断真实皮肤状态。',
    '可以尝试：关闭强美颜，在均匀自然光下记录。',
  ],
];

const advice = [
  [
    ['轻薄底妆，保留质感', '少量多次地上妆，局部修饰即可。保留自然细节，让整体更轻盈。'],
    ['柔和眉眼，恰到好处', '顺着本来的眉形整理轮廓。选择灰棕或浅棕色，让线条自然过渡。'],
    ['一点气色，自然出彩', '尝试豆沙、玫瑰或柔桃色。颜色不必浓烈，与整体色调协调就很好。'],
  ],
  [
    ['找到舒服的发型比例', '用不同分缝与蓬松度做小实验，观察正面和侧面的整体平衡。'],
    ['让脸侧线条更轻盈', '尝试少量脸侧层次或自然碎发。保留活动感，避免过度定型。'],
    ['参考图也要适合自己', '把喜欢的图片带给发型师，结合发质、发量与日常打理时间调整。'],
  ],
  [
    ['从低饱和色开始', '奶油白、雾紫、鼠尾草绿与浅灰，适合探索柔和、干净的视觉搭配。'],
    ['用材质增加层次', '棉麻、针织与有垂感的面料各有表现。先选择触感舒服、适合场景的材质。'],
    ['保留一个视觉重点', '用一件配饰、一处色彩或一个轮廓作为重点，其余部分保持简洁。'],
  ],
  [
    ['靠近柔和的自然光', '站在窗边，尝试让光从斜前方照来。避免顶光形成过重的阴影。'],
    ['留出空间，减少变形', '镜头与脸保持适当距离，尽量避免超广角近距离拍摄。'],
    ['比起姿势，更重视状态', '放松肩膀、轻轻转头，连拍几张再选择。自然表情常比刻意摆拍更有感染力。'],
  ],
];

const escapeHTML = (str) =>
  String(str).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));

/** 计算维度均值（自动跳过 null 分数项） */
function calcDimAverage(metricList) {
  const nums = metricList.filter((v) => typeof v === 'number' && !Number.isNaN(v));
  if (!nums.length) return 7.5;
  return nums.reduce((acc, v) => acc + v, 0) / nums.length;
}

/** 渲染纯原生 SVG 六维美学雷达图（适配示例报告与真实 AI 报告） */
function renderRadarChart(axes) {
  const host = document.querySelector('#radarChart');
  if (!host) return;

  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 78;
  const count = axes.length;

  const pointAt = (idx, ratio) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / count;
    return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
  };

  const gridRings = [0.35, 0.68, 1]
    .map((ratio) => {
      const pts = axes.map((_, i) => pointAt(i, ratio).map((n) => n.toFixed(1)).join(',')).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="#e6ddf5" stroke-width="1" />`;
    })
    .join('');

  const spokes = axes
    .map((_, i) => {
      const [x, y] = pointAt(i, 1);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#ece4f8" stroke-width="1" />`;
    })
    .join('');

  const valuePoints = axes.map((item, i) => pointAt(i, Math.max(0.2, Math.min(1, item.value / 10))));
  const polyStr = valuePoints.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

  const dots = valuePoints
    .map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="#7954d4" stroke="#ffffff" stroke-width="1.5" />`)
    .join('');

  const labels = axes
    .map((item, i) => {
      const [x, y] = pointAt(i, 1.24);
      const anchor = Math.abs(x - cx) < 10 ? 'middle' : x > cx ? 'start' : 'end';
      return `<text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="${anchor}" fill="#5e5276" font-size="10.5" font-weight="600">${escapeHTML(item.label)}</text>`;
    })
    .join('');

  host.innerHTML = `
    <svg viewBox="0 0 ${size} ${size}" role="img" aria-label="美学多维轮廓雷达图">
      <defs>
        <linearGradient id="radarFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#8b65da" stop-opacity="0.42" />
          <stop offset="100%" stop-color="#c3a7f5" stop-opacity="0.22" />
        </linearGradient>
      </defs>
      ${gridRings}
      ${spokes}
      <polygon points="${polyStr}" fill="url(#radarFill)" stroke="#7954d4" stroke-width="2" stroke-linejoin="round" />
      ${dots}
      ${labels}
    </svg>
  `;
}

/** 渲染初始示例维度与细节洞察 */
function renderInitialExamples() {
  document.querySelector('#dimensions').innerHTML = dimensions
    .map(
      (d) => `
      <article class="dimension">
        <div class="dim-icon">${d.icon}</div>
        <h3>${d.title}</h3>
        <p>${d.subtitle}</p>
        ${d.metrics
          .map(
            ([name, val, note]) => `
          <div class="metric">
            <div class="metric-head"><span>${name}</span><b>${val.toFixed(1)}</b></div>
            <div class="bar" role="meter" aria-label="${name}示例评分" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${val}">
              <span style="width:${val * 10}%"></span>
            </div>
            <small>${note}</small>
          </div>`
          )
          .join('')}
      </article>`
    )
    .join('');

  document.querySelector('#insightGrid').innerHTML = insights
    .map(
      ([icon, title, body, tip], idx) => `
      <details class="insight" ${idx < 3 ? 'open' : ''}>
        <summary><div><span>${icon}</span>${title}</div></summary>
        <p>${body}</p>
        <div class="tip">${tip}</div>
      </details>`
    )
    .join('');

  renderRadarChart([
    { label: '五官', value: calcDimAverage(dimensions[0].metrics.map((m) => m[1])) },
    { label: '轮廓', value: dimensions[1].metrics[0][1] },
    { label: '骨相', value: calcDimAverage(dimensions[1].metrics.map((m) => m[1])) },
    { label: '皮相', value: calcDimAverage(dimensions[2].metrics.map((m) => m[1])) },
    { label: '光泽', value: dimensions[2].metrics[2][1] },
    { label: '协调', value: 8.3 },
  ]);
}

function renderAdvice(index) {
  document.querySelector('#advicePanel').innerHTML = advice[index]
    .map(
      ([title, body], i) => `
      <article class="advice-card">
        <span>TIP 0${i + 1}</span>
        <h3>${title}</h3>
        <p>${body}</p>
      </article>`
    )
    .join('');

  document.querySelectorAll('[role=tab]').forEach((tab, i) => {
    tab.setAttribute('aria-selected', String(i === index));
    tab.tabIndex = i === index ? 0 : -1;
  });
  document.querySelector('#advicePanel').setAttribute('aria-labelledby', `tab${index}`);
}

renderInitialExamples();
renderAdvice(0);

document.querySelectorAll('[data-tab]').forEach((tab) => {
  tab.addEventListener('click', () => renderAdvice(Number(tab.dataset.tab)));
  tab.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      const next =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
          ? 3
          : (Number(tab.dataset.tab) + (e.key === 'ArrowRight' ? 1 : 3)) % 4;
      renderAdvice(next);
      document.querySelector(`#tab${next}`).focus();
    }
  });
});

let imageUrl = null;
let encodedImage = '';
let busy = false;
let selection = 0;
let activeController = null;
let progressTimer = null;

// 记录当前展示的报告数据用于 PNG 长图导出
let activeReportSnapshot = {
  mode: '示例参考',
  score: 8.3,
  headline: '自然协调 · 清新耐看',
  style: '自然系',
  summary: '协调的比例与柔和的线条，呈现舒适而富有亲和力的视觉印象。',
  tags: ['协调感', '自然感', '辨识度', '清新自然'],
  dimensions: dimensions.map((d) => ({
    title: d.title,
    score: Number(calcDimAverage(d.metrics.map((m) => m[1])).toFixed(1)),
  })),
  tip: advice[0][0][0] + '：' + advice[0][0][1],
};

const statusEl = document.querySelector('#uploadStatus');
const buttonEl = document.querySelector('#showReport');
const clearBtn = document.querySelector('#clearPhoto');
const photoInput = document.querySelector('#photo');
const consentEl = document.querySelector('#consent');
const progressWrap = document.querySelector('#analyzeProgress');
const progressStage = document.querySelector('#progressStage');
const progressFill = document.querySelector('#progressBarFill');
const cancelAnalyzeBtn = document.querySelector('#cancelAnalyze');
const exportBtn = document.querySelector('#exportCard');
const printBtn = document.querySelector('#print');
const toggleInsightsBtn = document.querySelector('#toggleAllInsights');

function message(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle('error', isError);
}

function resetReport() {
  document.querySelector('#report').hidden = true;
  document.querySelector('#insights').hidden = true;
  document.querySelector('.type-section').hidden = true;
  document.querySelector('#advice').hidden = true;
  printBtn.disabled = true;
  exportBtn.disabled = true;
}

const originalAdvice = JSON.parse(JSON.stringify(advice));
const savedExample = {
  scoreCard: document.querySelector('#scoreCard').innerHTML,
  dimensions: document.querySelector('#dimensions').innerHTML,
  insights: document.querySelector('#insightGrid').innerHTML,
  type: document.querySelector('.type-section').innerHTML,
  radar: document.querySelector('#radarChart').innerHTML,
};

resetReport();

// 示例报告入口
document.querySelector('#viewExampleLink').addEventListener('click', (e) => {
  e.preventDefault();
  if (busy) return;
  originalAdvice.forEach((group, idx) => {
    advice[idx] = group;
  });
  document.querySelector('#realReportStatus').hidden = true;
  document.querySelector('#reportBadge').textContent = '示例';
  document.querySelector('#scoreCard').innerHTML = savedExample.scoreCard;
  document.querySelector('#dimensions').innerHTML = savedExample.dimensions;
  document.querySelector('#insightGrid').innerHTML = savedExample.insights;
  document.querySelector('.type-section').innerHTML = savedExample.type;
  document.querySelector('#radarChart').innerHTML = savedExample.radar;
  document.querySelector('#insightsSub').textContent = '六个视角，看见更多风格可能';

  activeReportSnapshot = {
    mode: '示例参考',
    score: 8.3,
    headline: '自然协调 · 清新耐看',
    style: '自然系',
    summary: '协调的比例与柔和的线条，呈现舒适而富有亲和力的视觉印象。',
    tags: ['协调感', '自然感', '辨识度', '清新自然'],
    dimensions: dimensions.map((d) => ({
      title: d.title,
      score: Number(calcDimAverage(d.metrics.map((m) => m[1])).toFixed(1)),
    })),
    tip: advice[0][0][0] + '：' + advice[0][0][1],
  };

  ['#report', '#insights', '.type-section', '#advice'].forEach((sel) => {
    document.querySelector(sel).hidden = false;
  });
  renderAdvice(0);
  printBtn.disabled = false;
  exportBtn.disabled = false;
  document.querySelector('#report').scrollIntoView({ behavior: 'smooth' });
});

// 全部展开 / 收起细节解读
toggleInsightsBtn.addEventListener('click', () => {
  const items = Array.from(document.querySelectorAll('#insightGrid details.insight'));
  if (!items.length) return;
  const hasClosed = items.some((item) => !item.open);
  items.forEach((item) => {
    item.open = hasClosed;
  });
  toggleInsightsBtn.textContent = hasClosed ? '全部收起' : '全部展开';
});

/** 原生 Canvas 绘制并下载高分辨率报告卡片 PNG */
function exportReportImage() {
  const width = 1080;
  const height = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 背景渐变
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#fbf8ff');
  bg.addColorStop(0.55, '#f4ecfd');
  bg.addColorStop(1, '#fcfbfe');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // 顶部装饰框与标题
  ctx.fillStyle = '#7954d4';
  ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('✳  映相 · FACE AURA', 76, 92);

  ctx.fillStyle = '#8d81a2';
  ctx.font = '20px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(activeReportSnapshot.mode + ' · 主观美学实验室', 76, 128);

  // 主卡片容器
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(64, 168, width - 128, 990, 28);
  ctx.fill();
  ctx.strokeStyle = '#e5dbf5';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 分数圆环
  const ringCx = 250;
  const ringCy = 340;
  const ringR = 105;
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
  ctx.strokeStyle = '#eae2f8';
  ctx.lineWidth = 16;
  ctx.stroke();

  const scoreRatio = activeReportSnapshot.score === null ? 0.72 : Math.max(0.1, Math.min(1, activeReportSnapshot.score / 10));
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * scoreRatio);
  ctx.strokeStyle = '#7954d4';
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.fillStyle = '#7954d4';
  ctx.textAlign = 'center';
  ctx.font = 'bold 68px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(activeReportSnapshot.score === null ? '—' : activeReportSnapshot.score.toFixed(1), ringCx, ringCy + 16);
  ctx.fillStyle = '#8b7da1';
  ctx.font = '18px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(activeReportSnapshot.score === null ? '主观印象' : '/ 10.0', ringCx, ringCy + 52);

  // 右侧总评标题与风格标签
  ctx.textAlign = 'left';
  ctx.fillStyle = '#241e38';
  ctx.font = 'bold 40px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(activeReportSnapshot.headline.slice(0, 18), 420, 290);

  ctx.fillStyle = '#7954d4';
  ctx.font = '600 24px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('风格画像：' + activeReportSnapshot.style, 420, 336);

  // 自动换行绘制摘要
  ctx.fillStyle = '#6c6082';
  ctx.font = '22px "PingFang SC", "Microsoft YaHei", sans-serif';
  const summary = activeReportSnapshot.summary;
  let line = '';
  let lineY = 386;
  for (const ch of summary) {
    if (ctx.measureText(line + ch).width > 540) {
      ctx.fillText(line, 420, lineY);
      line = ch;
      lineY += 34;
      if (lineY > 460) break;
    } else {
      line += ch;
    }
  }
  if (line && lineY <= 460) ctx.fillText(line, 420, lineY);

  // 胶囊标签
  let tagX = 420;
  ctx.font = '20px "PingFang SC", "Microsoft YaHei", sans-serif';
  activeReportSnapshot.tags.slice(0, 4).forEach((tag) => {
    const label = String(tag).slice(0, 10);
    const w = ctx.measureText(label).width + 32;
    if (tagX + w > width - 96) return;
    ctx.fillStyle = '#f3ecfd';
    ctx.beginPath();
    ctx.roundRect(tagX, 492, w, 40, 20);
    ctx.fill();
    ctx.fillStyle = '#6c49bf';
    ctx.fillText(label, tagX + 16, 519);
    tagX += w + 12;
  });

  // 三大维度条形对比
  ctx.fillStyle = '#241e38';
  ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('多维美学印象概览', 112, 620);

  activeReportSnapshot.dimensions.slice(0, 3).forEach((dim, idx) => {
    const y = 678 + idx * 96;
    ctx.fillStyle = '#393052';
    ctx.font = '600 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(dim.title, 112, y);

    ctx.fillStyle = '#7954d4';
    ctx.textAlign = 'right';
    ctx.fillText(dim.score === null ? '主观参考' : dim.score.toFixed(1) + ' / 10', width - 112, y);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#efeaf8';
    ctx.beginPath();
    ctx.roundRect(112, y + 18, width - 224, 16, 8);
    ctx.fill();

    const pct = dim.score === null ? 0.7 : Math.max(0.1, Math.min(1, dim.score / 10));
    ctx.fillStyle = idx === 1 ? '#79a19c' : idx === 2 ? '#cca773' : '#7954d4';
    ctx.beginPath();
    ctx.roundRect(112, y + 18, (width - 224) * pct, 16, 8);
    ctx.fill();
  });

  // 底部灵感建议框
  ctx.fillStyle = '#f7f3fd';
  ctx.beginPath();
  ctx.roundRect(112, 976, width - 224, 126, 18);
  ctx.fill();

  ctx.fillStyle = '#7954d4';
  ctx.font = 'bold 20px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('✦ 日常风格灵感', 140, 1018);

  ctx.fillStyle = '#5f5475';
  ctx.font = '20px "PingFang SC", "Microsoft YaHei", sans-serif';
  const tipText = activeReportSnapshot.tip.slice(0, 56);
  ctx.fillText(tipText, 140, 1062);

  // 免责页脚
  ctx.fillStyle = '#978aa7';
  ctx.font = '18px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('美没有统一答案 · AI 主观美学参考，不保存用户照片 · face-aura', width / 2, 1218);

  const link = document.createElement('a');
  link.download = 'face-aura-report.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}

exportBtn.addEventListener('click', exportReportImage);
printBtn.addEventListener('click', () => window.print());

async function choosePhoto(file) {
  if (!file) return;
  if (busy) {
    message('请等待当前分析完成后更换照片。', true);
    return;
  }

  const version = ++selection;
  encodedImage = '';
  resetReport();
  if (imageUrl) {
    URL.revokeObjectURL(imageUrl);
    imageUrl = null;
  }

  document.querySelector('#preview').hidden = true;
  document.querySelector('#uploadIcon').hidden = false;
  document.querySelector('#fileLabel').textContent = '点击选择，或拖拽照片到这里';

  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    message('请选择 JPG、PNG 或 WebP 图片。', true);
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    message('图片超过 10 MB，请压缩后重试。', true);
    return;
  }

  message('正在准备照片…');
  try {
    const bitmap = await createImageBitmap(file);
    if (version !== selection) {
      bitmap.close();
      return;
    }
    if (bitmap.width * bitmap.height > 50000000) {
      bitmap.close();
      throw new Error('图片像素过高，请缩小后上传。');
    }

    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    encodedImage = canvas.toDataURL('image/jpeg', 0.85);
    imageUrl = URL.createObjectURL(file);

    document.querySelector('#preview').src = imageUrl;
    document.querySelector('#preview').hidden = false;
    document.querySelector('#uploadIcon').hidden = true;
    document.querySelector('#fileLabel').textContent = file.name;
    document.querySelector('#fileSubLabel').textContent = `${(file.size / 1024 / 1024).toFixed(2)} MB · 已就绪`;
    message('照片已准备好。勾选同意后点击“开始 AI 分析”。');
  } catch (err) {
    encodedImage = '';
    message(err.message || '无法读取照片，请更换图片。', true);
  }
}

photoInput.addEventListener('change', (e) => choosePhoto(e.target.files[0]));
const dropZone = document.querySelector('#drop');
['dragenter', 'dragover'].forEach((evt) =>
  dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropZone.classList.add('drag');
  })
);
['dragleave', 'drop'].forEach((evt) =>
  dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag');
  })
);
dropZone.addEventListener('drop', (e) => choosePhoto(e.dataTransfer.files[0]));

function displayReport(r) {
  const esc = escapeHTML;
  ['#report', '#insights', '.type-section', '#advice'].forEach((sel) => {
    document.querySelector(sel).hidden = false;
  });

  document.querySelector('#reportBadge').textContent = 'AI 分析';
  const banner = document.querySelector('#realReportStatus');
  banner.hidden = false;
  banner.textContent = '本次照片分析完成 · DeepSeek · ' + new Date().toLocaleString('zh-CN');

  const scorePct = r.score === null ? 72 : Math.max(8, Math.min(100, Math.round(r.score * 10)));
  document.querySelector('#scoreCard').innerHTML = `
    <div class="card-top"><span>主观照片美学印象</span><span>✧</span></div>
    <div class="score-ring" style="--score-pct: ${scorePct}%;">
      <div>
        <strong>${r.score === null ? '—' : r.score.toFixed(1)}</strong>
        <span>${r.score === null ? '此照片不作评分' : '/ 10 · AI 主观参考'}</span>
      </div>
    </div>
    <h3>${esc(r.headline)}</h3>
    <p>${esc(r.summary)}</p>
    <div class="score-tags">${r.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
    <small class="score-disclaimer">${esc(r.limitations)}</small>
  `;

  document.querySelector('#dimensions').innerHTML = r.dimensions
    .map(
      (d, idx) => `
      <article class="dimension">
        <div class="dim-icon">${['◉', '◇', '✧'][idx] || '✧'}</div>
        <h3>${esc(d.title)}</h3>
        <p>本次照片观察 · 主观参考</p>
        ${d.metrics
          .map(
            (m) => `
          <div class="metric">
            <div class="metric-head"><span>${esc(m.name)}</span><b>${m.score === null ? '不评分' : m.score.toFixed(1)}</b></div>
            ${m.score === null ? '' : `<div class="bar"><span style="width:${m.score * 10}%"></span></div>`}
            <small>${esc(m.note)}</small>
          </div>`
          )
          .join('')}
      </article>`
    )
    .join('');

  // 生成雷达图数据（兼容空分项）
  const dimAvgs = r.dimensions.map((d) => ({
    label: d.title.replace(/分析$/, '').slice(0, 4),
    value: calcDimAverage(d.metrics.map((m) => m.score)),
  }));
  const radarAxes = [
    ...dimAvgs,
    { label: '协调', value: r.score === null ? 7.8 : r.score },
    { label: '质感', value: dimAvgs[2]?.value ?? 7.8 },
    { label: '轮廓', value: dimAvgs[1]?.value ?? 7.8 },
  ];
  renderRadarChart(radarAxes);

  document.querySelector('#insightGrid').innerHTML = r.insights
    .map(
      (d) => `
      <details class="insight" open>
        <summary><div><span>✧</span>${esc(d.title)}</div></summary>
        <p>${esc(d.observation)}</p>
        <div class="tip">${esc(d.tip)}</div>
      </details>`
    )
    .join('');

  document.querySelector('#insightsSub').textContent = '基于本次照片的具体观察';
  const typeEl = document.querySelector('.type-section');
  typeEl.querySelector('.section-kicker').textContent = '04 / 本次风格画像';
  typeEl.querySelector('h2').textContent = r.style;
  typeEl.querySelector('p').textContent = r.summary;
  typeEl.querySelector('.type-tags').innerHTML = r.tags.map((t) => `<span>${esc(t)}</span>`).join('');

  r.advice.forEach((group, idx) => {
    advice[idx] = group.map((item) => [esc(item.title), esc(item.body)]);
  });
  renderAdvice(0);

  activeReportSnapshot = {
    mode: 'AI 照片美学分析',
    score: r.score,
    headline: r.headline,
    style: r.style,
    summary: r.summary,
    tags: r.tags,
    dimensions: r.dimensions.map((d) => ({
      title: d.title,
      score: Number(calcDimAverage(d.metrics.map((m) => m.score)).toFixed(1)),
    })),
    tip: r.advice?.[0]?.[0] ? `${r.advice[0][0].title}：${r.advice[0][0].body}` : '',
  };

  printBtn.disabled = false;
  exportBtn.disabled = false;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelector('#report').scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth' });
}

function startProgressTicker() {
  const stages = [
    [22, '1/3 · 正在加密上传预处理后的照片…'],
    [54, '2/3 · 正在观察五官、骨相与整体光影结构…'],
    [82, '3/3 · 正在生成专属美学报告与日常灵感…'],
  ];
  let idx = 0;
  progressWrap.hidden = false;
  progressFill.style.width = `${stages[0][0]}%`;
  progressStage.textContent = stages[0][1];

  progressTimer = window.setInterval(() => {
    idx = Math.min(stages.length - 1, idx + 1);
    progressFill.style.width = `${stages[idx][0]}%`;
    progressStage.textContent = stages[idx][1];
  }, 4200);
}

function stopProgressTicker() {
  if (progressTimer) {
    window.clearInterval(progressTimer);
    progressTimer = null;
  }
  progressWrap.hidden = true;
}

cancelAnalyzeBtn.addEventListener('click', () => {
  if (activeController) {
    activeController.abort();
  }
});


const deepseekKeyInput = document.querySelector('#deepseekKey');
const deepseekKeyStatus = document.querySelector('#key-status');
const clearDeepseekKey = document.querySelector('#clearKey');
const deepseekKeyPattern = /^sk-[A-Za-z0-9_-]{9,197}$/;
function clearKey() {
  deepseekKeyInput.value = '';
  deepseekKeyStatus.textContent = '';
  deepseekKeyInput.removeAttribute('aria-invalid');
}
clearDeepseekKey.addEventListener('click', () => {
  clearKey();
  deepseekKeyStatus.textContent = '已清除密钥。';
  deepseekKeyInput.focus();
});
deepseekKeyInput.addEventListener('input', () => {
  deepseekKeyStatus.textContent = '';
  deepseekKeyInput.removeAttribute('aria-invalid');
});
window.addEventListener('pagehide', clearKey);
buttonEl.addEventListener('click', async () => {
  if (busy) return;
  const key = deepseekKeyInput.value.trim();
  if (!deepseekKeyPattern.test(key)) {
    deepseekKeyStatus.textContent = '请输入以 sk- 开头的 DeepSeek API Key。';
    deepseekKeyInput.setAttribute('aria-invalid', 'true');
    deepseekKeyInput.focus();
    return;
  }

  if (!encodedImage) {
    message('请先选择一张清晰的单人照片。', true);
    return;
  }
  if (!consentEl.checked) {
    message('请先勾选同意将照片发送给 DeepSeek 分析。', true);
    consentEl.focus();
    return;
  }

  busy = true;
  buttonEl.disabled = true;
  photoInput.disabled = true;
  consentEl.disabled = true;
  deepseekKeyInput.disabled = clearDeepseekKey.disabled = true;
  buttonEl.textContent = '正在分析，请稍候…';
  resetReport();
  startProgressTicker();
  message('正在发送照片并生成报告，通常需要几十秒，请保持页面打开。');

  activeController = new AbortController();
  const timer = window.setTimeout(() => activeController.abort(), 100000);

  try {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify({ image: encodedImage, consent: true }),
      signal: activeController.signal,
    });

    let data;
    try {
      data = await res.json();
    } catch {
      throw new Error('分析接口暂时不可用，请刷新页面后重试。');
    }
    if (!res.ok || !data.valid) {
      throw new Error(data.error || data.message || '分析失败，请重试。');
    }

    displayReport(data);
    message('分析完成。报告来自你本次提交的照片；刷新页面后不会保留。');
  } catch (err) {
    message(err.name === 'AbortError' ? '分析已取消或超时，请稍后重试。' : err.message, true);
  } finally {
    window.clearTimeout(timer);
    stopProgressTicker();
    activeController = null;
    busy = false;
    buttonEl.disabled = false;
    photoInput.disabled = false;
    consentEl.disabled = false;
    deepseekKeyInput.disabled = clearDeepseekKey.disabled = false;
    buttonEl.textContent = '重新分析照片 ↗';
  }
});

clearBtn.addEventListener('click', () => {
  if (busy) {
    message('请等待分析结束后清除。');
    return;
  }
  selection++;
  encodedImage = '';
  if (imageUrl) {
    URL.revokeObjectURL(imageUrl);
    imageUrl = null;
  }
  photoInput.value = '';
  document.querySelector('#preview').removeAttribute('src');
  document.querySelector('#preview').hidden = true;
  document.querySelector('#uploadIcon').hidden = false;
  document.querySelector('#fileLabel').textContent = '点击选择，或拖拽照片到这里';
  document.querySelector('#fileSubLabel').textContent = 'JPG、PNG、WebP · 最大 10 MB · 本地压缩后分析';
  consentEl.checked = false;
  resetReport();
  buttonEl.textContent = '开始 AI 分析 ↗';
  message('照片与报告已从当前页面清除。');
});
