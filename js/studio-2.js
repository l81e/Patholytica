import { initializeApp }               from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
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

const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);

const supabase = window.supabase.createClient(
    "https://vduqewqyvszfquntmark.supabase.co",
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZkdXFld3F5dnN6ZnF1bnRtYXJrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk2MTg3MjgsImV4cCI6MjA4NTE5NDcyOH0.V2JellFmUGgYhKfW-D4CBdcBHyPztOlcgLCBdhnXj7c"
);

let currentUser     = null;
let currentUserData = null;

onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUser = user;
        let { data: userData, error } = await supabase
            .from('users').select('*').eq('firebase_uid', user.uid).single();
        if (error && error.code !== 'PGRST116') { console.error(error); return; }
        if (!userData) {
            let { data: byEmail } = await supabase.from('users').select('*').eq('email', user.email).single();
            if (byEmail) {
                await supabase.from('users').update({ firebase_uid: user.uid }).eq('email', user.email);
                userData = { ...byEmail, firebase_uid: user.uid };
            } else {
                const { data: newU } = await supabase.from('users').insert([{
                    firebase_uid: user.uid, email: user.email,
                    full_name: user.displayName || user.email?.split('@')[0],
                    username: user.email?.split('@')[0] || 'user'
                }]).select('*').single();
                userData = newU;
            }
        }
        currentUserData = userData;
    } else {
        location.href = 'login.html';
    }
});

/* ── Insert articles + media ── */
async function doPublishItems(items, supabase, currentUser) {
    const results = { ok: 0, fail: 0, ids: [] };

    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const pct  = Math.round(((i + 1) / items.length) * 80);

        if (item.type === 'article') {
            setProgress(
                `Publishing ${i + 1} of ${items.length}`,
                `"${item.title.slice(0,36)}${item.title.length > 36 ? '…' : ''}"`,
                pct
            );
            try {
                const { data: inserted, error: insErr } = await supabase
                    .from('articles')
                    .insert([{ title: item.title, content: item.content, firebase_user_id: currentUser.uid, views: 0, likes: 0 }])
                    .select().single();
                if (insErr) throw insErr;
                results.ok++;
                results.ids.push(inserted.id);

                // Insert media rows — url is already the correct embed URL for YouTube
                if (item.media && item.media.length > 0) {
                    const mediaInserts = item.media.map((m, order) => ({
                        article_id:    inserted.id,
                        type:          m.type,          // 'image' | 'audio' | 'youtube'
                        url:           m.src || m.url,  // dataUrl for image/audio, embedUrl for youtube
                        caption:       m.caption || null,
                        display_order: order
                    }));
                    const { error: mediaErr } = await supabase.from('media').insert(mediaInserts);
                    if (mediaErr) console.error('Media insert error:', mediaErr);
                }
            } catch (err) { console.error(err); results.fail++; }

        } else {
            // MCQ
            setProgress(
                `Publishing ${i + 1} of ${items.length}`,
                `"${item.question.slice(0,36)}${item.question.length > 36 ? '…' : ''}"`,
                pct
            );
            try {
                const contentLines = item.options.map(o => o.correct ? `✅${o.label}` : o.label).join('\n');
                const fullContent  = `❔${item.question}\n${contentLines}`;
                const { data: inserted, error: insErr } = await supabase
                    .from('articles')
                    .insert([{ title: item.question, content: fullContent, firebase_user_id: currentUser.uid, views: 0, likes: 0 }])
                    .select().single();
                if (insErr) throw insErr;
                results.ok++;
                results.ids.push(inserted.id);
            } catch (err) { console.error(err); results.fail++; }
        }
    }
    return results;
}

/* ── Publish all (no library) ── */
window.publishAll = async function() {
    if (!currentUser) { showNotif('Please log in first', 'error'); return; }
    const items = getItemsToPublish();
    if (!items.length) { showNotif('No valid items found', 'warning'); return; }

    lockUI();
    const results = await doPublishItems(items, supabase, currentUser);
    setProgress('Done!', '', 100);
    await new Promise(r => setTimeout(r, 600));
    unlockUI();

    if (results.fail === 0) {
        showNotif(`${results.ok} item${results.ok !== 1 ? 's' : ''} published!`, 'success');
        clearInput();
    } else {
        showNotif(`${results.ok} published, ${results.fail} failed`, results.ok > 0 ? 'warning' : 'error');
    }
};

/* ── Publish all + create library ── */
window.publishWithLibrary = async function() {
    if (!currentUser) { showNotif('Please log in first', 'error'); return; }

    const libName = document.getElementById('libName').value.trim();
    if (!libName) { showNotif('Please enter a library name', 'warning'); return; }

    const items = getItemsToPublish();
    if (!items.length) { showNotif('No valid items found', 'warning'); return; }

    closeLibrarySheet();
    lockUI();

    const results = await doPublishItems(items, supabase, currentUser);

    if (results.ids.length === 0) {
        setProgress('Done!', '', 100);
        await new Promise(r => setTimeout(r, 500));
        unlockUI();
        showNotif('All items failed to publish', 'error');
        return;
    }

    setProgress('Creating library…', libName, 90);
    try {
        const libDesc = document.getElementById('libDesc').value.trim();
        const { data: library, error: libErr } = await supabase
            .from('playlists')
            .insert([{ name: libName, description: libDesc || null, user_id: currentUserData.user_id }])
            .select().single();
        if (libErr) throw libErr;

        setProgress('Adding to library…', `${results.ids.length} items`, 95);
        const playlistItems = results.ids.map(article_id => ({ playlist_id: library.id, article_id }));
        const { error: itemsErr } = await supabase.from('playlist_items').insert(playlistItems);
        if (itemsErr) throw itemsErr;

        setProgress('Done!', '', 100);
        await new Promise(r => setTimeout(r, 600));
        unlockUI();

        const failNote = results.fail > 0 ? `, ${results.fail} failed` : '';
        showNotif(`${results.ok} items published & added to "${libName}"${failNote}`, results.fail > 0 ? 'warning' : 'success');
        clearInput();
        document.getElementById('libName').value = '';
        document.getElementById('libDesc').value = '';

    } catch (err) {
        console.error('Library creation error:', err);
        setProgress('Done!', '', 100);
        await new Promise(r => setTimeout(r, 500));
        unlockUI();
        showNotif(`${results.ok} items published but library failed: ${err.message}`, 'warning');
    }
};
