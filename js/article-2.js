        import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
        import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

        const firebaseConfig = {
            apiKey: "AIzaSyBs6V0yY14cuLBXB1nciZ-X0eyAiodC-Ak",
            authDomain: "patholytica.firebaseapp.com",
            databaseURL: "https://patholytica-default-rtdb.europe-west1.firebasedatabase.app",
            projectId: "patholytica",
            storageBucket: "patholytica.firebasestorage.app",
            messagingSenderId: "738430635282",
            appId: "1:738430635282:web:8451ef380447c7611137cb"
        };

        const app = initializeApp(firebaseConfig);
        const auth = getAuth(app);

        const supabase = window.supabase.createClient(
            "https://ltxgafwywkdcxdlobcah.supabase.co",
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0eGdhZnd5d2tkY3hkbG9iY2FoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5MjU3NzUsImV4cCI6MjEwMDUwMTc3NX0.CR-FvlL1HODWjsD7VrZkWQvg_pEasIhPQBXbSHbbNoE"

        );

        let currentUser = null;
        let currentFirebaseUser = null;
        let currentArticle = null;
        let viewTimer = null;
        let hasIncrementedView = false;
        let hasLiked = false;
        let likeInFlight = false;

        async function ensureSupabaseAuth() {
            if (!currentFirebaseUser) return false;
            try {
                const { error } = await supabase.rpc('set_current_user', { uid: currentFirebaseUser.uid });
                if (error) { console.error('[RLS] set_current_user error:', error); return false; }
                return true;
            } catch (e) { console.error('[RLS] set_current_user exception:', e); return false; }
        }

        async function getCurrentUser() {
            try {
                const firebaseUser = auth.currentUser;
                if (!firebaseUser) return null;
                
                const { data: userData, error } = await supabase
                    .from('users')
                    .select('user_id:id, firebase_uid, username, full_name, pfp')
                    .eq('firebase_uid', firebaseUser.uid)
                    .single();
                
                if (error) {
                    console.error('Error fetching user from Supabase:', error);
                    return null;
                }
                
                return userData;
            } catch (error) {
                console.error('Error getting current user:', error);
                return null;
            }
        }

        onAuthStateChanged(auth, async (user) => {
            currentFirebaseUser = user;
            if (user) {
                await ensureSupabaseAuth();
                currentUser = await getCurrentUser();
                if (currentArticle) {
                    await refreshLikeState(currentArticle.id);
                }
            } else {
                currentUser = null;
            }
        });

        function getArticleId() {
            const urlParams = new URLSearchParams(window.location.search);
            return urlParams.get('id');
        }

        function startViewTimer(articleId) {
            if (hasIncrementedView) return;
            viewTimer = setTimeout(async () => {
                await incrementView(articleId);
            }, 5000);
        }

        function clearViewTimer() {
            if (viewTimer) {
                clearTimeout(viewTimer);
                viewTimer = null;
            }
        }

        async function incrementView(articleId) {
    if (hasIncrementedView) return;
    try {
        hasIncrementedView = true;
        const { data: nv, error } = await supabase.rpc('increment_views', { p_article_id: parseInt(articleId) });
        if (error) throw error;
        if (currentArticle) {
            currentArticle.views = nv;
            setViewCount(nv);
        }
        if (currentUser) {
            supabase.rpc('record_article_interaction', { p_user_id: currentUser.user_id, p_article_id: parseInt(articleId), p_interaction_type: 'view' }).then(({ error }) => { if (error) console.error('[record_article_interaction view]', error); });
        }
    } catch (error) {
        console.error('Error incrementing view:', error);
        hasIncrementedView = false;
    }
}

        // ── LIKE / SHARE ──
        // Mirrors the pattern already used for view tracking: an RPC call
        // plus a record_article_interaction row. `toggle_like` is expected
        // to flip the current user's like on this article and return the
        // article's new total like count — same call shape as
        // increment_views. This RPC needs to exist server-side; nothing
        // here can create it.
        function setLikeButtonState(active) {
            document.querySelectorAll('.icon-action-btn[id^="likeBtn"]').forEach(btn => {
                btn.classList.toggle('like-active', active);
                btn.setAttribute('aria-pressed', active ? 'true' : 'false');
                const icon = btn.querySelector('i');
                if (icon) icon.className = active ? 'fas fa-heart' : 'far fa-heart';
            });
        }

        function setLikeCount(n) {
            const formatted = formatNumber(n || 0);
            const heroEl = document.getElementById('likeCountHero');
            const plainEl = document.getElementById('likeCountStat');
            if (heroEl) heroEl.textContent = formatted;
            if (plainEl) plainEl.textContent = formatted;
        }

        function setViewCount(n) {
            const formatted = formatNumber(n || 0);
            const heroEl = document.getElementById('viewCountHero');
            const plainEl = document.getElementById('viewCount');
            if (heroEl) heroEl.textContent = formatted;
            if (plainEl) plainEl.textContent = formatted;
        }

        async function refreshLikeState(articleId) {
            if (!currentUser) { hasLiked = false; setLikeButtonState(false); return; }
            try {
                const { data, error } = await supabase
                    .from('article_likes')
                    .select('article_id')
                    .eq('article_id', articleId)
                    .eq('user_id', currentUser.user_id)
                    .maybeSingle();
                if (error) { console.error('[refreshLikeState]', error); return; }
                hasLiked = !!data;
                setLikeButtonState(hasLiked);
            } catch (e) {
                console.error('[refreshLikeState] exception', e);
            }
        }

        async function handleLikeClick() {
            if (likeInFlight || !currentArticle) return;
            if (!currentUser) {
                showShareToast('Sign in to like articles');
                return;
            }
            likeInFlight = true;

            // Optimistic update first, matching the responsiveness of the
            // mockup's tappable heart icon.
            const prevLiked = hasLiked;
            const prevCount = currentArticle.likes || 0;
            hasLiked = !prevLiked;
            setLikeButtonState(hasLiked);
            setLikeCount(prevCount + (hasLiked ? 1 : -1));

            try {
                const { data: newCount, error } = await supabase.rpc('toggle_like', {
                    p_article_id: parseInt(currentArticle.id),
                    p_user_id: currentUser.user_id
                });
                if (error) throw error;
                currentArticle.likes = newCount;
                setLikeCount(newCount);
                supabase.rpc('record_article_interaction', {
                    p_user_id: currentUser.user_id,
                    p_article_id: parseInt(currentArticle.id),
                    p_interaction_type: hasLiked ? 'like' : 'unlike'
                }).then(({ error }) => { if (error) console.error('[record_article_interaction like]', error); });
            } catch (error) {
                console.error('Error toggling like:', error);
                // Roll back the optimistic update on failure.
                hasLiked = prevLiked;
                setLikeButtonState(prevLiked);
                setLikeCount(prevCount);
                showShareToast('Could not update like');
            } finally {
                likeInFlight = false;
            }
        }

        async function handleShareClick(btn) {
            const url = window.location.href;
            const title = currentArticle?.title || 'Patholytica';
            if (btn) {
                btn.classList.remove('share-pop');
                void btn.offsetWidth;
                btn.classList.add('share-pop');
            }
            if (navigator.share) {
                try {
                    await navigator.share({ title, url });
                } catch (e) {
                    // User cancelled the native share sheet — no toast needed.
                    if (e && e.name === 'AbortError') return;
                    console.error('Error sharing:', e);
                }
            } else if (navigator.clipboard && navigator.clipboard.writeText) {
                try {
                    await navigator.clipboard.writeText(url);
                    showShareToast('Link copied');
                } catch (e) {
                    console.error('Error copying link:', e);
                    showShareToast('Could not copy link');
                }
            } else {
                showShareToast('Copy this link: ' + url);
            }

            if (currentUser && currentArticle) {
                supabase.rpc('record_article_interaction', {
                    p_user_id: currentUser.user_id,
                    p_article_id: parseInt(currentArticle.id),
                    p_interaction_type: 'share'
                }).then(({ error }) => { if (error) console.error('[record_article_interaction share]', error); });
            }
        }

        function initLikeShareButtons() {
            ['likeBtn', 'likeBtnPlain'].forEach(id => {
                const btn = document.getElementById(id);
                if (btn) btn.addEventListener('click', handleLikeClick);
            });
            ['shareBtn', 'shareBtnPlain'].forEach(id => {
                const btn = document.getElementById(id);
                if (btn) btn.addEventListener('click', () => handleShareClick(btn));
            });
        }

        function formatNumber(num) {
            if (num >= 1000000) {
                return (num / 1000000).toFixed(1) + 'M';
            }
            if (num >= 1000) {
                return (num / 1000).toFixed(1) + 'K';
            }
            return num.toString();
        }

        async function loadSuggestedArticles(firebaseUserId, currentArticleId) {
            try {
                const { data: articles, error } = await supabase
                    .from('articles')
                    .select('id, title, created_at, views, likes, media(url)')
                    .eq('firebase_user_id', firebaseUserId)
                    .neq('id', currentArticleId)
                    .order('created_at', { ascending: false })
                    .limit(3);

                if (error) throw error;

                if (articles && articles.length > 0) {
                    const suggestedSection = document.getElementById('suggestedArticles');
                    const suggestedList = document.getElementById('suggestedArticlesList');
                    
                    suggestedList.innerHTML = articles.map(article => {
                        const timeAgo = formatDate(new Date(article.created_at));
                        const articleImage = article.media && article.media.length > 0 ? article.media[0].url : null;
                        
                        let thumbnailContent;
                        if (articleImage) {
                            thumbnailContent = `<img src="${articleImage}" alt="${article.title || 'Article'}">`;
                        } else {
                            thumbnailContent = `<i class="fas fa-file-alt"></i>`;
                        }
                        
                        return `
                            <div class="suggested-article" onclick="window.location.href='article.html?id=${article.id}'">
                                <div class="suggested-thumbnail">
                                    ${thumbnailContent}
                                </div>
                                <div class="suggested-info">
                                    <div class="suggested-title">${article.title || 'Untitled'}</div>
                                    <div class="suggested-meta">
                                        <div class="suggested-meta-item">
                                            <i class="fas fa-eye"></i>
                                            <span>${formatNumber(article.views || 0)}</span>
                                        </div>
                                        <div class="suggested-meta-item">
                                            <i class="fas fa-heart"></i>
                                            <span>${formatNumber(article.likes || 0)}</span>
                                        </div>
                                        <div class="suggested-meta-item">
                                            <span>${timeAgo}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('');
                    
                    suggestedSection.style.display = 'block';
                }
            } catch (error) {
                console.error('Error loading suggested articles:', error);
            }
        }

        async function populateOGMeta(article, heroImageUrl) {
            const title = article.title || 'Patholytica';
            const desc = (article.content || '').replace(/[🔍❗📌🔥💎🟡🔵🟢🟣🔴⚫🧠📖💡🎯🧩🏷️🔬⚠️✅❌⏳🔒🔓⚡🌊🌀💫🚀🎬🌟✨🌈👑🪄❤️😄😌😮😎🤖🧪🏛️🌍💰⚖️📡🎵🧊🔊]/gu, '').slice(0, 160).trim();
            document.getElementById('ogTitle').content = title;
            document.getElementById('ogDescription').content = desc;
            document.getElementById('ogImage').content = heroImageUrl || '';
            document.getElementById('twTitle').content = title;
            document.getElementById('twDescription').content = desc;
            document.getElementById('twImage').content = heroImageUrl || '';
            document.title = `${title} — Patholytica`;
        }

        async function loadArticle() {
            const articleId = getArticleId();
            
            if (!articleId) {
                showError();
                return;
            }

            try {
                const { data: article, error: articleError } = await supabase
                    .from('articles')
                    .select('*')
                    .eq('id', articleId)
                    .single();

                if (articleError) throw articleError;
                if (!article) {
                    showError();
                    return;
                }

                currentArticle = article;

                const { data: author } = await supabase
                    .from('users')
                    .select('username, full_name, pfp')
                    .eq('firebase_uid', article.firebase_user_id)
                    .single();

                const { data: media } = await supabase
                    .from('media')
                    .select('*')
                    .eq('article_id', articleId)
                    .order('display_order', { ascending: true });

                displayArticle(article, author, media || []);
                
                await loadSuggestedArticles(article.firebase_user_id, articleId);

                startViewTimer(articleId);
                scheduleAudioLazyLoad();
                initScrollProgress();
                initCloseButton();
                initLikeShareButtons();
                if (currentUser) {
                    await refreshLikeState(articleId);
                }

            } catch (error) {
                console.error('Error loading article:', error);
                showError();
            }
        }

        window.addEventListener('beforeunload', () => {
            clearViewTimer();
        });

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                clearViewTimer();
            } else if (!hasIncrementedView && currentArticle) {
                startViewTimer(currentArticle.id);
            }
        });

        function getAvatarContent(author, pfp) {
            if (pfp) {
                return `<img src="${pfp}" alt="${author}">`;
            }
            
            let letter = 'A';
            
            if (author) {
                const atIndex = author.indexOf('@');
                if (atIndex !== -1 && author.length > atIndex + 1) {
                    letter = author.charAt(atIndex + 1).toUpperCase();
                } else {
                    letter = author.charAt(0).toUpperCase();
                }
            }
            
            return letter;
        }

        function displayArticle(article, author, media) {
            document.getElementById('loadingContainer').style.display = 'none';
            document.getElementById('articleContent').style.display = 'block';

            // ── Hero image: pull out the first image-type media item by
            // display_order and render it full-bleed at the top of the
            // page, with the title block laid on top of it (mockup-style).
            // It is excluded from the media array used by the
            // paragraph-interleaving loop below, so it never repeats
            // further down the article. When no hero image exists, the
            // .no-hero class switches over to the flat fallback header
            // inside .article-wrapper instead.
            const heroWrap = document.getElementById('heroImageWrap');
            const heroImg = document.getElementById('heroImageEl');
            const articleWrapper = document.getElementById('articleWrapper');

            const sortedMedia = [...media].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
            const heroIndex = sortedMedia.findIndex(m => m.type === 'image');
            let heroMediaItem = null;
            let remainingMedia = sortedMedia;

            if (heroIndex !== -1) {
                heroMediaItem = sortedMedia[heroIndex];
                remainingMedia = sortedMedia.filter((m, i) => i !== heroIndex);
                heroImg.src = heroMediaItem.url;
                heroImg.alt = heroMediaItem.caption || article.title || 'Article image';
                heroWrap.style.display = 'block';
                articleWrapper.classList.remove('no-hero');
            } else {
                heroWrap.style.display = 'none';
                articleWrapper.classList.add('no-hero');
            }

            populateOGMeta(article, heroMediaItem ? heroMediaItem.url : null);

            const titleText = article.title || 'Untitled';
            document.getElementById('articleTitleHero').textContent = titleText;
            document.getElementById('articleTitle').textContent = titleText;

            const authorUsername = author?.username || '';
            const authorName = authorUsername ? `@${authorUsername}` : (author?.full_name || 'Anonymous');
            const dateText = formatDate(new Date(article.created_at));
            const avatarContent = getAvatarContent(authorName, author?.pfp);

            [
                { nameId: 'authorNameHero', dateId: 'articleDateHero', avatarId: 'authorAvatarHero' },
                { nameId: 'authorName', dateId: 'articleDate', avatarId: 'authorAvatar' }
            ].forEach(({ nameId, dateId, avatarId }) => {
                const nameEl = document.getElementById(nameId);
                const dateEl = document.getElementById(dateId);
                const avatarEl = document.getElementById(avatarId);

                nameEl.textContent = authorName;
                dateEl.textContent = dateText;
                avatarEl.innerHTML = avatarContent;

                if (authorUsername) {
                    nameEl.style.cursor = 'pointer';
                    nameEl.onclick = () => openProfile(authorUsername);
                    avatarEl.style.cursor = 'pointer';
                    avatarEl.onclick = () => openProfile(authorUsername);
                }
            });

            setViewCount(article.views || 0);
            setLikeCount(article.likes || 0);

            const contentContainer = document.getElementById('articleBody');
            contentContainer.innerHTML = '';

            const paragraphs = (article.content || 'No content available').split('\n\n');
            
            paragraphs.forEach((paragraph, index) => {
                if (paragraph.trim()) {
                    const p = document.createElement('div');
                    p.className = 'content-paragraph';
                    p.innerHTML = renderEmojiText(paragraph.trim());
                    contentContainer.appendChild(p);

                    const relatedMedia = remainingMedia.filter(m => m.display_order === index);
                    relatedMedia.forEach(m => {
                        contentContainer.appendChild(createMediaElement(m));
                    });
                }
            });

            remainingMedia.filter(m => m.display_order >= paragraphs.length).forEach(m => {
                contentContainer.appendChild(createMediaElement(m));
            });
        }

        function createMediaElement(mediaItem) {
            const mediaDiv = document.createElement('div');

            if (mediaItem.type === 'image') {
                mediaDiv.className = 'media-embed';
                mediaDiv.innerHTML = `
                    <img src="${mediaItem.url}" alt="${mediaItem.caption || 'Article image'}">
                    ${mediaItem.caption ? `<div class="media-caption">${mediaItem.caption}</div>` : ''}
                `;
            } else if (mediaItem.type === 'youtube') {
                mediaDiv.className = 'media-embed yt-embed';
                mediaDiv.innerHTML = `
                    <iframe src="${mediaItem.url}" title="${mediaItem.caption || 'Video'}" allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture" allowfullscreen></iframe>
                    ${mediaItem.caption ? `<div class="media-caption">${mediaItem.caption}</div>` : ''}
                `;
            } else if (mediaItem.type === 'audio') {
                mediaDiv.className = 'media-embed';
                const audioId = 'audio-' + Math.random().toString(36).substr(2, 9);
                mediaDiv.innerHTML = `
                    <div class="custom-audio-player">
                        <button class="play-btn" onclick="toggleAudio(this, '${audioId}')">
                            <i class="fas fa-play"></i>
                        </button>
                        <div class="audio-info">
                            <div class="audio-title">${mediaItem.caption || 'Audio'}</div>
                            <div class="waveform-container" onclick="seekAudio(event, this, '${audioId}')">
                                <div class="waveform-progress"></div>
                                <div class="waveform-bars">
                                    ${Array(15).fill(0).map(() => `<div class="waveform-bar" style="height: ${Math.random() * 60 + 20}%"></div>`).join('')}
                                </div>
                            </div>
                            <div class="audio-time">
                                <span class="current-time">0:00</span>
                                <span class="duration">0:00</span>
                            </div>
                        </div>
                        <audio id="${audioId}" data-src="${mediaItem.url}" style="display: none;"></audio>
                    </div>
                    ${mediaItem.caption ? `<div class="media-caption">${mediaItem.caption}</div>` : ''}
                `;
            }

            return mediaDiv;
        }

        function formatDate(date) {
            const now = new Date();
            const diffMs = now - date;
            const diffMins = Math.floor(diffMs / 60000);
            const diffHours = Math.floor(diffMs / 3600000);
            const diffDays = Math.floor(diffMs / 86400000);

            if (diffMins < 60) return `${diffMins}m ago`;
            if (diffHours < 24) return `${diffHours}h ago`;
            if (diffDays < 7) return `${diffDays}d ago`;
            
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        }

        function showError() {
            document.getElementById('loadingContainer').style.display = 'none';
            document.getElementById('errorContainer').style.display = 'flex';
        }

        loadArticle();
    
