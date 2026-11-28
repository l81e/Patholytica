import { initializeApp }               from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig={
  apiKey:"AIzaSyBs6V0yY14cuLBXB1nciZ-X0eyAiodC-Ak",
  authDomain:"patholytica.firebaseapp.com",
  databaseURL:"https://patholytica-default-rtdb.europe-west1.firebasedatabase.app",
  projectId:"patholytica",
  storageBucket:"patholytica.firebasestorage.app",
  messagingSenderId:"738430635282",
  appId:"1:738430635282:web:8451ef380447c7611137cb"
};
const app=initializeApp(firebaseConfig);
const auth=getAuth(app);

const supabase=window.supabase.createClient(
  "https://ltxgafwywkdcxdlobcah.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0eGdhZnd5d2tkY3hkbG9iY2FoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5MjU3NzUsImV4cCI6MjEwMDUwMTc3NX0.CR-FvlL1HODWjsD7VrZkWQvg_pEasIhPQBXbSHbbNoE"
);

let currentUser=null;
let currentUserData=null;

async function ensureSupabaseAuth(){
  if(!currentUser)return false;
  try{
    const{error}=await supabase.rpc('set_current_user',{uid:currentUser.uid});
    if(error){console.error('[RLS] set_current_user error:',error);return false;}
    return true;
  }catch(e){console.error('[RLS] set_current_user exception:',e);return false;}
}

onAuthStateChanged(auth,async(user)=>{
  if(user){
    currentUser=user;
    let{data:userData,error}=await supabase.from('users').select('*').eq('firebase_uid',user.uid).single();
    if(error&&error.code!=='PGRST116'){console.error(error);return;}
    if(!userData){
      let{data:byEmail}=await supabase.from('users').select('*').eq('email',user.email).single();
      if(byEmail){
        await supabase.from('users').update({firebase_uid:user.uid}).eq('email',user.email);
        userData={...byEmail,firebase_uid:user.uid};
      } else {
        const{data:newU}=await supabase.from('users').insert([{
          firebase_uid:user.uid,email:user.email,
          full_name:user.displayName||user.email?.split('@')[0],
          username:user.email?.split('@')[0]||'user'
        }]).select('*').single();
        userData=newU;
      }
    }
    currentUserData=userData;
    window._currentUser=currentUser;
    window._currentUserData=currentUserData;
    /* paint avatar/name on whichever card is currently mounted */
    window._paintUserOnMountedCards&&window._paintUserOnMountedCards();
  } else {
    location.href='login.html';
  }
});

/* Exposed for populateUser() calls from the main script */
window._patholyticaAuth={
  get currentUser(){return currentUser;},
  get currentUserData(){return currentUserData;}
};

/* ── Upload a data URI to Supabase Storage, return public URL ── */
async function uploadMediaFile(artId,m,order){
  if(!m.dataUrl||!m.dataUrl.startsWith('data:'))return m.url||'';
  try{
    const res=await fetch(m.dataUrl);
    const blob=await res.blob();
    const ext=m.type==='audio'?'mp3':m.type==='image'?'jpg':'bin';
    const path=`${artId}/${Date.now()}_${order}.${ext}`;
    const{error:upErr}=await supabase.storage.from('article-media').upload(path,blob,{contentType:blob.type,upsert:true});
    if(upErr)throw upErr;
    const{data:pubData}=supabase.storage.from('article-media').getPublicUrl(path);
    return pubData.publicUrl;
  }catch(upEx){
    console.error('[media upload]',upEx);
    return '';
  }
}

async function insertMediaRow(artId,type,url,caption,displayOrder){
  const{error}=await supabase.rpc('insert_media',{
    p_article_id:artId,
    p_type:type,
    p_url:url,
    p_caption:caption||null,
    p_display_order:displayOrder
  });
  if(error)throw error;
}

