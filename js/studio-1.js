/* ─────────────────────────────────────────────
   Helpers
───────────────────────────────────────────── */
function goBack() {
    if (document.referrer && document.referrer.includes(location.host)) history.back();
    else location.href = 'index.html';
}
if (localStorage.getItem('theme') === 'light') document.body.classList.add('light-theme');

function showNotif(msg, type = 'success') {
    const el = document.getElementById('notif');
    const icon = el.querySelector('i');
    document.getElementById('notifText').textContent = msg;
    el.className = `notif ${type} show`;
    icon.className = type === 'success' ? 'fas fa-check-circle'
                   : type === 'warning' ? 'fas fa-exclamation-triangle'
                   : 'fas fa-exclamation-circle';
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 4000);
}

function setProgress(label, sub, pct) {
    document.getElementById('progressLabel').textContent = label;
    document.getElementById('progressSub').textContent = sub;
    document.getElementById('progressBar').style.width = pct + '%';
}

/* ─────────────────────────────────────────────
   Emoji styler — identical to feed
───────────────────────────────────────────── */
const EMOJI_MAP = {
    '🔍': 'emo-magnify',   '❗': 'emo-urgent',    '📌': 'emo-pinned',
    '🔥': 'emo-fire',      '💎': 'emo-diamond',   '🟡': 'emo-yellow',
    '🔵': 'emo-blue',      '🟢': 'emo-green',     '🟣': 'emo-purple',
    '🔴': 'emo-red',       '⚫': 'emo-dark',      '🧠': 'emo-brain',
    '📖': 'emo-book',      '💡': 'emo-idea',      '🎯': 'emo-target',
    '🧩': 'emo-puzzle',    '🏷️': 'emo-tag',      '🔬': 'emo-micro',
    '⚠️': 'emo-warning',  '✅': 'emo-check',     '❌': 'emo-cross',
    '⏳': 'emo-hourglass', '🔒': 'emo-lock',      '🔓': 'emo-unlock',
    '⚡': 'emo-lightning', '🌊': 'emo-wave',      '🌀': 'emo-spin',
    '💫': 'emo-float',     '🚀': 'emo-rocket',    '🎬': 'emo-cinematic',
    '🌟': 'emo-star',      '✨': 'emo-sparkle',   '🌈': 'emo-rainbow',
    '👑': 'emo-crown',     '🪄': 'emo-magic',     '❤️': 'emo-heart',
    '😄': 'emo-happy',     '😌': 'emo-calm',      '😮': 'emo-surprised',
    '😎': 'emo-cool',      '🤖': 'emo-robot',     '🧪': 'emo-science',
    '🏛️': 'emo-temple',   '🌍': 'emo-earth',     '💰': 'emo-money',
    '⚖️': 'emo-balance',  '📡': 'emo-signal',    '🎵': 'emo-music',
    '🧊': 'emo-ice',       '🔊': 'emo-sound',
};

function buildEmojiPattern() {
    const keys = Object.keys(EMOJI_MAP).sort((a, b) => b.length - a.length);
    const escaped = keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    return new RegExp(`(${escaped})([\\s\\S]*?)\\1`, 'gu');
}

function escHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderEmojiText(text) {
    const re = buildEmojiPattern();
    let result = '', lastIndex = 0, match;
    while ((match = re.exec(text)) !== null) {
        result += escHtml(text.slice(lastIndex, match.index));
        const cls = EMOJI_MAP[match[1]];
        result += `<span class="${cls}">${renderEmojiText(match[2])}</span>`;
        lastIndex = re.lastIndex;
    }
    result += escHtml(text.slice(lastIndex));
    return result;
}

