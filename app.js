// -------------------------------------------------------------
// Firebase Configuration & Initialization
// -------------------------------------------------------------
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyD8BcqeCSB9Zv-mdBkITbKXk-Cs36_RtNE",
  authDomain: "claude-notepad-41c40.firebaseapp.com",
  databaseURL: "https://claude-notepad-41c40-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "claude-notepad-41c40",
  storageBucket: "claude-notepad-41c40.firebasestorage.app",
  messagingSenderId: "988112432502",
  appId: "1:988112432502:web:f7153f97828f2b28251e57",
  measurementId: "G-76RETGM434"
};

const app = firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();
auth.useDeviceLanguage();
auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch((err) => {
  console.warn("Auth persistence warning:", err);
});

// -------------------------------------------------------------
// App State
// -------------------------------------------------------------
let currentUser = null;
let authMode = 'signin'; // 'signin' or 'signup'
let notes = [];
let currentNoteId = null;
let firestoreUnsubscribe = null;
let saveDebounceTimer = null;

// Elements
const authOverlay = document.getElementById('authOverlay');
const authModalTitle = document.getElementById('authModalTitle');
const authModalSubtitle = document.getElementById('authModalSubtitle');
const tabSignIn = document.getElementById('tabSignIn');
const tabSignUp = document.getElementById('tabSignUp');
const authForm = document.getElementById('authForm');
const authEmail = document.getElementById('authEmail');
const authPassword = document.getElementById('authPassword');
const authSubmitBtn = document.getElementById('authSubmitBtn');
const googleSignInBtn = document.getElementById('googleSignInBtn');
const authErrorMsg = document.getElementById('authErrorMsg');

const userProfileBadge = document.getElementById('userProfileBadge');
const userAvatar = document.getElementById('userAvatar');
const userEmailText = document.getElementById('userEmailText');
const signOutBtn = document.getElementById('signOutBtn');

const cloudStatusDot = document.getElementById('cloudStatusDot');
const cloudStatusText = document.getElementById('cloudStatusText');
const rulesBanner = document.getElementById('rulesBanner');

const wordCountEl = document.getElementById('wordCount');
const charCountEl = document.getElementById('charCount');
const readTimeEl = document.getElementById('readTime');
const notesCountEl = document.getElementById('notesCount');
const notesListEl = document.getElementById('notesList');
const noteTitleEl = document.getElementById('noteTitle');
const noteContentEl = document.getElementById('noteContent');
const saveStatusEl = document.getElementById('saveStatus');
const newNoteBtn = document.getElementById('newNoteBtn');
const copyBtn = document.getElementById('copyBtn');
const downloadBtn = document.getElementById('downloadBtn');
const clearBtn = document.getElementById('clearBtn');
const themeToggleBtn = document.getElementById('themeToggleBtn');
const themeIcon = document.getElementById('themeIcon');
const themeLabel = document.getElementById('themeLabel');
const toastEl = document.getElementById('toast');

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2500);
}

function showAuthError(msg) {
  authErrorMsg.textContent = msg;
  authErrorMsg.classList.add('show');
}

function clearAuthError() {
  authErrorMsg.textContent = '';
  authErrorMsg.classList.remove('show');
}

// -------------------------------------------------------------
// Auth Tab Switching
// -------------------------------------------------------------
tabSignIn.addEventListener('click', () => {
  authMode = 'signin';
  tabSignIn.classList.add('active');
  tabSignUp.classList.remove('active');
  authModalTitle.textContent = 'Welcome Back';
  authModalSubtitle.textContent = 'Sign in to access your cloud notes';
  authSubmitBtn.textContent = 'Sign In';
  clearAuthError();
});

tabSignUp.addEventListener('click', () => {
  authMode = 'signup';
  tabSignUp.classList.add('active');
  tabSignIn.classList.remove('active');
  authModalTitle.textContent = 'Create Account';
  authModalSubtitle.textContent = 'Sign up to start saving notes in Firebase';
  authSubmitBtn.textContent = 'Sign Up';
  clearAuthError();
});

// -------------------------------------------------------------
// Email / Password Form Submit
// -------------------------------------------------------------
authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAuthError();
  const email = authEmail.value.trim();
  const password = authPassword.value;

  if (!email || !password) return;

  authSubmitBtn.disabled = true;
  authSubmitBtn.textContent = 'Processing...';

  try {
    if (authMode === 'signup') {
      await auth.createUserWithEmailAndPassword(email, password);
      showToast('Account created successfully!');
    } else {
      await auth.signInWithEmailAndPassword(email, password);
      showToast('Signed in successfully!');
    }
  } catch (err) {
    console.error("Auth error:", err);
    handleAuthError(err);
  } finally {
    authSubmitBtn.disabled = false;
    authSubmitBtn.textContent = authMode === 'signup' ? 'Sign Up' : 'Sign In';
  }
});

