document.addEventListener('DOMContentLoaded', () => {
  // --- Firebase Config ---
  const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_AUTH_DOMAIN",
    databaseURL: "YOUR_DATABASE_URL",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_STORAGE_BUCKET",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
  };
  firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth();
  const db = firebase.database();

  // --- Global State ---
  let currentUser = null;
  let currentChatPartner = null;
  let currentCallData = null;
  let peerConnection;
  let localStream;
  let remoteStream;
  const configuration = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

  // --- UI Elements ---
  const views = document.querySelectorAll('.view');
  const modals = document.querySelectorAll('.modal');

  // --- Utility Functions ---
  function showView(viewId) {
    views.forEach(v => v.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
  }
  function showModal(modalId, show = true) {
    modals.forEach(m => m.classList.remove('active'));
    if (show) document.getElementById(modalId).classList.add('active');
  }
  function showPanel(panelId) {
    document.querySelectorAll('.content-panel').forEach(p => p.classList.remove('active'));
    document.getElementById(panelId).classList.add('active');
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    if (panelId === 'home-content') document.getElementById('nav-home').classList.add('active');
    else if (panelId === 'notifications-content') document.getElementById('nav-notifications').classList.add('active');
    else if (panelId === 'calls-content') document.getElementById('nav-calls').classList.add('active');
  }

  // --- Core Functionality ---

  // 1. Authentication
  auth.onAuthStateChanged(user => {
    if (user) {
      currentUser = { uid: user.uid, email: user.email };
      const userRef = db.ref(`users/${user.uid}`);
      userRef.on('value', snapshot => {
        if (snapshot.exists()) {
          currentUser = { ...currentUser, ...snapshot.val() };
          initializeAppForUser();
        } else {
          showModal('profile-setup-modal');
        }
      });
    } else {
      currentUser = null;
      showView('auth-view');
    }
  });

  // Login/Signup form logic...

  // 2. Profile Management
  document.getElementById('save-profile-btn').addEventListener('click', async () => {
    const username = document.getElementById('username-input').value.trim();
    // Logic to check if username is unique and save it
    // ...
    if (username) {
      await db.ref(`users/${currentUser.uid}`).set({
        username: username,
        email: currentUser.email,
        blocked: {}
      });
      await db.ref(`usernames/${username}`).set(currentUser.uid);
      showModal('profile-setup-modal', false);
      initializeAppForUser();
    }
  });

  function initializeAppForUser() {
    console.log('User logged in:', currentUser?.username);
    showView('main-view');
    listenForFriendRequests();
    listenForContacts();
    listenForIncomingCalls();
    // more initialization...
  }

  // 3. Friend & Contact System
  function listenForFriendRequests() {
    // db.ref(`requests/${currentUser.uid}`).on(...)
    // Populate #notifications-content with requests
  }
  function listenForContacts() {
    // db.ref(`contacts/${currentUser.uid}`).on(...)
    // Populate #home-content with contacts
  }

  document.getElementById('send-friend-request-btn').addEventListener('click', () => {
    const friendUsername = document.getElementById('friend-username-input').value;
    // Logic to find user by username and send request
    // db.ref(`usernames/${friendUsername}`).once('value', ...)
  });

  // 4. Messaging
  function openChat(partner) {
    currentChatPartner = partner;
    showView('chat-view');
    // Logic to generate chat ID and listen for messages
    // const chatId = [currentUser.uid, partner.uid].sort().join('_');
    // db.ref(`messages/${chatId}`).on(...)
  }

  document.getElementById('chat-send-btn').addEventListener('click', () => {
    const messageText = document.getElementById('chat-input').value;
    // Logic to push message to Firebase
  });

  // 5. WebRTC Calling Logic
  async function startCall(calleeUid, isVideo) {
    localStream = await navigator.mediaDevices.getUserMedia({ video: isVideo, audio: true });
    // Show local stream if video

    peerConnection = new RTCPeerConnection(configuration);
    localStream.getTracks().forEach(track => peerConnection.addTrack(track, localStream));

    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);

    const callId = db.ref('calls').push().key;
    const callData = {
      callId,
      caller: currentUser.uid,
      callee: calleeUid,
      offer,
      isVideo,
      status: 'ringing'
    };

    await db.ref(`calls/${calleeUid}/${callId}`).set(callData);
    currentCallData = callData;

    // Listen for answer, ICE candidates, etc.
  }

  function listenForIncomingCalls() {
    db.ref(`calls/${currentUser.uid}`).on('child_added', snapshot => {
      const callData = snapshot.val();
      // Check if caller is blocked
      currentCallData = callData;
      showModal('incoming-call-modal');
      // Populate modal with caller info
    });
  }

  async function acceptCall() {
    // Logic for answering a call
    // setRemoteDescription, createAnswer, setLocalDescription
    // update call status in DB
  }

  function endCall() {
    // Close peerConnection, stop streams
    // Remove call data from DB
    // Log the call to callLogs
  }

  // --- Event Listeners ---
  document.getElementById('add-friend-btn').addEventListener('click', () => showModal('add-friend-modal'));
  // ... add all other event listeners for navigation, buttons, etc.
});

// Register service worker after window load so it doesn't block first paint
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.error('SW registration failed', err);
    });
  });
}
