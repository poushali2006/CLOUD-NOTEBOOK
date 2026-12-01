# CLOUD-NOTEBOOK 🚀

A real-time, single-page cloud notebook and writing dashboard powered by **HTML5, CSS3, JavaScript**, and **Google Firebase** (Authentication & Cloud Firestore).

![Firebase](https://img.shields.io/badge/Firebase-v10-orange?style=flat&logo=firebase)
![HTML5](https://img.shields.io/badge/HTML5-Single--Page-E34F26?style=flat&logo=html5)
![CSS3](https://img.shields.io/badge/CSS3-Modern-1572B6?style=flat&logo=css3)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=flat&logo=javascript)

---

## ✨ Features

- **Single-Page Application (SPA):** Everything self-contained in a single, lightweight `index.html` file with zero complex build tools or dependencies.
- **Firebase Authentication:**
  - Email & Password Sign In / Sign Up.
  - 1-Click Continue with Google (`GoogleAuthProvider`).
  - User session management and personalized user profile chip.
- **Real-Time Cloud Sync (Firestore):**
  - Instant auto-save to Google Firebase Cloud Firestore (`users/{uid}/notes`).
  - Private per-user note storage.
  - Multi-tab and multi-device real-time sync.
- **Live Writing Analytics:**
  - Word counter.
  - Character counter.
  - Estimated reading time calculation.
  - Cloud notes counter.
- **Productivity Actions:**
  - One-click copy note to clipboard.
  - Export note as `.txt` file.
  - Note clearing and deletion.
  - Light Mode & Dark Mode theme toggle with persistent preferences.

---

## 🛠️ Tech Stack

- **Frontend:** Vanilla HTML5, CSS3, JavaScript (ES6+)
- **Backend / Cloud Services:** 
  - Google Firebase Cloud Firestore (Database)
  - Google Firebase Authentication (Email/Password & Google OAuth)
  - Google Firebase Analytics

---

## 🚀 Getting Started

1. Clone this repository:
   ```bash
   git clone https://github.com/poushali2006/CLOUD-NOTEBOOK.git
   cd CLOUD-NOTEBOOK
   ```

2. Open `index.html` in any modern web browser:
   - Double-click `index.html` directly, or serve it with VS Code Live Server / Python:
     ```bash
     python -m http.server 3000
     ```

3. Configure Firebase (if using your own project):
   - In `index.html`, update the `firebaseConfig` object with your Firebase project credentials.
   - Enable **Email/Password** and **Google** sign-in methods under **Firebase Console > Authentication > Sign-in method**.
   - Set up your Firestore database rules in test or production mode.

---

## 📄 License
This project is open source and available under the [MIT License](LICENSE).