// -------------------------------------------------------------
// Google Sign-In Provider & Flow ("Continue with Google")
// -------------------------------------------------------------
function createGoogleProvider() {
  const provider = new firebase.auth.GoogleAuthProvider();
  provider.addScope('profile');
  provider.addScope('email');
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

function setGoogleButtonLoading(isLoading) {
  googleSignInBtn.disabled = isLoading;
  const label = googleSignInBtn.querySelector('.google-btn-text');
  if (label) {
    label.textContent = isLoading ? 'Connecting to Google...' : 'Continue with Google';
  }
}

// Complete any pending Google redirect sign-in on page load
auth.getRedirectResult()
  .then((result) => {
    if (result && result.user) {
      showToast('Signed in with Google!');
    }
  })
  .catch((err) => {
    console.error("Google redirect auth error:", err);
    handleAuthError(err);
  });

googleSignInBtn.addEventListener('click', async () => {
  clearAuthError();

  if (window.location.protocol === 'file:') {
    showAuthError('Google Sign-In requires http://localhost or https://. Please open the app via http://localhost:3000.');
    return;
  }

  const provider = createGoogleProvider();
  setGoogleButtonLoading(true);
  let redirecting = false;

  try {
    await auth.signInWithPopup(provider);
    showToast('Signed in with Google!');
  } catch (err) {
    if (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment') {
      try {
        redirecting = true;
        await auth.signInWithRedirect(provider);
        return;
      } catch (redirectErr) {
        redirecting = false;
        console.error("Google redirect auth error:", redirectErr);
        handleAuthError(redirectErr);
        return;
      }
    }
    console.error("Google auth error:", err);
    handleAuthError(err);
  } finally {
    if (!redirecting) {
      setGoogleButtonLoading(false);
    }
  }
});

// Friendly error messaging
function handleAuthError(err) {
  if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
    showAuthError('Invalid email or password.');
  } else if (err.code === 'auth/email-already-in-use') {
    showAuthError('This email is already registered. Please click "Sign In".');
  } else if (err.code === 'auth/weak-password') {
    showAuthError('Password should be at least 6 characters.');
  } else if (err.code === 'auth/account-exists-with-different-credential') {
    showAuthError('An account already exists with this email using a different sign-in method. Try signing in with Email & Password.');
  } else if (err.code === 'auth/operation-not-allowed') {
    rulesBanner.classList.add('active');
    showAuthError('This sign-in method is not enabled in Firebase Console. Enable Email/Password or Google under Authentication > Sign-in method.');
  } else if (err.code === 'auth/popup-blocked') {
    showAuthError('Sign-in popup was blocked by the browser. Please allow popups for this site and try again.');
  } else if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
    showAuthError('Google sign-in was cancelled before completing.');
  } else if (err.code === 'auth/operation-not-supported-in-this-environment') {
    showAuthError('Google Sign-In requires http://localhost or https:// (not file://).');
  } else if (err.code === 'auth/network-request-failed') {
    showAuthError('Network error. Please check your internet connection and try again.');
  } else if (err.code === 'auth/unauthorized-domain') {
    showAuthError('Domain is not authorized for OAuth in Firebase Console. Add this domain in Firebase Authentication > Settings > Authorized domains.');
  } else {
    showAuthError(err.message || 'Authentication failed. Please try again.');
  }
}

// -------------------------------------------------------------
// Sign Out
// -------------------------------------------------------------
signOutBtn.addEventListener('click', async () => {
  try {
    if (firestoreUnsubscribe) firestoreUnsubscribe();
    await auth.signOut();
    notes = [];
    currentNoteId = null;
    noteTitleEl.value = '';
    noteContentEl.value = '';
    renderNotesList();
    updateMetrics();
    showToast('Signed out');
  } catch (err) {
    console.error("Sign out error:", err);
  }
});

