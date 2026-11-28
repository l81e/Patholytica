import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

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
const googleProvider = new GoogleAuthProvider();

const supabase = window.supabase.createClient(
  "https://ltxgafwywkdcxdlobcah.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0eGdhZnd5d2tkY3hkbG9iY2FoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5MjU3NzUsImV4cCI6MjEwMDUwMTc3NX0.CR-FvlL1HODWjsD7VrZkWQvg_pEasIhPQBXbSHbbNoE"
);

async function setSupabaseUser(firebaseUser) {
  try {
    await supabase.rpc('set_current_user', { uid: firebaseUser.uid });
  } catch (e) {
    console.warn('set_current_user failed:', e);
  }
}

async function createUserInSupabase(firebaseUser, fullName, username) {
  try {
        const { data: existingByUid } = await supabase
      .from('users').select('*').eq('firebase_uid', firebaseUser.uid).maybeSingle();
    if (existingByUid) {
      await supabase.rpc('update_user_last_active', { p_firebase_uid: firebaseUser.uid });
      return existingByUid;
    }
    const { data: existingByEmail } = await supabase
      .from('users').select('*').eq('email', firebaseUser.email).maybeSingle();
    if (existingByEmail) {
      await supabase.from('users').update({ firebase_uid: firebaseUser.uid, updated_at: new Date().toISOString() }).eq('email', firebaseUser.email);
      return existingByEmail;
    }
        const { data, error } = await supabase.rpc('insert_user', {
      p_firebase_uid: firebaseUser.uid,
      p_email: firebaseUser.email,
      p_username: username || firebaseUser.email.split('@')[0],
      p_full_name: fullName || firebaseUser.displayName || null
    });
    if (error) throw error;
    return data[0];
  } catch (err) {
    console.error('createUserInSupabase:', err);
  }
}

async function updateUserInSupabase(uid) {
  await supabase.rpc('update_user_last_active', { p_firebase_uid: uid });
}

function getErrorMessage(code) {
  return ({
    'auth/invalid-email': 'Invalid email address',
    'auth/user-disabled': 'This account has been disabled',
    'auth/user-not-found': 'No account found with this email',
    'auth/wrong-password': 'Incorrect password',
    'auth/invalid-credential': 'Incorrect email or password',
    'auth/email-already-in-use': 'An account with this email already exists',
    'auth/weak-password': 'Password must be at least 6 characters',
    'auth/popup-closed-by-user': 'Sign-in popup was closed',
    'auth/cancelled-popup-request': 'Sign-in cancelled',
  })[code] || 'An error occurred. Please try again.';
}

/* ── UI STATE ── */
var isSignUp = false;

window._setSignUp = function(val) {
  isSignUp = val;
  document.querySelectorAll('.signup-extra').forEach(function(el) {
    el.classList.toggle('show', val);
  });
  document.getElementById('login-btn').querySelector('.btn-text').textContent = val ? 'Create Account' : 'Sign In';
  document.getElementById('forgot-row').style.display = val ? 'none' : 'block';
  document.getElementById('bottom-text').textContent = val ? 'Have an account?' : 'No account?';
  document.getElementById('toggle-mode-btn').textContent = val ? 'Sign in' : 'Create account';
};

document.getElementById('toggle-mode-btn').addEventListener('click', function() {
  window._setSignUp(!isSignUp);
});

/* ── LOGIN / SIGNUP ── */
document.getElementById('login-btn').addEventListener('click', async function() {
  var email = document.getElementById('inp-email').value.trim();
  var pw = document.getElementById('inp-pw').value;
  var name = document.getElementById('inp-name').value.trim();
  var username = document.getElementById('inp-username').value.trim();
  var btn = this;

  if (!email) return showToast('Please enter your email', 'err');
  if (!pw) return showToast('Please enter your password', 'err');

  btn.classList.add('loading'); btn.disabled = true;

  try {
    if (isSignUp) {
      const result = await createUserWithEmailAndPassword(auth, email, pw);
      await setSupabaseUser(result.user);
      await createUserInSupabase(result.user, name, username);
      showToast('Account created!', 'ok');
      setTimeout(function() { window.location.href = 'index.html'; }, 1100);
    } else {
      const result = await signInWithEmailAndPassword(auth, email, pw);
      await setSupabaseUser(result.user);
      await updateUserInSupabase(result.user.uid);
      showToast('Welcome back!', 'ok');
      setTimeout(function() { window.location.href = 'index.html'; }, 1100);
    }
  } catch (err) {
    showToast(getErrorMessage(err.code), 'err');
    btn.classList.remove('loading'); btn.disabled = false;
  }
});

/* enter key */
['inp-email','inp-pw','inp-name','inp-username'].forEach(function(id) {
  var el = document.getElementById(id);
  if (el) el.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') document.getElementById('login-btn').click();
  });
});

/* google */
document.getElementById('google-btn').addEventListener('click', async function() {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    await setSupabaseUser(result.user);
    await createUserInSupabase(result.user);
    showToast('Signed in with Google!', 'ok');
    setTimeout(function() { window.location.href = 'index.html'; }, 1100);
  } catch (err) {
    showToast(getErrorMessage(err.code), 'err');
  }
});

/* apple placeholder */
document.getElementById('apple-btn').addEventListener('click', function() {
  showToast('Apple sign-in coming soon', '');
});

/* forgot */
document.getElementById('forgot-btn').addEventListener('click', async function() {
  var email = document.getElementById('inp-email').value.trim();
  if (!email) return showToast('Enter your email first', 'err');
  try {
    await sendPasswordResetEmail(auth, email);
    showToast('Reset link sent — check your inbox', 'ok');
  } catch (err) {
    showToast(getErrorMessage(err.code), 'err');
  }
});

/* guest */
document.getElementById('guest-btn').addEventListener('click', function() {
  showToast('Entering as guest…', 'ok', 1400);
  setTimeout(function() { window.location.href = 'index.html'; }, 1500);
});
