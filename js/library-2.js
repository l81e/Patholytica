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

window.supabaseClient=window.supabase.createClient(
  "https://ltxgafwywkdcxdlobcah.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0eGdhZnd5d2tkY3hkbG9iY2FoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5MjU3NzUsImV4cCI6MjEwMDUwMTc3NX0.CR-FvlL1HODWjsD7VrZkWQvg_pEasIhPQBXbSHbbNoE"
);
window.supabase=window.supabaseClient; // alias so the plain-script block above can call supabase.rpc(...)

let currentUser=null;

window.ensureSupabaseAuth=async function(){
  if(!currentUser)return false;
  try{
    const{error}=await window.supabaseClient.rpc('set_current_user',{uid:currentUser.uid});
    if(error){console.error('[RLS] set_current_user error:',error);return false;}
    return true;
  }catch(e){console.error('[RLS] set_current_user exception:',e);return false;}
};

onAuthStateChanged(auth,async(user)=>{
  if(user){
    currentUser=user;
    window._currentUser=currentUser;
    await window.loadLibraries();
  } else {
    location.href='login.html';
  }
});