// -------------------------------------------------------------
// Auth State Observer
// -------------------------------------------------------------
auth.onAuthStateChanged((user) => {
  currentUser = user;
  if (user) {
    // Hide auth modal
    authOverlay.style.display = 'none';

    // Update header user profile
    userProfileBadge.style.display = 'flex';
    userEmailText.textContent = user.displayName || user.email || 'User';

    if (user.photoURL) {
      userAvatar.innerHTML = `<img src="${user.photoURL}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;" alt="avatar"/>`;
    } else {
      const initial = (user.displayName || user.email || 'U').charAt(0).toUpperCase();
      userAvatar.textContent = initial;
    }

    cloudStatusDot.className = 'status-dot online';
    cloudStatusText.textContent = 'Cloud Synced';

    // Subscribe to user-specific Firestore notes collection
    subscribeToUserNotes(user.uid);
  } else {
    // Show auth modal
    authOverlay.style.display = 'flex';
    userProfileBadge.style.display = 'none';
    cloudStatusDot.className = 'status-dot';
    cloudStatusText.textContent = 'Not signed in';
  }
});

// -------------------------------------------------------------
// Realtime User Notes Firestore Collection
// -------------------------------------------------------------
function subscribeToUserNotes(userId) {
  if (firestoreUnsubscribe) firestoreUnsubscribe();

  // Scoped to the specific authenticated user
  const userNotesCol = db.collection('users').doc(userId).collection('notes');

  firestoreUnsubscribe = userNotesCol
    .orderBy('updatedAt', 'desc')
    .onSnapshot(
      (snapshot) => {
        cloudStatusDot.className = 'status-dot online';
        cloudStatusText.textContent = 'Cloud Synced';
        rulesBanner.classList.remove('active');

        const loadedNotes = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          let timestamp = new Date();
          if (data.updatedAt) {
            if (data.updatedAt.toDate) {
              timestamp = data.updatedAt.toDate();
            } else if (typeof data.updatedAt === 'string' || typeof data.updatedAt === 'number') {
              timestamp = new Date(data.updatedAt);
            }
          }

          loadedNotes.push({
            id: doc.id,
            title: data.title || '',
            content: data.content || '',
            updatedAt: timestamp.toISOString()
          });
        });

        // If user has no notes yet, create a default welcome note
        if (loadedNotes.length === 0) {
          seedUserWelcomeNote(userNotesCol);
          return;
        }

        notes = loadedNotes;

        if (!notes.some(n => n.id === currentNoteId) && notes.length > 0) {
          currentNoteId = notes[0].id;
          loadActiveNote();
        }

        renderNotesList();
        updateMetrics();
      },
      (error) => {
        console.error("Firestore user notes error:", error);
        cloudStatusDot.className = 'status-dot offline';
        cloudStatusText.textContent = 'Permission Denied / Offline';
        if (error.code === 'permission-denied') {
          rulesBanner.classList.add('active');
        }
      }
    );
}