/* ── Publish all cards (article blocks flattened to paragraphs, same join rule as create.html) ── */
async function doPublishCards(cardList){
  const results={ok:0,fail:0,ids:[]};
  for(let i=0;i<cardList.length;i++){
    const c=cardList[i];
    const pct=Math.round(((i+1)/cardList.length)*80);

    if(c.type==='article'){
      const label=(c.title||'(no title)').slice(0,36)+((c.title||'').length>36?'…':'');
      window.setProgress(`Publishing ${i+1} of ${cardList.length}`,`"${label}"`,pct);
      try{
        const content=c.blocks.filter(b=>b.type==='text').map(b=>(b.text||'').trim()).filter(Boolean).join('\n\n');
        const{data:art,error:insErr}=await supabase.rpc('insert_article',{
          p_firebase_uid:currentUser.uid,
          p_title:c.title||'(no title)',
          p_content:content
        });
        if(insErr)throw insErr;
        const artId=art?.id??art;
        if(!artId)throw new Error('insert_article returned no ID');
        results.ok++;results.ids.push(artId);

        const mediaBlocks=c.blocks.filter(b=>b.type!=='text');
        if(mediaBlocks.length>0){
          /* display order = index of preceding text block, mirroring create.html's rule */
          let lastTextIdx=0,tc=0;const textIdxMap={};
          c.blocks.forEach(b=>{if(b.type==='text')textIdxMap[b.id]=tc++;});
          for(const b of c.blocks){
            if(b.type==='text'){lastTextIdx=textIdxMap[b.id]??lastTextIdx;continue;}
            let mediaUrl=b.url||'';
            if(b.type==='image'||b.type==='audio'){
              mediaUrl=await uploadMediaFile(artId,b,lastTextIdx);
            }
            if(mediaUrl)await insertMediaRow(artId,b.type,mediaUrl,b.caption||null,lastTextIdx);
          }
        }
      }catch(err){console.error('[batch publish article]',err);results.fail++;}

    } else {
      const label=(c.question||'(no question)').slice(0,36)+((c.question||'').length>36?'…':'');
      window.setProgress(`Publishing ${i+1} of ${cardList.length}`,`"${label}"`,pct);
      try{
        const contentLines=c.options.filter(o=>o.label&&o.label.trim()).map(o=>o.correct?`✅${o.label}`:o.label).join('\n');
        const fullContent=`❔${c.question}\n${contentLines}`;
        const{data:art,error:insErr}=await supabase.rpc('insert_article',{
          p_firebase_uid:currentUser.uid,
          p_title:c.question||'(no question)',
          p_content:fullContent
        });
        if(insErr)throw insErr;
        const artId=art?.id??art;
        if(!artId)throw new Error('insert_article returned no ID');
        results.ok++;results.ids.push(artId);
      }catch(err){console.error('[batch publish mcq]',err);results.fail++;}
    }
  }
  return results;
}

/* ── Publish all (with optional library — matches batch.html's single-flow behavior) ── */
window.publishAll=async function(){
  if(!currentUser){window.showToast('Please log in first','error');return;}

  window.commitActiveTextBlocks();

  const validCards=window.cards.filter(c=>window.cardIsValid(c));
  const invalidCount=window.cards.length-validCards.length;
  if(!validCards.length){window.showToast('No complete cards to publish','warning');return;}

  const libName=document.getElementById('libName').value.trim();

  window.lockUI();
  await ensureSupabaseAuth();
  const results=await doPublishCards(validCards);
  window.setProgress('Done!','',libName?90:100);

  if(!libName){
    await new Promise(r=>setTimeout(r,500));
    window.unlockUI();
    if(results.fail===0&&invalidCount===0){
      window.showToast(`${results.ok} card${results.ok!==1?'s':''} published!`,'success');
      window.resetAllCards();
    } else {
      const skippedNote=invalidCount>0?`, ${invalidCount} skipped (incomplete)`:'';
      window.showToast(`${results.ok} published, ${results.fail} failed${skippedNote}`,results.ok>0?'warning':'error');
    }
    return;
  }

  if(results.ids.length===0){
    await new Promise(r=>setTimeout(r,500));
    window.unlockUI();
    window.showToast('All cards failed to publish','error');
    return;
  }

  try{
    const libDesc=document.getElementById('libDesc').value.trim();
    const{data:libraryId,error:libErr}=await supabase.rpc('insert_playlist',{
      p_firebase_uid:currentUser.uid,
      p_name:libName,
      p_description:libDesc||null
    });
    if(libErr)throw libErr;
    window.setProgress('Adding to library…',`${results.ids.length} items`,95);
    for(let pos=0;pos<results.ids.length;pos++){
      const{error:itemErr}=await supabase.rpc('insert_playlist_item',{
        p_playlist_id:libraryId,
        p_article_id:results.ids[pos],
        p_position:pos
      });
      if(itemErr)throw itemErr;
    }
    window.setProgress('Done!','',100);
    await new Promise(r=>setTimeout(r,600));
    window.unlockUI();
    const failNote=results.fail>0?`, ${results.fail} failed`:'';
    const skippedNote=invalidCount>0?`, ${invalidCount} skipped`:'';
    window.showToast(`${results.ok} published & added to "${libName}"${failNote}${skippedNote}`,(results.fail>0||invalidCount>0)?'warning':'success');
    window.resetAllCards();
    document.getElementById('libName').value='';
    document.getElementById('libDesc').value='';
  }catch(err){
    console.error('[library creation]',err);
    window.setProgress('Done!','',100);
    await new Promise(r=>setTimeout(r,500));
    window.unlockUI();
    window.showToast(`${results.ok} published but library failed: ${err.message}`,'warning');
  }
};

/* ── Populate avatar/name on whichever article/mcq card is mounted ── */
window._paintUserOnMountedCards=function(){
  if(!currentUserData)return;
  document.querySelectorAll('[id^="cardAvatar_"]').forEach(el=>{
    if(currentUserData.pfp)el.innerHTML=`<img src="${currentUserData.pfp}" alt="">`;
    else el.textContent=(currentUserData.username||'U')[0].toUpperCase();
  });
  document.querySelectorAll('[id^="cardAuthorName_"]').forEach(el=>{
    el.textContent=currentUserData.username?`@${currentUserData.username}`:(currentUserData.full_name||'You');
  });
};
window.populateUser=function(){window._paintUserOnMountedCards();};