/* ─────────────────────────────────────────────
   Parser
───────────────────────────────────────────── */
function parseInput(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    const chunks = trimmed.split('::');
    const results = [];
    for (const chunk of chunks) {
        const c = chunk.trim();
        if (!c) continue;
        const mcqMatch = c.match(/^mcqart\d+:([\s\S]+)$/i);
        if (mcqMatch) {
            const rest = mcqMatch[1];
            const firstColon = rest.indexOf(':');
            if (firstColon === -1) continue;
            const question = rest.slice(0, firstColon).trim();
            const optStr   = rest.slice(firstColon + 1).trim();
            const rawOpts  = optStr.split('@').map(o => o.trim()).filter(Boolean);
            if (!question || rawOpts.length === 0) continue;
            const options = rawOpts.map(o => {
                const isRight = o.includes('{right}');
                return { label: o.replace('{right}', '').trim(), correct: isRight };
            });
            if (!options.some(o => o.correct)) options[0].correct = true;
            results.push({ type: 'mcq', question, options, media: [] });
            continue;
        }
        const artMatch = c.match(/^art\d+:([\s\S]+)$/i);
        if (artMatch) {
            const rest = artMatch[1];
            const firstColon = rest.indexOf(':');
            if (firstColon === -1) continue;
            const title   = rest.slice(0, firstColon).trim();
            const content = rest.slice(firstColon + 1).trim();
            if (!title && !content) continue;
            results.push({ type: 'article', title: title || '(no title)', content: content || '(no content)', media: [] });
        }
    }
    return results;
}

/* ─────────────────────────────────────────────
   Live state
───────────────────────────────────────────── */
let _parsedItems = [];

function onInput() {
    const parsed = parseInput(document.getElementById('batchInput').value);
    const artN = parsed.filter(p => p.type === 'article').length;
    const mcqN = parsed.filter(p => p.type === 'mcq').length;
    document.getElementById('artCount').textContent = artN;
    document.getElementById('mcqCount').textContent = mcqN;
    const hasAny = parsed.length > 0;
    document.getElementById('previewBtn').disabled        = !hasAny;
    document.getElementById('publishBtn').disabled        = !hasAny;
    document.getElementById('libraryBtn').disabled        = !hasAny;
    document.getElementById('previewPublishBtn').disabled = !hasAny;
}

/* ─────────────────────────────────────────────
   YouTube helpers
───────────────────────────────────────────── */
function extractYtId(url) {
    const m = url.match(/(?:youtu\.be\/|v=|\/v\/|embed\/|shorts\/)([A-Za-z0-9_\-]{11})/);
    return m ? m[1] : null;
}

/* ─────────────────────────────────────────────
   Render preview cards
───────────────────────────────────────────── */
function renderPreview() {
    const list = document.getElementById('previewList');
    list.innerHTML = '';

    _parsedItems.forEach((item, idx) => {
        const card = document.createElement('div');

        if (item.type === 'article') {
            card.className = 'preview-card';
            // Title and content excerpt both go through the emoji renderer
            const renderedTitle   = renderEmojiText(item.title);
            const excerpt         = item.content.slice(0, 200) + (item.content.length > 200 ? '…' : '');
            const renderedExcerpt = renderEmojiText(excerpt);

            card.innerHTML = `
                <div class="preview-card-badge badge-art-sm">ARTICLE</div>
                <div class="preview-card-title">${renderedTitle}</div>
                <div class="preview-card-body">${renderedExcerpt}</div>
                <div class="card-media-section">
                    <div class="media-items-list" id="mediaList_${idx}"></div>
                    <div class="media-toolbar">
                        <label class="media-tool-btn">
                            <i class="fas fa-image"></i> Image
                            <input type="file" accept="image/*" style="display:none"
                                onchange="handleImageAttach(event,${idx})">
                        </label>
                        <label class="media-tool-btn">
                            <i class="fas fa-microphone"></i> Audio
                            <input type="file" accept="audio/*" style="display:none"
                                onchange="handleAudioAttach(event,${idx})">
                        </label>
                        <button class="media-tool-btn" onclick="toggleYtInput(${idx})">
                            <i class="fab fa-youtube"></i> YouTube
                        </button>
                    </div>
                    <div id="ytInputRow_${idx}" style="display:none">
                        <div class="yt-input-row">
                            <input class="yt-url-input" id="ytUrl_${idx}" placeholder="Paste YouTube URL…">
                            <button class="yt-add-btn" onclick="handleYtAttach(${idx})">Add</button>
                            <button class="yt-cancel-btn" onclick="toggleYtInput(${idx})"><i class="fas fa-times"></i></button>
                        </div>
                    </div>
                </div>`;
        } else {
            // MCQ — question and options through emoji renderer
            card.className = 'preview-card mcq-card';
            const optsHTML = item.options.map(o => `
                <div class="mcq-option ${o.correct ? 'correct' : ''}">
                    <span class="opt-icon">${o.correct ? '✓' : '○'}</span>
                    ${renderEmojiText(o.label)}
                </div>`).join('');
            card.innerHTML = `
                <div class="preview-card-badge badge-mcq-sm">MCQ</div>
                <div class="preview-card-title">❔ ${renderEmojiText(item.question)}</div>
                <div class="mcq-options">${optsHTML}</div>`;
        }

        list.appendChild(card);

        if (item.type === 'article') {
            item.media.forEach((m, mIdx) => renderMediaRow(idx, mIdx, m));
        }
    });
}