async function seedUserWelcomeNote(userNotesCol) {
  try {
    const welcomeDoc = userNotesCol.doc();
    await welcomeDoc.set({
      title: "Welcome to your Cloud Notepad!",
      content: "👋 Hello and welcome!\n\nThis note is linked directly to your authenticated Firebase account.\n\nKey Highlights:\n- 100% private to your account.\n- Real-time cloud sync across devices.\n- Full support for Email & Google Sign-In.\n\nStart drafting your ideas!",
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    currentNoteId = welcomeDoc.id;
  } catch (err) {
    console.warn("Could not seed initial note:", err);
  }
}

// -------------------------------------------------------------
// UI Rendering & Editor
// -------------------------------------------------------------
function renderNotesList() {
  notesListEl.innerHTML = '';
  notesCountEl.textContent = notes.length;

  notes.forEach((note) => {
    const li = document.createElement('li');
    li.className = `note-item ${note.id === currentNoteId ? 'active' : ''}`;

    const dateObj = new Date(note.updatedAt);
    const timeFormatted = isNaN(dateObj.getTime()) ? '' : dateObj.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    li.innerHTML = `
      <div class="note-meta">
        <div class="note-item-title">${escapeHtml(note.title.trim() || 'Untitled Note')}</div>
        <div class="note-item-time">${timeFormatted}</div>
      </div>
      <button class="delete-btn" title="Delete note" data-id="${note.id}">✕</button>
    `;

    li.addEventListener('click', (e) => {
      if (e.target.classList.contains('delete-btn')) {
        e.stopPropagation();
        deleteNote(e.target.getAttribute('data-id'));
      } else {
        selectNote(note.id);
      }
    });

    notesListEl.appendChild(li);
  });
}

function selectNote(id) {
  if (currentNoteId === id) return;
  currentNoteId = id;
  loadActiveNote();
  renderNotesList();
}

function loadActiveNote() {
  const active = notes.find((n) => n.id === currentNoteId);
  if (active) {
    if (document.activeElement !== noteTitleEl) {
      noteTitleEl.value = active.title || '';
    }
    if (document.activeElement !== noteContentEl) {
      noteContentEl.value = active.content || '';
    }
    updateMetrics();
  }
}

// -------------------------------------------------------------
// Note Actions: Create, Update, Delete
// -------------------------------------------------------------
async function createNewNote() {
  if (!currentUser) {
    showToast('Please sign in first');
    return;
  }

  try {
    const userNotesCol = db.collection('users').doc(currentUser.uid).collection('notes');
    const docRef = userNotesCol.doc();
    await docRef.set({
      title: '',
      content: '',
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    currentNoteId = docRef.id;
    noteTitleEl.value = '';
    noteContentEl.value = '';
    noteTitleEl.focus();
    showToast('Created new note');
  } catch (err) {
    console.error("Create note failed:", err);
    showToast('Failed to create note in Cloud');
  }
}

async function deleteNote(id) {
  if (!currentUser) return;
  if (confirm('Delete this note permanently?')) {
    try {
      await db.collection('users').doc(currentUser.uid).collection('notes').doc(id).delete();
      showToast('Note deleted');
    } catch (err) {
      console.error("Delete note failed:", err);
      showToast('Failed to delete note');
    }
  }
}

function onInputUpdate() {
  saveStatusEl.textContent = 'Saving...';
  updateMetrics();

  const current = notes.find((n) => n.id === currentNoteId);
  if (current) {
    current.title = noteTitleEl.value;
    current.content = noteContentEl.value;
    current.updatedAt = new Date().toISOString();
    renderNotesList();
  }

  clearTimeout(saveDebounceTimer);
  saveDebounceTimer = setTimeout(async () => {
    if (currentUser && currentNoteId) {
      try {
        await db.collection('users').doc(currentUser.uid).collection('notes').doc(currentNoteId).set({
          title: noteTitleEl.value,
          content: noteContentEl.value,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
        saveStatusEl.textContent = 'Synced to Cloud';
      } catch (err) {
        console.warn("Save failed:", err);
        saveStatusEl.textContent = 'Save Failed';
      }
    }
  }, 350);
}

// -------------------------------------------------------------
// Metrics Calculation
// -------------------------------------------------------------
function updateMetrics() {
  const text = noteContentEl.value.trim();
  const chars = text.length;
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
  const readingMinutes = Math.ceil(words / 200);

  wordCountEl.textContent = words.toLocaleString();
  charCountEl.textContent = chars.toLocaleString();
  readTimeEl.textContent = words === 0 ? '0 min' : `${readingMinutes} min`;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// -------------------------------------------------------------
// Toolbar Actions
// -------------------------------------------------------------
copyBtn.addEventListener('click', async () => {
  const fullContent = `${noteTitleEl.value ? noteTitleEl.value + '\n\n' : ''}${noteContentEl.value}`;
  if (!fullContent.trim()) {
    showToast('Note is empty!');
    return;
  }
  try {
    await navigator.clipboard.writeText(fullContent);
    showToast('Copied to clipboard!');
  } catch (err) {
    showToast('Failed to copy');
  }
});

downloadBtn.addEventListener('click', () => {
  const title = noteTitleEl.value.trim() || 'cloud_note';
  const content = noteContentEl.value;
  const fullText = `${title}\n\n${content}`;
  const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.toLowerCase().replace(/[^a-z0-9]/gi, '_')}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Download started');
});

clearBtn.addEventListener('click', () => {
  if (confirm('Clear the content of this note?')) {
    noteTitleEl.value = '';
    noteContentEl.value = '';
    onInputUpdate();
    showToast('Note cleared');
  }
});

// Theme Switcher
const THEME_KEY = 'dashboard_theme';
function setTheme(theme) {
  if (theme === 'light') {
    document.body.setAttribute('data-theme', 'light');
    themeIcon.textContent = '🌙';
    themeLabel.textContent = 'Dark Mode';
    localStorage.setItem(THEME_KEY, 'light');
  } else {
    document.body.removeAttribute('data-theme');
    themeIcon.textContent = '☀️';
    themeLabel.textContent = 'Light Mode';
    localStorage.setItem(THEME_KEY, 'dark');
  }
}

themeToggleBtn.addEventListener('click', () => {
  const isLight = document.body.getAttribute('data-theme') === 'light';
  setTheme(isLight ? 'dark' : 'light');
});

// Event Listeners
noteTitleEl.addEventListener('input', onInputUpdate);
noteContentEl.addEventListener('input', onInputUpdate);
newNoteBtn.addEventListener('click', createNewNote);

// Initial theme
const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
setTheme(savedTheme);