/* ─────────────────────────────────────────────
   Media rows
───────────────────────────────────────────── */
function renderMediaRow(cardIdx, mediaIdx, m) {
    const listEl = document.getElementById(`mediaList_${cardIdx}`);
    if (!listEl) return;

    const row = document.createElement('div');
    row.className = 'media-item-row';
    row.id = `mediaRow_${cardIdx}_${mediaIdx}`;

    let iconClass, iconHtml, previewHtml;
    if (m.type === 'image') {
        iconClass   = 'img-icon';
        iconHtml    = '<i class="fas fa-image"></i>';
        previewHtml = `<img class="media-item-preview" src="${m.dataUrl}" alt="">`;
    } else if (m.type === 'audio') {
        iconClass   = 'aud-icon';
        iconHtml    = '<i class="fas fa-music"></i>';
        previewHtml = `<div class="media-item-icon aud-icon" style="width:36px;height:36px;flex-shrink:0"><i class="fas fa-music"></i></div>`;
    } else if (m.type === 'youtube') {
        iconClass   = 'yt-icon';
        iconHtml    = '<i class="fab fa-youtube"></i>';
        previewHtml = `<img class="yt-thumb" src="https://img.youtube.com/vi/${m.ytId}/mqdefault.jpg" alt="">`;
    }

    row.innerHTML = `
        <div class="media-item-icon ${iconClass}">${iconHtml}</div>
        <div class="media-item-info">
            <div class="media-item-name">${escHtml(m.name)}</div>
            <input class="media-item-caption-input" placeholder="Caption (optional)"
                value="${escHtml(m.caption || '')}"
                oninput="updateCaption(${cardIdx},${mediaIdx},this.value)">
        </div>
        ${previewHtml}
        <button class="media-item-remove" onclick="removeMedia(${cardIdx},${mediaIdx})">
            <i class="fas fa-times"></i>
        </button>`;

    listEl.appendChild(row);
}

/* ─────────────────────────────────────────────
   Media attach handlers
───────────────────────────────────────────── */
function handleImageAttach(event, cardIdx) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
        const m = { type: 'image', name: file.name, dataUrl: e.target.result, src: e.target.result, caption: '', file };
        const mIdx = _parsedItems[cardIdx].media.length;
        _parsedItems[cardIdx].media.push(m);
        renderMediaRow(cardIdx, mIdx, m);
    };
    reader.readAsDataURL(file);
    event.target.value = '';
}

function handleAudioAttach(event, cardIdx) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
        const m = { type: 'audio', name: file.name, dataUrl: e.target.result, src: e.target.result, caption: '', file };
        const mIdx = _parsedItems[cardIdx].media.length;
        _parsedItems[cardIdx].media.push(m);
        renderMediaRow(cardIdx, mIdx, m);
    };
    reader.readAsDataURL(file);
    event.target.value = '';
}

function toggleYtInput(cardIdx) {
    const row = document.getElementById(`ytInputRow_${cardIdx}`);
    const isHidden = row.style.display === 'none';
    row.style.display = isHidden ? 'block' : 'none';
    if (isHidden) document.getElementById(`ytUrl_${cardIdx}`)?.focus();
}

function handleYtAttach(cardIdx) {
    const urlInput = document.getElementById(`ytUrl_${cardIdx}`);
    const url = urlInput?.value.trim();
    if (!url) return;
    const ytId = extractYtId(url);
    if (!ytId) { showNotif('Invalid YouTube URL', 'warning'); return; }

    // ── KEY FIX: store the embed URL, not the watch URL ──
    const embedUrl = `https://www.youtube.com/embed/${ytId}`;
    const m = { type: 'youtube', name: `YouTube: ${ytId}`, ytId, url: embedUrl, caption: '' };
    const mIdx = _parsedItems[cardIdx].media.length;
    _parsedItems[cardIdx].media.push(m);
    renderMediaRow(cardIdx, mIdx, m);
    urlInput.value = '';
    toggleYtInput(cardIdx);
}

function removeMedia(cardIdx, mediaIdx) {
    _parsedItems[cardIdx].media.splice(mediaIdx, 1);
    const listEl = document.getElementById(`mediaList_${cardIdx}`);
    if (!listEl) return;
    listEl.innerHTML = '';
    _parsedItems[cardIdx].media.forEach((m, mIdx) => renderMediaRow(cardIdx, mIdx, m));
}

function updateCaption(cardIdx, mediaIdx, val) {
    if (_parsedItems[cardIdx]?.media[mediaIdx]) {
        _parsedItems[cardIdx].media[mediaIdx].caption = val;
    }
}

/* ─────────────────────────────────────────────
   Preview open/close
───────────────────────────────────────────── */
function openPreview() {
    const parsed = parseInput(document.getElementById('batchInput').value);
    if (!parsed.length) { showNotif('No valid articles found', 'warning'); return; }

    // Merge fresh parse with existing _parsedItems, preserving media attachments
    _parsedItems = parsed.map(newItem => {
        const existing = _parsedItems.find(old =>
            old.type === newItem.type &&
            (newItem.type === 'article' ? old.title === newItem.title : old.question === newItem.question)
        );
        return { ...newItem, media: existing ? existing.media : [] };
    });

    const artN = _parsedItems.filter(p => p.type === 'article').length;
    const mcqN = _parsedItems.filter(p => p.type === 'mcq').length;
    document.getElementById('pillArt').textContent = artN + ' art';
    document.getElementById('pillMcq').textContent = mcqN + ' mcq';

    renderPreview();
    document.getElementById('previewOverlay').classList.add('show');
}

function closePreview() {
    document.getElementById('previewOverlay').classList.remove('show');
}
document.getElementById('previewOverlay').addEventListener('click', function(e) {
    if (e.target === this) closePreview();
});

/* ─────────────────────────────────────────────
   Library sheet
───────────────────────────────────────────── */
function openLibrarySheet() {
    const parsed = parseInput(document.getElementById('batchInput').value);
    if (!parsed.length) { showNotif('No valid items found', 'warning'); return; }
    document.getElementById('libraryOverlay').classList.add('show');
}
function closeLibrarySheet() {
    document.getElementById('libraryOverlay').classList.remove('show');
}
document.getElementById('libraryOverlay').addEventListener('click', function(e) {
    if (e.target === this) closeLibrarySheet();
});

/* ─────────────────────────────────────────────
   Publish helpers
───────────────────────────────────────────── */
function lockUI() {
    ['publishBtn','previewBtn','libraryBtn','previewPublishBtn','libPublishBtn'].forEach(id => {
        const el = document.getElementById(id); if (el) el.disabled = true;
    });
    document.getElementById('progressOverlay').classList.add('show');
}

function unlockUI() {
    ['publishBtn','previewBtn','libraryBtn','previewPublishBtn','libPublishBtn'].forEach(id => {
        const el = document.getElementById(id); if (el) el.disabled = false;
    });
    document.getElementById('progressOverlay').classList.remove('show');
    onInput();
}

function clearInput() {
    document.getElementById('batchInput').value = '';
    document.getElementById('artCount').textContent = '0';
    document.getElementById('mcqCount').textContent = '0';
    _parsedItems = [];
    ['publishBtn','previewBtn','libraryBtn','previewPublishBtn'].forEach(id => {
        const el = document.getElementById(id); if (el) el.disabled = true;
    });
}

// Always merges fresh text parse with media from _parsedItems
function getItemsToPublish() {
    const fresh = parseInput(document.getElementById('batchInput').value);
    if (!_parsedItems.length) return fresh;
    return fresh.map(newItem => {
        const existing = _parsedItems.find(old =>
            old.type === newItem.type &&
            (newItem.type === 'article' ? old.title === newItem.title : old.question === newItem.question)
        );
        return { ...newItem, media: existing ? existing.media : [] };
    });
}

/* Stubs replaced by module */
window.publishAll = function() { showNotif('Auth not ready yet, try again in a second', 'warning'); };
window.publishWithLibrary = function() { showNotif('Auth not ready yet, try again in a second', 'warning'); };
