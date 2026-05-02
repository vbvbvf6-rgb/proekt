// # static/script.js
const API = "";
const ACTIVE_TOKEN_KEY = "messenger_active_token";
const BANNED_WORDS = ["fuck", "shit", "damn", "bitch", "asshole", "bastard", "crap", "piss", "dick", "pussy", "cunt", "whore", "slut", "fag", "nigger", "chink", "gook", "kike", "spic", "wop", "dago", "coon", "jap", "kraut", "limey", "paki", "raghead", "wetback", "beaner", "cholo", "guido", "honky", "porch monkey", "sand n*****", "towelhead", "zipperhead"]; // Add more as needed
const state = {
  token: sessionStorage.getItem(ACTIVE_TOKEN_KEY) || "",
  user: null,
  rooms: [],
  users: [],
  currentRoomId: null,
  socket: null,
  pendingAttachment: null,
  typingTimer: null,
  pageFocused: true,
  participants: new Set(),
  friendRequests: { incoming: [], outgoing: [] },
  selectedGroupMembers: new Set(),
  currentChatTargetUserId: null,
  currentChatSettings: { alias: null, is_muted: false, is_blocked: false },
  peerConnection: null,
  localStream: null,
  remoteStream: null,
  currentCallType: null,
  searchTerm: "",
  currentCallPeerId: null,
  messageStatusById: {},
  incomingCall: null,
  pendingIceCandidates: [],
  viewedProfileUserId: null,
  ringtoneController: null,
  isMicMuted: false,
  isCameraMuted: false,
  isScreenSharing: false,
  qrLoginToken: null,
  isRecordingVoice: false,
  audioRecorder: null,
  audioStream: null,
  voiceRecordingUrl: null,
  currency: Number(localStorage.getItem("vaibgram_currency") || "0"),
  tasks: [
    { id: "task-add-friend", title: "Добавить друга", description: "Добавьте нового друга в список контактов.", completed: false },
    { id: "task-send-message", title: "Отправить сообщение", description: "Отправьте какое-либо сообщение в чате.", completed: false },
    { id: "task-create-room", title: "Создать комнату", description: "Создайте новую комнату или приватную группу.", completed: false },
  ],
  rewardClaimed: localStorage.getItem("vaibgram_tasks_rewarded") === "true",
  deepSeekEnabled: localStorage.getItem("deep_seek_enabled") !== "false",
  giftStore: [
    { id: "gift-heart", title: "Сердце", price: 20, description: "Отправьте тёплый подарок другу." },
    { id: "gift-stars", title: "Звездочка", price: 35, description: "Мерцающий подарок для беседы." },
    { id: "gift-fire", title: "Огонь", price: 50, description: "Яркий подарок для особого момента." },
  ],
  callConnectTimeout: null,
  isMobileChatView: false,
};

const MAX_IDLE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_VISIBLE_ACCOUNTS = 6;
const ACCOUNTS_KEY = "messenger_accounts";
const HIDDEN_MESSAGES_KEY = "messenger_hidden_messages";
const RINGTONE_KEY = "messenger_ringtone";

const el = {
  authModal: document.getElementById("authModal"),
  qrModal: document.getElementById("qrModal"),
  qrLoginBtn: document.getElementById("qrLoginBtn"),
  closeQrBtn: document.getElementById("closeQrBtn"),
  qrCodeContainer: document.getElementById("qrCodeContainer"),
  app: document.getElementById("app"),
  usernameInput: document.getElementById("usernameInput"),
  pinInput: document.getElementById("pinInput"),
  otpInput: document.getElementById("otpInput"),
  authError: document.getElementById("authError"),
  registerBtn: document.getElementById("registerBtn"),
  loginBtn: document.getElementById("loginBtn"),
  roomsList: document.getElementById("roomsList"),
  usersList: document.getElementById("usersList"),
  friendRequestsList: document.getElementById("friendRequestsList"),
  discoverUsersList: document.getElementById("discoverUsersList"),
  messages: document.getElementById("messages"),
  messageInput: document.getElementById("messageInput"),
  sendBtn: document.getElementById("sendBtn"),
  attachBtn: document.getElementById("attachBtn"),
  attachmentPreview: document.getElementById("attachmentPreview"),
  attachmentPreviewBody: document.getElementById("attachmentPreviewBody"),
  clearAttachmentPreviewBtn: document.getElementById("clearAttachmentPreviewBtn"),
  emojiBtn: document.getElementById("emojiBtn"),
  recordBtn: document.getElementById("recordBtn"),
  emojiPanel: document.getElementById("emojiPanel"),
  supportBtn: document.getElementById("supportBtn"),
  reportBugBtn: document.getElementById("reportBugBtn"),
  verifyQrBtn: document.getElementById("verifyQrBtn"),
  fileInput: document.getElementById("fileInput"),
  chatTitle: document.getElementById("chatTitle"),
  chatPreview: document.getElementById("chatPreview"),
  typingLabel: document.getElementById("typingLabel"),
  searchMessagesInput: document.getElementById("searchMessagesInput"),
  searchMessagesBtn: document.getElementById("searchMessagesBtn"),
  voiceCallBtn: document.getElementById("voiceCallBtn"),
  videoCallBtn: document.getElementById("videoCallBtn"),
  chatSettingsBtn: document.getElementById("chatSettingsBtn"),
  addRoomMemberBtn: document.getElementById("addRoomMemberBtn"),
  currentUserAvatar: document.getElementById("currentUserAvatar"),
  currentUserLabel: document.getElementById("currentUserLabel"),
  notifySound: document.getElementById("notifySound"),
  createRoomBtn: document.getElementById("createRoomBtn"),
  settingsBtn: document.getElementById("settingsBtn"),
  themeToggle: document.getElementById("themeToggle"),
  participantsBtn: document.getElementById("participantsBtn"),
  participantsPanel: document.getElementById("participantsPanel"),
  participantsList: document.getElementById("participantsList"),
  settingsModal: document.getElementById("settingsModal"),
  closeSettingsBtn: document.getElementById("closeSettingsBtn"),
  settingsAvatar: document.getElementById("settingsAvatar"),
  avatarInput: document.getElementById("avatarInput"),
  settingsUsernameInput: document.getElementById("settingsUsernameInput"),
  saveSettingsBtn: document.getElementById("saveSettingsBtn"),
  addAccountBtn: document.getElementById("addAccountBtn"),
  logoutBtn: document.getElementById("logoutBtn"),
  accountsList: document.getElementById("accountsList"),
  settingsError: document.getElementById("settingsError"),
  userProfileModal: document.getElementById("userProfileModal"),
  closeUserProfileBtn: document.getElementById("closeUserProfileBtn"),
  userProfileAvatar: document.getElementById("userProfileAvatar"),
  userProfileUsername: document.getElementById("userProfileUsername"),
  userProfileAliasWrap: document.getElementById("userProfileAliasWrap"),
  userProfileAlias: document.getElementById("userProfileAlias"),
  openProfileChatBtn: document.getElementById("openProfileChatBtn"),
  setup2faBtn: document.getElementById("setup2faBtn"),
  enable2faBtn: document.getElementById("enable2faBtn"),
  disable2faBtn: document.getElementById("disable2faBtn"),
  twofaCodeInput: document.getElementById("twofaCodeInput"),
  twofaSecret: document.getElementById("twofaSecret"),
  ringtoneSelect: document.getElementById("ringtoneSelect"),
  createGroupModal: document.getElementById("createGroupModal"),
  closeGroupBtn: document.getElementById("closeGroupBtn"),
  groupNameInput: document.getElementById("groupNameInput"),
  groupMembersList: document.getElementById("groupMembersList"),
  createGroupConfirmBtn: document.getElementById("createGroupConfirmBtn"),
  groupError: document.getElementById("groupError"),
  createRoomModal: document.getElementById("createRoomModal"),
  roomNameInput: document.getElementById("roomNameInput"),
  createRoomConfirmBtn: document.getElementById("createRoomConfirmBtn"),
  closeRoomBtn: document.getElementById("closeRoomBtn"),
  roomError: document.getElementById("roomError"),
  messageModal: document.getElementById("messageModal"),
  messageModalText: document.getElementById("messageModalText"),
  closeMessageBtn: document.getElementById("closeMessageBtn"),
  dialogModal: document.getElementById("dialogModal"),
  dialogModalTitle: document.getElementById("dialogModalTitle"),
  dialogModalText: document.getElementById("dialogModalText"),
  dialogModalInput: document.getElementById("dialogModalInput"),
  dialogConfirmBtn: document.getElementById("dialogConfirmBtn"),
  dialogCancelBtn: document.getElementById("dialogCancelBtn"),
  deleteAccountBtn: document.getElementById("deleteAccountBtn"),
  chatSettingsModal: document.getElementById("chatSettingsModal"),
  closeChatSettingsBtn: document.getElementById("closeChatSettingsBtn"),
  chatAliasInput: document.getElementById("chatAliasInput"),
  saveChatSettingsBtn: document.getElementById("saveChatSettingsBtn"),
  muteUserBtn: document.getElementById("muteUserBtn"),
  blockUserBtn: document.getElementById("blockUserBtn"),
  clearChatBtn: document.getElementById("clearChatBtn"),
  chatSettingsError: document.getElementById("chatSettingsError"),
  chatSettingsTitle: document.getElementById("chatSettingsTitle"),
  callModal: document.getElementById("callModal"),
  callTitle: document.getElementById("callTitle"),
  callControls: document.querySelector(".call-controls"),
  callActions: document.querySelector(".call-actions"),
  callStatus: document.getElementById("callStatus"),
  endCallBtn: document.getElementById("endCallBtn"),
  acceptCallBtn: document.getElementById("acceptCallBtn"),
  rejectCallBtn: document.getElementById("rejectCallBtn"),
  localVideo: document.getElementById("localVideo"),
  remoteVideo: document.getElementById("remoteVideo"),
  deleteConfirmModal: document.getElementById("deleteConfirmModal"),
  deleteForMeBtn: document.getElementById("deleteForMeBtn"),
  deleteForAllBtn: document.getElementById("deleteForAllBtn"),
  deleteCancelBtn: document.getElementById("deleteCancelBtn"),
  toggleMicBtn: document.getElementById("toggleMicBtn"),
  toggleCameraBtn: document.getElementById("toggleCameraBtn"),
  toggleScreenBtn: document.getElementById("toggleScreenBtn"),
  mobileBackBtn: document.getElementById("mobileBackBtn"),
  economyBtn: document.getElementById("economyBtn"),
  economyModal: document.getElementById("economyModal"),
  closeEconomyBtn: document.getElementById("closeEconomyBtn"),
  ageConfirmModal: document.getElementById("ageConfirmModal"),
  ageInput: document.getElementById("ageInput"),
  confirmAgeBtn: document.getElementById("confirmAgeBtn"),
  ageError: document.getElementById("ageError"),
};

function authHeaders() {
  return {
    Authorization: `Bearer ${state.token}`,
  };
}

function touchActivity() {
  localStorage.setItem("lastUsedAt", String(Date.now()));
}

function setActiveToken(token) {
  if (!token) {
    sessionStorage.removeItem(ACTIVE_TOKEN_KEY);
    return;
  }
  sessionStorage.setItem(ACTIVE_TOKEN_KEY, token);
}

function getStoredAccounts() {
  try {
    const raw = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((acc) => acc && typeof acc.token === "string" && acc.token.trim());
  } catch {
    return [];
  }
}

function saveStoredAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function getVisibleAccounts() {
  const now = Date.now();
  return getStoredAccounts()
    .sort((a, b) => (b.last_used_at || 0) - (a.last_used_at || 0))
    .filter((acc) => acc.token === state.token || now - (acc.last_used_at || 0) <= MAX_IDLE_MS)
    .slice(0, MAX_VISIBLE_ACCOUNTS);
}

function removeStoredAccount(token) {
  const accounts = getStoredAccounts().filter((acc) => acc.token !== token);
  saveStoredAccounts(accounts);
  return accounts;
}

function upsertCurrentAccount() {
  if (!state.token || !state.user) return;
  const accounts = getStoredAccounts().filter((acc) => acc.user_id !== state.user.id);
  accounts.unshift({
    token: state.token,
    user_id: state.user.id,
    username: state.user.username,
    avatar_url: state.user.avatar_url,
    last_used_at: Date.now(),
  });
  saveStoredAccounts(accounts.slice(0, MAX_VISIBLE_ACCOUNTS));
}

function isImageAttachment(attachment) {
  return attachment?.attachment_type === "image";
}

function renderAttachmentPreview() {
  if (!el.attachmentPreview || !el.attachmentPreviewBody) return;
  if (!state.pendingAttachment) {
    el.attachmentPreview.classList.add("hidden");
    el.attachmentPreviewBody.innerHTML = "";
    return;
  }
  const attachment = state.pendingAttachment;
  let preview = "";
  if (attachment.attachment_type === "image") {
    preview = `<img src="${attachment.attachment_url}" alt="${escapeHtml(attachment.attachment_name || "image")}">`;
  } else if (attachment.attachment_type === "video") {
    preview = `<video controls src="${attachment.attachment_url}"></video>`;
  } else if (attachment.attachment_type === "audio") {
    preview = `<audio controls src="${attachment.attachment_url}"></audio>`;
  } else {
    preview = `<i class="fa-solid ${getFileIcon(attachment.attachment_name)}"></i>`;
  }
  const typeLabel = attachment.attachment_type === "image"
    ? "Фото готово к отправке"
    : attachment.attachment_type === "video"
      ? "Видео готово к отправке"
      : attachment.attachment_type === "audio"
        ? "Голосовое сообщение готово к отправке"
        : "Файл готов к отправке";
  el.attachmentPreviewBody.innerHTML = `
    ${preview}
    <div class="attachment-preview-meta">
      <div class="attachment-preview-name">${escapeHtml(attachment.attachment_name || "attachment")}</div>
      <div class="attachment-preview-type">${typeLabel}</div>
    </div>
  `;
  el.attachmentPreview.classList.remove("hidden");
}

function clearPendingAttachment() {
  state.pendingAttachment = null;
  renderAttachmentPreview();
}

function getSelectedRingtone() {
  return localStorage.getItem(RINGTONE_KEY) || "classic";
}

function saveSelectedRingtone(value) {
  localStorage.setItem(RINGTONE_KEY, value || "classic");
}

function stopRingtone() {
  if (state.ringtoneController?.stop) {
    state.ringtoneController.stop();
  }
  state.ringtoneController = null;
}

function createToneController(sequence, options = {}) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return { stop() {} };
  const ctx = new AudioContextClass();
  let stopped = false;
  let timeoutId = null;
  const gain = ctx.createGain();
  gain.gain.value = options.volume ?? 0.04;
  gain.connect(ctx.destination);

  const playStep = (index = 0) => {
    if (stopped) return;
    const step = sequence[index % sequence.length];
    if (!step) return;
    if (step.freq) {
      const osc = ctx.createOscillator();
      osc.type = step.type || "sine";
      osc.frequency.value = step.freq;
      osc.connect(gain);
      osc.start();
      osc.stop(ctx.currentTime + step.duration / 1000);
    }
    timeoutId = setTimeout(() => playStep(index + 1), step.duration);
  };

  ctx.resume?.().catch(() => {});
  playStep();

  return {
    stop() {
      stopped = true;
      if (timeoutId) clearTimeout(timeoutId);
      gain.disconnect();
      ctx.close?.().catch(() => {});
    },
  };
}

function playCallerRingback() {
  stopRingtone();
  state.ringtoneController = createToneController([
    { freq: 440, duration: 900, type: "sine" },
    { duration: 500 },
    { freq: 440, duration: 900, type: "sine" },
    { duration: 1400 },
  ], { volume: 0.035 });
}

function playIncomingRingtone() {
  stopRingtone();
  const preset = getSelectedRingtone();
  const presets = {
    classic: [
      { freq: 659, duration: 280, type: "triangle" },
      { duration: 80 },
      { freq: 784, duration: 280, type: "triangle" },
      { duration: 120 },
      { freq: 659, duration: 280, type: "triangle" },
      { duration: 900 },
    ],
    digital: [
      { freq: 880, duration: 180, type: "square" },
      { duration: 70 },
      { freq: 988, duration: 180, type: "square" },
      { duration: 70 },
      { freq: 1047, duration: 180, type: "square" },
      { duration: 850 },
    ],
    soft: [
      { freq: 523, duration: 340, type: "sine" },
      { duration: 90 },
      { freq: 659, duration: 340, type: "sine" },
      { duration: 90 },
      { freq: 784, duration: 340, type: "sine" },
      { duration: 1100 },
    ],
  };
  state.ringtoneController = createToneController(presets[preset] || presets.classic, { volume: 0.045 });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatError(error) {
  if (!error) return "Неизвестная ошибка";
  if (typeof error === "string") return error;
  if (error.message) return error.message;
  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

function setCallInterface(incoming = false) {
  if (el.callControls) el.callControls.classList.toggle("hidden", incoming);
  if (el.callActions) el.callActions.classList.toggle("hidden", !incoming);
}

function highlightMessageText(text) {
  const safe = escapeHtml(text || "");
  if (!state.searchTerm) return safe;
  const pattern = new RegExp(`(${escapeRegExp(state.searchTerm)})`, "gi");
  return safe.replace(pattern, '<mark class="msg-highlight">$1</mark>');
}

function statusIcon(status) {
  if (status === "failed") return '<span class="msg-status failed">🕒</span>';
  if (status === "read") return '<span class="msg-status read">✓✓</span>';
  return '<span class="msg-status sent">✓</span>';
}

function deepSeekScan(text) {
  if (!text) return "";
  const lower = text.toLowerCase();
  const suspicious = ["мошен", "лохотрон", "шахра", "террор", "бомба", "опасн", "угроз", "взрыв", "этокс", "адрес", "карта", "номер карты", "парол"].find((word) => lower.includes(word));
  if (suspicious) return "Deep Seek: возможный сомнительный текст обнаружен";
  if (BANNED_WORDS.some((word) => lower.includes(word))) {
    return "Deep Seek: найдено нецензурное содержание";
  }
  return "";
}

function saveEconomyState() {
  localStorage.setItem("vaibgram_currency", String(state.currency));
  localStorage.setItem("vaibgram_tasks_rewarded", String(state.rewardClaimed));
  localStorage.setItem("vaibgram_tasks", JSON.stringify(state.tasks));
  localStorage.setItem("vaibgram_gifts", JSON.stringify(state.giftStore));
  localStorage.setItem("deep_seek_enabled", String(state.deepSeekEnabled));
}

function loadEconomyState() {
  state.currency = Number(localStorage.getItem("vaibgram_currency") || "0");
  state.rewardClaimed = localStorage.getItem("vaibgram_tasks_rewarded") === "true";
  try {
    const savedTasks = JSON.parse(localStorage.getItem("vaibgram_tasks") || "[]");
    if (Array.isArray(savedTasks) && savedTasks.length === state.tasks.length) {
      state.tasks = savedTasks;
    }
  } catch {
    // ignore invalid stored tasks
  }
  try {
    const savedGifts = JSON.parse(localStorage.getItem("vaibgram_gifts") || "[]");
    if (Array.isArray(savedGifts)) {
      state.giftStore = state.giftStore.map((gift) => {
        const saved = savedGifts.find((item) => item.id === gift.id);
        return saved ? { ...gift, purchased: saved.purchased } : gift;
      });
    }
  } catch {
    // ignore invalid stored gifts
  }
  state.deepSeekEnabled = localStorage.getItem("deep_seek_enabled") !== "false";
}

function renderWallet() {
  const balanceEl = document.getElementById("currencyBalance");
  const currentLabel = document.getElementById("currentRingtoneLabel");
  if (balanceEl) balanceEl.textContent = String(state.currency);
  if (currentLabel) currentLabel.textContent = el.ringtoneSelect?.value || "Classic";
}

function renderTasks() {
  const tasksList = document.getElementById("tasksList");
  if (!tasksList) return;
  tasksList.innerHTML = "";
  state.tasks.forEach((task) => {
    const item = document.createElement("div");
    item.className = `task-item ${task.completed ? "completed" : ""}`;
    item.innerHTML = `
      <div>
        <strong>${escapeHtml(task.title)}</strong>
        <small>${escapeHtml(task.description)}</small>
      </div>
      <button class="btn ${task.completed ? "state-btn" : "primary"}" ${task.completed ? "disabled" : ""}>
        ${task.completed ? "Выполнено" : "Выполнить"}
      </button>
    `;
    if (!task.completed) {
      item.querySelector("button").onclick = () => claimTask(task.id);
    }
    tasksList.appendChild(item);
  });
}

function renderGiftStore() {
  const giftStoreList = document.getElementById("giftStoreList");
  if (!giftStoreList) return;
  giftStoreList.innerHTML = "";
  state.giftStore.forEach((gift) => {
    const item = document.createElement("div");
    item.className = `gift-item ${gift.purchased ? "purchased" : ""}`;
    item.innerHTML = `
      <div>
        <strong>${escapeHtml(gift.title)}</strong>
        <small>${escapeHtml(gift.description)}</small>
      </div>
      <button class="btn ${gift.purchased ? "state-btn" : "primary"}" ${gift.purchased ? "disabled" : ""}>
        ${gift.purchased ? "Подарено" : `Купить ${gift.price}`}
      </button>
    `;
    if (!gift.purchased) {
      item.querySelector("button").onclick = () => purchaseGift(gift.id);
    }
    giftStoreList.appendChild(item);
  });
}

function claimTask(taskId) {
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task || task.completed) return;
  task.completed = true;
  renderTasks();
  if (state.tasks.every((item) => item.completed) && !state.rewardClaimed) {
    state.currency += 10;
    state.rewardClaimed = true;
    saveEconomyState();
    renderWallet();
    showMessageModal("Поздравляем! Вы получили 10 валюты за выполнение всех заданий.");
  } else {
    saveEconomyState();
    showMessageModal("Задание отмечено как выполненное.");
  }
}

function purchaseGift(giftId) {
  const gift = state.giftStore.find((item) => item.id === giftId);
  if (!gift || gift.purchased) return;
  if (state.currency < gift.price) {
    showMessageModal("Недостаточно валюты. Выполните задания или купите валюту.");
    return;
  }
  state.currency -= gift.price;
  gift.purchased = true;
  saveEconomyState();
  renderWallet();
  renderGiftStore();
  showMessageModal(`Вы купили подарок «${gift.title}». Отправьте его собеседнику!`);
}

function buyCurrency() {
  state.currency += 10;
  saveEconomyState();
  renderWallet();
  showMessageModal("Вы приобрели 10 валюты. Спасибо за поддержку Vaibgram!");
}

function showDeepSeekModal() {
  const modal = document.getElementById("deepSeekModal");
  if (!modal) return;
  modal.classList.remove("hidden");
}

function closeDeepSeekModal() {
  const modal = document.getElementById("deepSeekModal");
  if (!modal) return;
  modal.classList.add("hidden");
}

function enableDeepSeek() {
  state.deepSeekEnabled = true;
  saveEconomyState();
  closeDeepSeekModal();
  showMessageModal("Deep Seek теперь работает: чаты проверяются автоматически.");
}

function maybeShowDeepSeek() {
  if (!localStorage.getItem("deep_seek_enabled")) {
    state.deepSeekEnabled = true;
    saveEconomyState();
    showDeepSeekModal();
  }
}

function openEconomy() {
  if (!el.economyModal) return;
  renderEconomyPanels();
  el.economyModal.classList.remove("hidden");
}

function closeEconomy() {
  if (!el.economyModal) return;
  el.economyModal.classList.add("hidden");
}

function openAgeModal() {
  if (!el.ageConfirmModal) return;
  el.ageError.textContent = "";
  el.ageInput.value = "";
  el.ageConfirmModal.classList.remove("hidden");
  el.authModal.classList.add("hidden");
  el.app.classList.add("hidden");
}

function closeAgeModal() {
  if (!el.ageConfirmModal) return;
  el.ageConfirmModal.classList.add("hidden");
}

function confirmAge() {
  const age = Number(el.ageInput.value.trim());
  if (!age || age < 1) {
    el.ageError.textContent = "Введите корректный возраст.";
    return;
  }
  if (age < 18) {
    el.ageError.textContent = "Доступ разрешён только пользователям 18+.";
    return;
  }
  localStorage.setItem("vaibgram_age_confirmed", "true");
  closeAgeModal();
  if (state.token) {
    bootstrap().catch(() => {});
  } else {
    el.authModal.classList.remove("hidden");
  }
}

function showDeepSeekInfo() {
  showMessageModal("Deep Seek — безопасный помощник в вашем списке контактов.");
}

function toggleEmojiPanel() {
  if (!el.emojiPanel) return;
  const visible = el.emojiPanel.classList.toggle("hidden");
  if (!visible) {
    renderEmojiPicker();
  }
}

function showSupport() {
  showMessageModal("Support: напишите на support@vaibgram.example или откройте чат поддержки. Мы готовы помочь с любыми вопросами.");
}

function showReportBug() {
  showMessageModal("Report Bug: опишите проблему и отправьте нам на bug@vaibgram.example. Спасибо за помощь в улучшении сервиса.");
}

function toggleVoiceRecording() {
  if (state.isRecordingVoice) {
    stopVoiceRecording();
  } else {
    startVoiceRecording();
  }
}

async function startVoiceRecording() {
  if (!navigator.mediaDevices?.getUserMedia) {
    showMessageModal("Ваш браузер не поддерживает запись голоса.");
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    state.audioStream = stream;
    state.audioRecorder = recorder;
    state.audioRecorder.audioChunks = [];
    state.audioRecorder.ondataavailable = (event) => {
      if (event.data.size) {
        state.audioRecorder.audioChunks.push(event.data);
      }
    };
    state.audioRecorder.onstop = async () => {
      const blob = new Blob(state.audioRecorder.audioChunks, { type: "audio/webm" });
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result;
        state.pendingAttachment = {
          attachment_type: "audio",
          attachment_url: dataUrl,
          attachment_name: `voice-${Date.now()}.webm`,
        };
        renderAttachmentPreview();
      };
      reader.readAsDataURL(blob);
      if (state.audioStream) {
        state.audioStream.getTracks().forEach((track) => track.stop());
        state.audioStream = null;
      }
      state.isRecordingVoice = false;
      if (el.recordBtn) {
        el.recordBtn.classList.remove("recording");
      }
    };
    state.audioRecorder.start();
    state.isRecordingVoice = true;
    if (el.recordBtn) el.recordBtn.classList.add("recording");
    showMessageModal("Запись начата. Нажмите кнопку ещё раз, чтобы остановить запись.");
  } catch (err) {
    showMessageModal(`Не удалось начать запись: ${formatError(err)}`);
  }
}

function stopVoiceRecording() {
  if (state.audioRecorder && state.audioRecorder.state === "recording") {
    state.audioRecorder.stop();
  }
}

function renderEmojiPicker() {
  if (!el.emojiPanel) return;
  const emojis = ["😀", "😂", "😍", "😎", "😢", "🤯", "🔥", "🎉", "❤️", "👍"];
  el.emojiPanel.innerHTML = emojis.map((emoji) => `<button type="button" class="picker-item">${emoji}</button>`).join("");
  el.emojiPanel.querySelectorAll(".picker-item").forEach((button) => {
    button.addEventListener("click", () => {
      el.messageInput.value += button.textContent;
      el.messageInput.focus();
    });
  });
}

function renderEconomyPanels() {
  renderWallet();
  renderTasks();
  renderGiftStore();
}

function clearPendingAttachment() {
  if (state.voiceRecordingUrl) {
    URL.revokeObjectURL(state.voiceRecordingUrl);
    state.voiceRecordingUrl = null;
  }
  state.pendingAttachment = null;
  if (el.attachmentPreview) {
    el.attachmentPreview.classList.add("hidden");
  }
  if (el.attachmentPreviewBody) {
    el.attachmentPreviewBody.innerHTML = "";
  }
}

function toggleIncomingButtons(show) {
  if (!el.acceptCallBtn || !el.rejectCallBtn) return;
  el.acceptCallBtn.classList.toggle("hidden", !show);
  el.rejectCallBtn.classList.toggle("hidden", !show);
  setCallInterface(show);
}

function getUserLabel(user) {
  return user?.alias || user?.username || "Unknown";
}

function getActualUserLabel(user) {
  return user?.username || "Unknown";
}

function isMobileViewport() {
  return window.matchMedia("(max-width: 900px)").matches;
}

function setMobileChatView(active) {
  state.isMobileChatView = Boolean(active) && isMobileViewport();
  if (el.app) {
    el.app.classList.toggle("chat-view-active", state.isMobileChatView);
  }
  if (el.mobileBackBtn) {
    el.mobileBackBtn.classList.toggle("hidden", !state.isMobileChatView);
  }
}

function attachProfileOpenHandler(node, userId) {
  if (!node || !userId) return;
  node.addEventListener("click", (e) => {
    e.stopPropagation();
    openUserProfile(userId);
  });
}

function getHiddenMessageIds() {
  try {
    return JSON.parse(localStorage.getItem(HIDDEN_MESSAGES_KEY) || "[]");
  } catch {
    return [];
  }
}

function censorMessage(text) {
  let censored = text;
  BANNED_WORDS.forEach(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    censored = censored.replace(regex, '*'.repeat(word.length));
  });
  return censored;
}

function isEnglishOnly(text) {
  return /^[a-zA-Z0-9\s]+$/.test(text);
}

function hideMessageForMe(messageId) {
  const ids = new Set(getHiddenMessageIds());
  ids.add(String(messageId));
  localStorage.setItem(HIDDEN_MESSAGES_KEY, JSON.stringify(Array.from(ids)));
}

function isHiddenMessage(messageId) {
  const ids = getHiddenMessageIds();
  return ids.includes(String(messageId));
}

async function request(path, options = {}) {
  const res = await fetch(`${API}${path}`, options);
  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    const err = new Error(payload.detail || "Request error");
    err.status = res.status;
    throw err;
  }
  return res.json();
}

function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.body.setAttribute("data-theme", theme);
  localStorage.setItem("theme", theme);
  if (el.themeToggle) {
    el.themeToggle.innerHTML = theme === "dark"
      ? '<i class="fa-solid fa-sun"></i>'
      : '<i class="fa-solid fa-moon"></i>';
    el.themeToggle.title = theme === "dark" ? "Светлая тема" : "Тёмная тема";
  }
}

function initTheme() {
  const savedTheme = localStorage.getItem("theme");
  const defaultTheme = window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  setTheme(savedTheme || defaultTheme);
}

async function openQrModal() {
  try {
    el.qrCodeContainer.innerHTML = `<div class="qr-loading">Генерируется QR-код...</div>`;
    el.qrModal.classList.remove("hidden");
    const data = await request("/qr-login");
    state.qrLoginToken = data.token;
    el.qrCodeContainer.innerHTML = `<img src="${data.qr_base64}" alt="QR Code" />`;
    const verifyBtn = document.getElementById("verifyQrBtn");
    if (verifyBtn) {
      verifyBtn.classList.remove("hidden");
    }
  } catch (e) {
    el.qrCodeContainer.textContent = "Не удалось загрузить QR-код. Попробуйте снова.";
    console.error(e);
  }
}

function closeQrModal() {
  el.qrModal.classList.add("hidden");
  el.qrCodeContainer.innerHTML = "";
  state.qrLoginToken = null;
  const verifyBtn = document.getElementById("verifyQrBtn");
  if (verifyBtn) verifyBtn.classList.add("hidden");
}

async function verifyQrLoginPrompt() {
  if (!state.qrLoginToken) {
    showMessageModal("QR токен недоступен. Пожалуйста, обновите страницу и повторите попытку.");
    return;
  }
  const username = prompt("Введите username для входа по QR:");
  if (!username) return;
  const pin = prompt("Введите PIN (5 цифр):");
  if (!pin) return;
  try {
    const data = await request("/qr-login/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: state.qrLoginToken, username: username.trim(), pin: pin.trim() }),
    });
    if (data.token) {
      setActiveToken(data.token);
      state.token = data.token;
      state.user = data.user;
      closeQrModal();
      await bootstrap();
      showMessageModal("QR вход выполнен. Добро пожаловать!");
    } else {
      showMessageModal("Не удалось выполнить вход по QR. Проверьте данные.");
    }
  } catch (err) {
    showMessageModal(`QR вход не выполнен: ${formatError(err)}`);
  }
}

function showMessageModal(message) {
  if (!el.messageModal || !el.messageModalText) {
    console.log(message);
    return;
  }
  el.messageModalText.textContent = message;
  el.messageModal.classList.remove("hidden");
}

let dialogResolver = null;

function closeMessageModal() {
  if (el.messageModal) {
    el.messageModal.classList.add("hidden");
  }
}

async function showDialog({ title = "Подтвердите", message = "", type = "confirm", placeholder = "" } = {}) {
  return new Promise((resolve) => {
    if (!el.dialogModal) {
      resolve(type === "prompt" ? null : false);
      return;
    }
    el.dialogModalTitle.textContent = title;
    el.dialogModalText.textContent = message;
    el.dialogModalInput.value = "";
    el.dialogModalInput.placeholder = placeholder;
    el.dialogModalInput.style.display = type === "prompt" ? "block" : "none";
    el.dialogModal.classList.remove("hidden");
    dialogResolver = resolve;
  });
}

function closeDialog(result) {
  if (el.dialogModal) {
    el.dialogModal.classList.add("hidden");
  }
  if (dialogResolver) {
    dialogResolver(result);
    dialogResolver = null;
  }
}

window.alert = showMessageModal;

async function auth(mode) {
  const username = el.usernameInput.value.trim();
  const pin = el.pinInput.value.trim();
  const otp = el.otpInput?.value.trim() || "";
  if (!username || !/^\d{5}$/.test(pin)) {
    el.authError.textContent = "Введите username и PIN из 5 цифр";
    return;
  }
  if (mode === "register" && !isEnglishOnly(username)) {
    el.authError.textContent = "Username должен содержать только английские буквы и цифры. Рекомендуем использовать имя ник на английском.";
    return;
  }
  try {
    const data = await request(`/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, pin, otp: otp || null }),
    });
    state.token = data.token;
    state.user = data.user;
    setActiveToken(state.token);
    upsertCurrentAccount();
    touchActivity();
    el.authError.textContent = "";
    await bootstrap();
  } catch (e) {
    el.authError.textContent = e.message;
  }
}

async function loadMe() {
  state.user = await request("/me", { headers: authHeaders() });
  el.currentUserLabel.textContent = `@${state.user.username}`;
  if (el.currentUserAvatar) {
    el.currentUserAvatar.src = state.user.avatar_url || "/static/assets/default-avatar.svg";
  }
}

async function loadRooms() {
  state.rooms = await request("/rooms", { headers: authHeaders() });
  renderRooms();
}

async function loadUsers() {
  state.users = await request("/users", { headers: authHeaders() });
  if (!state.users.some((u) => u.username === "Deep Seek" || u.username === "DeepSeek")) {
    state.users.unshift({
      id: -999,
      username: "Deep Seek",
      alias: "Deep Seek",
      avatar_url: "/static/assets/default-avatar.svg",
      is_online: true,
      is_friend: true,
      is_deepseek: true,
      is_direct: false,
    });
  }
  renderUsers();
}

async function loadFriendRequests() {
  state.friendRequests = await request("/friends/requests", { headers: authHeaders() });
  renderFriendRequests();
}

function getRoomType(room) {
  if (!room) return "channel";
  if (room.is_direct) return "direct";
  if (room.is_private) return "group";
  return "channel";
}

function roomTypeLabel(room) {
  const type = getRoomType(room);
  if (type === "direct") return "Личный";
  if (type === "group") return "Группа";
  return "Канал";
}

function roomTypeIcon(room) {
  const type = getRoomType(room);
  if (type === "direct") return "fa-user";
  if (type === "group") return "fa-users";
  return "fa-hashtag";
}

function roomDisplayName(room) {
  if (room.is_direct) {
    const ids = room.name.replace("dm:", "").split(":").map(Number);
    const targetId = ids.find((id) => id !== state.user.id);
    const target = state.users.find((u) => u.id === targetId);
    return target ? `@ ${getUserLabel(target)}` : "Direct";
  }
  return `${room.is_private ? "👥" : "#"} ${room.name}`;
}

function resetRoomUnread(roomId) {
  const room = state.rooms.find((r) => r.id === roomId);
  if (room) {
    room.unread_count = 0;
  }
}

function incrementRoomUnread(roomId) {
  const room = state.rooms.find((r) => r.id === roomId);
  if (!room) return;
  room.unread_count = (room.unread_count || 0) + 1;
}

function renderRooms() {
  el.roomsList.innerHTML = "";
  // Filter out direct message rooms from the main list
  const filteredRooms = state.rooms.filter((r) => !r.is_direct);
  
  if (!filteredRooms.length) {
    const empty = document.createElement("div");
    empty.className = "list-item";
    empty.innerHTML = '<span>Нет комнат. Создай новую!</span>';
    el.roomsList.appendChild(empty);
    return;
  }
  
  filteredRooms.forEach((room) => {
    const item = document.createElement("div");
    item.key = `room-${room.id}`; // Add key for stable DOM references
    item.className = `list-item ${state.currentRoomId === room.id ? "active" : ""}`;
    const unread = room.unread_count ? `<span class="room-badge">${room.unread_count}</span>` : "";
    item.innerHTML = `
      <span class="room-type-icon"><i class="fa-solid ${roomTypeIcon(room)}"></i></span>
      <div style="flex:1; display:flex; align-items:center; gap:8px;">
        <span>${escapeHtml(roomDisplayName(room))}</span>
        ${unread}
      </div>
      <small style="color: var(--muted); margin-left:auto;">${roomTypeLabel(room)}</small>
    `;
    item.onclick = () => openRoom(room.id);
    el.roomsList.appendChild(item);
  });
}

function renderUsers() {
  el.usersList.innerHTML = "";
  el.discoverUsersList.innerHTML = "";
  const friends = state.users.filter((u) => u.is_friend);
  const discover = state.users.filter((u) => !u.is_friend);

  friends.forEach((user) => {
    const item = document.createElement("div");
    item.key = `friend-${user.id}`; // Add key for stable DOM references
    item.className = "list-item user-item";
    item.innerHTML = `
      <span class="status-dot ${user.is_online ? "online" : ""}"></span>
      <img class="avatar" src="${user.avatar_url}" alt="">
      <div class="user-main">
        <div class="user-name">${escapeHtml(getUserLabel(user))}</div>
        <small>${user.is_deepseek ? "Deep Seek" : user.is_online ? "online" : "offline"}</small>
      </div>
    `;
    const avatarNode = item.querySelector(".avatar");
    if (!user.is_deepseek) {
      attachProfileOpenHandler(avatarNode, user.id);
      attachProfileOpenHandler(item.querySelector(".user-name"), user.id);
      item.onclick = () => createDirect(user.id);
    } else {
      if (avatarNode) avatarNode.style.cursor = "pointer";
      item.onclick = () => openDeepSeekChat();
    }
    el.usersList.appendChild(item);
  });

  // Add search box for discovering friends
  const searchContainer = document.createElement("div");
  searchContainer.className = "discover-search";
  searchContainer.innerHTML = `
    <input type="text" id="discoverSearchInput" placeholder="Поиск по нику..." class="discover-search-input" />
  `;
  el.discoverUsersList.appendChild(searchContainer);
  
  const searchInput = searchContainer.querySelector("#discoverSearchInput");
  let displayedUsers = discover;
  
  searchInput.addEventListener("input", (e) => {
    const searchTerm = e.target.value.toLowerCase();
    displayedUsers = discover.filter((u) => u.username.toLowerCase().includes(searchTerm));
    renderDiscoverUsers(displayedUsers);
  });

  renderDiscoverUsers(discover);
}

function renderDiscoverUsers(usersList) {
  // Keep the search input and clear the rest
  const searchInput = document.getElementById("discoverSearchInput");
  el.discoverUsersList.innerHTML = ``;
  if (searchInput || usersList.length) {
    const searchContainer = document.createElement("div");
    searchContainer.className = "discover-search";
    searchContainer.innerHTML = `
      <input type="text" id="discoverSearchInput" placeholder="Поиск по нику..." class="discover-search-input" />
    `;
    el.discoverUsersList.appendChild(searchContainer);
    const newSearchInput = searchContainer.querySelector("#discoverSearchInput");
    newSearchInput.addEventListener("input", (e) => {
      const term = e.target.value.toLowerCase();
      const filtered = state.users.filter((u) => !u.is_friend && u.username.toLowerCase().includes(term));
      renderDiscoverUsersContent(filtered);
    });
  }
  renderDiscoverUsersContent(usersList);
}

function renderDiscoverUsersContent(usersList) {
  const container = el.discoverUsersList;
  // Remove previous user items but keep search
  const items = container.querySelectorAll(".list-item");
  items.forEach((item) => item.remove());
  
  usersList.forEach((user) => {
    const item = document.createElement("div");
    item.className = "list-item user-item";
    const action = user.request_outgoing
      ? '<button type="button" class="mini-btn state-btn" disabled><i class="fa-solid fa-clock"></i> Отправлено</button>'
      : user.request_incoming
        ? '<button type="button" class="mini-btn state-btn incoming" disabled><i class="fa-solid fa-envelope"></i> Входящая</button>'
        : '<button type="button" class="mini-btn add-friend-btn"><i class="fa-solid fa-user-plus"></i> Добавить</button>';
    item.innerHTML = `
      <img class="avatar" src="${user.avatar_url}" alt="">
      <div class="user-main">
        <div class="user-name">${escapeHtml(getUserLabel(user))}</div>
        <small>${user.is_online ? "online" : "offline"}</small>
      </div>
      ${action}
    `;
    attachProfileOpenHandler(item.querySelector(".avatar"), user.id);
    attachProfileOpenHandler(item.querySelector(".user-name"), user.id);
    const button = item.querySelector(".mini-btn");
    if (button && !button.disabled) {
      button.onclick = async (e) => {
        e.stopPropagation();
        try {
          await request("/friends/request", {
            method: "POST",
            headers: { ...authHeaders(), "Content-Type": "application/json" },
            body: JSON.stringify({ target_user_id: user.id }),
          });
          button.disabled = true;
          button.classList.remove("add-friend-btn");
          button.classList.add("state-btn");
          button.innerHTML = '<i class="fa-solid fa-clock"></i> Отправлено';
          await refreshSocialData();
        } catch (err) {
          alert(`Не удалось отправить заявку: ${err.message}`);
        }
      };
    }
    el.discoverUsersList.appendChild(item);
  });
  
  if (!usersList.length) {
    const empty = document.createElement("div");
    empty.className = "list-item";
    empty.innerHTML = '<span>Новых пользователей пока нет.</span>';
    el.discoverUsersList.appendChild(empty);
  }
  renderParticipants();
  renderGroupMembersPicker();
}

function openImagePreview(src) {
  if (!src) return;
  const previewWindow = window.open("", "_blank", "noopener,noreferrer,width=640,height=560");
  if (previewWindow) {
    previewWindow.document.write(`
      <style>body{margin:0;background:#111;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;}img{max-width:100%;max-height:100%;object-fit:contain;}</style>
      <img src="${src}" alt="Preview" />
    `);
  }
}

function openUserProfile(userId) {
  const user = state.users.find((u) => u.id === userId);
  if (!user || !el.userProfileModal) return;
  state.viewedProfileUserId = userId;
  el.userProfileAvatar.src = user.avatar_url || "/static/assets/default-avatar.svg";
  el.userProfileUsername.textContent = `@${getActualUserLabel(user)}`;
  if (user.alias && user.alias.trim() && user.alias !== user.username) {
    el.userProfileAlias.textContent = user.alias;
    el.userProfileAliasWrap.classList.remove("hidden");
  } else {
    el.userProfileAlias.textContent = "-";
    el.userProfileAliasWrap.classList.add("hidden");
  }
  el.userProfileModal.classList.remove("hidden");
}

function closeUserProfile() {
  state.viewedProfileUserId = null;
  el.userProfileModal?.classList.add("hidden");
}

async function openChatFromProfile() {
  if (!state.viewedProfileUserId) return;
  const userId = state.viewedProfileUserId;
  closeUserProfile();
  await createDirect(userId);
}

function renderAccountsList() {
  if (!el.accountsList) return;
  el.accountsList.innerHTML = "";
  const accounts = getVisibleAccounts();
  if (!accounts.length) {
    const item = document.createElement("div");
    item.className = "list-item";
    item.textContent = "Сохраненных аккаунтов пока нет";
    el.accountsList.appendChild(item);
    return;
  }
  accounts.forEach((acc) => {
    const item = document.createElement("div");
    item.className = "list-item account-item";
    item.innerHTML = `
      <div class="account-meta">
        <img class="avatar" src="${acc.avatar_url || "/static/assets/default-avatar.svg"}" alt="">
        <div class="user-main">
          <div class="user-name">${escapeHtml(acc.username || "Unknown")}</div>
          <small>${acc.token === state.token ? "Текущий аккаунт" : "Нажми, чтобы войти"}</small>
        </div>
      </div>
      <button type="button" class="mini-btn switch-btn">${acc.token === state.token ? "Активен" : "Войти"}</button>
    `;
    const btn = item.querySelector(".switch-btn");
    if (acc.token !== state.token) {
      btn.onclick = async () => {
        await switchAccount(acc.token);
      };
    } else {
      btn.disabled = true;
      btn.classList.add("state-btn");
    }
    el.accountsList.appendChild(item);
  });
}

function renderFriendRequests() {
  el.friendRequestsList.innerHTML = "";
  if (!state.friendRequests.incoming.length && !state.friendRequests.outgoing.length) {
    const item = document.createElement("div");
    item.className = "list-item";
    item.textContent = "Пока нет заявок";
    el.friendRequestsList.appendChild(item);
    return;
  }

  state.friendRequests.incoming.forEach((req) => {
    const item = document.createElement("div");
    item.className = "list-item";
    item.innerHTML = `
      <div style="flex:1">
        <strong>${escapeHtml(req.sender_name)}</strong>
        <small> хочет в друзья</small>
      </div>
      <button class="mini-btn accept">Принять</button>
      <button class="mini-btn decline">Отклонить</button>
    `;
    item.querySelector(".accept").onclick = async () => {
      await request("/friends/respond", {
        method: "POST",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ request_id: req.id, action: "accept" }),
      });
      await refreshSocialData();
    };
    item.querySelector(".decline").onclick = async () => {
      await request("/friends/respond", {
        method: "POST",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ request_id: req.id, action: "decline" }),
      });
      await refreshSocialData();
    };
    el.friendRequestsList.appendChild(item);
  });

  state.friendRequests.outgoing.forEach((req) => {
    const item = document.createElement("div");
    item.className = "list-item";
    item.innerHTML = `<div style="flex:1"><strong>${escapeHtml(req.receiver_name)}</strong><small> запрос отправлен</small></div>`;
    el.friendRequestsList.appendChild(item);
  });
}

function renderParticipants() {
  el.participantsList.innerHTML = "";
  const users = state.users.filter((u) => state.participants.has(u.id));
  users.forEach((u) => {
    const item = document.createElement("div");
    item.className = "list-item";
    item.innerHTML = `
      <span class="status-dot ${u.is_online ? "online" : ""}"></span>
      <img class="avatar" src="${u.avatar_url}" alt="">
      <span>${escapeHtml(u.username)}</span>
    `;
    el.participantsList.appendChild(item);
  });
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function renderMessage(msg, append = true) {
  if (isHiddenMessage(msg.id)) return;
  const me = msg.user_id === state.user.id;
  const computedStatus = msg.local_failed
    ? "failed"
    : (msg.status || state.messageStatusById[msg.id] || (me ? "sent" : null));
  const item = document.createElement("article");
  item.className = `message ${me ? "me" : ""} ${msg.local_failed ? "failed" : ""}`;
  item.dataset.messageId = msg.id;
  item.dataset.userId = String(msg.user_id);

  let attachmentHtml = "";
  if (msg.attachment_url) {
    if (msg.attachment_type === "image") {
      attachmentHtml = `
        <a class="attachment" href="${msg.attachment_url}" target="_blank">
          <img src="${msg.attachment_url}" alt="${msg.attachment_name || "image"}" />
        </a>
      `;
    } else if (msg.attachment_type === "video") {
      attachmentHtml = `
        <div class="attachment attachment-video">
          <video controls src="${msg.attachment_url}"></video>
        </div>
      `;
    } else if (msg.attachment_type === "audio") {
      attachmentHtml = `
        <div class="attachment attachment-audio">
          <audio controls src="${msg.attachment_url}"></audio>
        </div>
      `;
    } else {
      const ext = getFileExtension(msg.attachment_name);
      const icon = getFileIcon(msg.attachment_name);
      const displayExt = ext ? ` (${ext.toUpperCase()})` : "";
      attachmentHtml = `
        <a class="attachment" href="${msg.attachment_url}" target="_blank" title="${msg.attachment_name || "файл"}">
          <i class="fa-solid ${icon}"></i>
          <span>${escapeHtml(msg.attachment_name || "файл")}${displayExt}</span>
        </a>
      `;
    }
  }

  const deepSeekWarning = state.deepSeekEnabled ? deepSeekScan(msg.content || "") : "";
  const deepSeekNote = deepSeekWarning ? `<div class="deepseek-warning">${escapeHtml(deepSeekWarning)}</div>` : "";

  item.innerHTML = `
    <img class="avatar" src="${msg.avatar_url}" alt="">
    <div class="bubble">
      <div class="meta">
        <strong class="msg-username">${escapeHtml(msg.username)}</strong>
        <span>${formatTime(msg.created_at)}</span>
        ${msg.local_failed ? '<span class="failed-label">не отправлено</span>' : ""}
        ${me && !msg.local_failed ? statusIcon(computedStatus) : ""}
        ${me ? `<button class="delete-btn" title="Удалить"><i class="fa-solid fa-trash"></i></button>` : ""}
      </div>
      <div>${highlightMessageText(msg.content || "")}</div>
      ${deepSeekNote}
      ${attachmentHtml}
    </div>
  `;

  if (!me) {
    attachProfileOpenHandler(item.querySelector(".avatar"), msg.user_id);
    attachProfileOpenHandler(item.querySelector(".msg-username"), msg.user_id);
  }

  if (me) {
    item.querySelector(".delete-btn").onclick = async () => {
      openDeleteModal(msg.id);
    };
  }

  if (append) {
    el.messages.appendChild(item);
  } else {
    el.messages.prepend(item);
  }
}

function scrollMessagesToBottom() {
  el.messages.scrollTop = el.messages.scrollHeight;
}

function getFileExtension(filename) {
  if (!filename) return "";
  const ext = filename.split(".").pop().toLowerCase();
  return ext === filename ? "" : ext;
}

function getFileIcon(filename) {
  const ext = getFileExtension(filename);
  const iconMap = {
    "pdf": "fa-file-pdf",
    "doc": "fa-file-word",
    "docx": "fa-file-word",
    "xls": "fa-file-excel",
    "xlsx": "fa-file-excel",
    "ppt": "fa-file-powerpoint",
    "pptx": "fa-file-powerpoint",
    "txt": "fa-file-text",
    "zip": "fa-file-zipper",
    "rar": "fa-file-zipper",
    "mp3": "fa-file-audio",
    "wav": "fa-file-audio",
    "mp4": "fa-file-video",
    "avi": "fa-file-video",
  };
  return iconMap[ext] || "fa-file";
}

async function openRoom(roomId) {
  if (state.currentRoomId) {
    state.socket.emit("leave_room", { room_id: state.currentRoomId });
  }
  state.currentRoomId = roomId;
  clearPendingAttachment();
  setMobileChatView(true);
  renderRooms();
  const room = state.rooms.find((r) => r.id === roomId);
  el.chatTitle.textContent = room ? roomDisplayName(room) : "Chat";
  resetRoomUnread(roomId);
  renderRooms();
  state.currentChatTargetUserId = null;
  if (room?.is_direct) {
    const ids = room.name.replace("dm:", "").split(":").map(Number);
    state.currentChatTargetUserId = ids.find((id) => id !== state.user.id) || null;
    const target = state.users.find((u) => u.id === state.currentChatTargetUserId);
    state.currentChatSettings.is_blocked = Boolean(target?.is_blocked);
    state.currentChatSettings.is_muted = Boolean(target?.is_muted);
    state.currentChatSettings.alias = target?.alias || null;
  }
  el.messages.innerHTML = "";
  if (el.chatPreview) {
    el.chatPreview.classList.add("hidden");
    el.chatPreview.innerHTML = "";
  }
  if (roomId === -999) {
    state.currentRoomId = roomId;
    scrollMessagesToBottom();
    return;
  }
  state.socket.emit("join_room", { room_id: roomId });

  const messages = await request(`/messages/${roomId}`, { headers: authHeaders() });
  state.messageStatusById = {};
  
  // Decrypt messages before rendering
  const decryptedMessages = await Promise.all(
    messages.map(async (m) => {
      if (m?.content && window.MessageEncryption?.isEncrypted(m.content)) {
        m.content = await window.MessageEncryption.decrypt(m.content, roomId);
      }
      return m;
    })
  );
  
  decryptedMessages.forEach((m) => {
    if (m?.id && m?.status && m.user_id === state.user.id) {
      state.messageStatusById[m.id] = m.status;
    }
  });
  if (!state.currentChatTargetUserId && room?.is_direct) {
    const other = decryptedMessages.find((m) => m.user_id !== state.user.id);
    if (other) state.currentChatTargetUserId = other.user_id;
  }
  decryptedMessages.forEach((m) => renderMessage(m));
  const lastImage = [...decryptedMessages].reverse().find((m) => m.attachment_type === "image" && m.attachment_url);
  if (el.chatPreview && lastImage) {
    el.chatPreview.innerHTML = `
      <img src="${lastImage.attachment_url}" alt="Preview image">
      <div class="preview-body">
        <div class="preview-title">Последнее фото чата</div>
        <div class="preview-subtitle">От ${escapeHtml(lastImage.username)} • ${formatTime(lastImage.created_at)}</div>
      </div>
    `;
    el.chatPreview.classList.remove("hidden");
  } else if (el.chatPreview) {
    el.chatPreview.classList.add("hidden");
    el.chatPreview.innerHTML = "";
  }
  scrollMessagesToBottom();
  const lastIncoming = [...decryptedMessages].reverse().find((m) => m.user_id !== state.user.id);
  if (lastIncoming) {
    state.socket.emit("messages_read", { room_id: roomId, message_id: lastIncoming.id });
  }
}

async function searchMessages() {
  if (!state.currentRoomId) return;
  const q = el.searchMessagesInput.value.trim();
  if (!q) {
    state.searchTerm = "";
    await openRoom(state.currentRoomId);
    return;
  }
  try {
    state.searchTerm = q;
    const messages = await request(`/messages/${state.currentRoomId}/search?q=${encodeURIComponent(q)}`, {
      headers: authHeaders(),
    });
    el.messages.innerHTML = "";
    messages.forEach((m) => renderMessage(m));
    scrollMessagesToBottom();
  } catch (e) {
    alert(`Поиск не выполнен: ${e.message}`);
  }
}

async function createRoom() {
  el.roomNameInput.value = "";
  el.roomError.textContent = "";
  el.createRoomModal.classList.remove("hidden");
}

async function createDirect(targetUserId) {
  if (!state.user || targetUserId === state.user.id) return;
  const room = await request("/rooms/direct", {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ target_user_id: targetUserId }),
  });

  const exists = state.rooms.some((r) => r.id === room.id);
  if (!exists) state.rooms.push(room);
  state.currentChatTargetUserId = targetUserId;
  renderRooms();
  await openRoom(room.id);
  setMobileChatView(true);
}

function generateDeepSeekReply(message) {
  const text = (message || "").toLowerCase();
  if (!text) return "Напишите мне, если хотите получить помощь.";
  if (text.includes("привет") || text.includes("здравствуй")) {
    return "Привет! Я Deep Seek, готов помочь вам оставаться в безопасности.";
  }
  if (text.includes("как") && text.includes("дела")) {
    return "Всё отлично! Я здесь, чтобы помочь проверять информацию и отвечать на вопросы.";
  }
  if (text.includes("ссылка") || text.includes("сайт") || text.includes("сайт")) {
    return "Будьте осторожны с любыми ссылками. Я могу помочь проверить их безопасность.";
  }
  if (text.includes("мошен") || text.includes("лохотрон") || text.includes("опасн")) {
    return "Если вы подозреваете мошенничество, опишите ситуацию — я подскажу, что делать.";
  }
  return "Спасибо за сообщение. Чем я могу помочь?";
}

function scheduleDeepSeekResponse(userMessage) {
  const reply = generateDeepSeekReply(userMessage);
  setTimeout(() => {
    renderMessage({
      id: `deepseek-${Date.now()}`,
      user_id: -999,
      username: "Deep Seek",
      avatar_url: "/static/assets/default-avatar.svg",
      content: reply,
      attachment_name: null,
      attachment_url: null,
      attachment_type: null,
      created_at: new Date().toISOString(),
      status: "sent",
    });
    scrollMessagesToBottom();
  }, 900);
}

async function openDeepSeekChat() {
  if (!state.user) return;
  const deepSeekRoomId = -999;
  if (!state.rooms.some((r) => r.id === deepSeekRoomId)) {
    state.rooms.unshift({
      id: deepSeekRoomId,
      name: `dm:${state.user.id}:${deepSeekRoomId}`,
      is_direct: true,
      is_private: true,
      unread_count: 0,
      last_preview: "Deep Seek",
    });
  }
  state.currentChatTargetUserId = -999;
  state.currentChatSettings = { alias: "Deep Seek", is_muted: false, is_blocked: false };
  renderRooms();
  await openRoom(deepSeekRoomId);
  setMobileChatView(true);
}

async function uploadAttachment(file) {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/upload", {
    method: "POST",
    headers: authHeaders(),
    body: fd,
  });
  if (!res.ok) throw new Error("Upload failed");
  return res.json();
}

async function sendMessage() {
  if (!state.currentRoomId) {
    alert("Сначала открой чат, чтобы отправить сообщение.");
    return;
  }
  
if (!state.socket) {
      initSocket();
    }
    if (!state.socket || !state.socket.connected) {
      if (state.socket && typeof state.socket.connect === "function") {
        state.socket.connect();
        await Promise.race([
          new Promise((resolve) => state.socket.once("connect", resolve)),
          new Promise((resolve) => setTimeout(resolve, 1500)),
        ]);
      }
      if (!state.socket || !state.socket.connected) {
        alert("Соединение с сервером потеряно. Попробуйте отправить сообщение ещё раз.");
        return;
      }
    }
  
  let content = el.messageInput.value.trim();
  if (!content && !state.pendingAttachment) return;
  
  const pendingAttachment = state.pendingAttachment ? { ...state.pendingAttachment } : null;
  const clientTempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  // Цензура
  content = censorMessage(content);

  // Проверка на блокировку
  if (state.currentChatTargetUserId && state.currentChatSettings.is_blocked) {
    renderMessage({
      id: `local-failed-${Date.now()}`,
      user_id: state.user.id,
      username: state.user.username,
      avatar_url: state.user.avatar_url,
      content,
      attachment_name: pendingAttachment?.attachment_name || null,
      attachment_url: pendingAttachment?.attachment_url || null,
      attachment_type: pendingAttachment?.attachment_type || null,
      created_at: new Date().toISOString(),
      local_failed: true,
    });
    scrollMessagesToBottom();
    el.messageInput.value = "";
    clearPendingAttachment();
    return;
  }

  // 🔥 ИСПРАВЛЕНО: Шифрование с правильной обработкой ошибок
  let encryptedContent = content;
  if (window.MessageEncryption && typeof window.MessageEncryption.encrypt === 'function') {
    try {
      encryptedContent = await window.MessageEncryption.encrypt(content, state.currentRoomId);
    } catch (encryptErr) {
      console.warn("Message encryption failed, sending plain text:", encryptErr);
      encryptedContent = content;
    }
  }

  // Отображаем сообщение в UI
  renderMessage({
    id: clientTempId,
    client_temp_id: clientTempId,
    user_id: state.user.id,
    username: state.user.username,
    avatar_url: state.user.avatar_url,
    content: content,
    attachment_name: pendingAttachment?.attachment_name || null,
    attachment_url: pendingAttachment?.attachment_url || null,
    attachment_type: pendingAttachment?.attachment_type || null,
    created_at: new Date().toISOString(),
    status: "sent",
  });
  scrollMessagesToBottom();

  // Отправляем через сокет
  if (state.currentChatTargetUserId === -999) {
    scheduleDeepSeekResponse(content);
  } else {
    state.socket.emit("new_message", {
      room_id: state.currentRoomId,
      content: encryptedContent,
      attachment_name: pendingAttachment?.attachment_name,
      attachment_url: pendingAttachment?.attachment_url,
      attachment_type: pendingAttachment?.attachment_type,
      client_temp_id: clientTempId,
    });
  }
  
  // Выполняем задание
  claimTask("task-send-message");
  
  // Очищаем
  clearPendingAttachment();
  el.messageInput.value = "";
  
  if (state.socket) {
    state.socket.emit("typing", { room_id: state.currentRoomId, is_typing: false });
  }
  touchActivity();
}

async function deleteMessage(messageId) {
  try {
    await request(`/messages/${messageId}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    const node = el.messages.querySelector(`[data-message-id="${messageId}"]`);
    if (node) node.remove();
  } catch (e) {
    alert(e.message);
  }
}

function openDeleteModal(messageId) {
  if (!el.deleteConfirmModal) return;
  el.deleteConfirmModal.classList.remove("hidden");
  el.deleteForMeBtn.onclick = () => {
    hideMessageForMe(messageId);
    const node = el.messages.querySelector(`[data-message-id="${messageId}"]`);
    if (node) node.remove();
    closeDeleteModal();
  };
  el.deleteForAllBtn.onclick = async () => {
    await deleteMessage(messageId);
    closeDeleteModal();
  };
  el.deleteCancelBtn.onclick = () => closeDeleteModal();
}

function closeDeleteModal() {
  el.deleteConfirmModal?.classList.add("hidden");
}

function initSocket() {
  state.socket = io("/", {
    auth: { token: state.token },
    transports: ["websocket", "polling"],
  });

  state.socket.on("connect", () => {
    console.log("Socket connected");
  });

  state.socket.on("connect_error", (err) => {
    console.warn("Socket connect error:", err);
  });

  state.socket.on("disconnect", (reason) => {
    console.warn("Socket disconnected:", reason);
  });

  state.socket.on("new_message", async (msg) => {
    touchActivity();
    if (msg.room_id !== state.currentRoomId) {
      const room = state.rooms.find((r) => r.id === msg.room_id);
      incrementRoomUnread(msg.room_id);
      if (room && msg.content) {
        room.last_preview = msg.attachment_type === "image" && msg.attachment_url ? "📷" : msg.content.slice(0, 50);
      }
      renderRooms();
      if (!state.pageFocused) {
        document.title = "Vaibgram • New message";
      }
      el.notifySound.play().catch(() => {});
      return;
    }
    
    // Decrypt message
    if (msg?.content && window.MessageEncryption?.isEncrypted(msg.content)) {
      msg.content = await window.MessageEncryption.decrypt(msg.content, msg.room_id);
    }
    
    if (msg.user_id === state.user.id) {
      if (msg.client_temp_id) {
        const pendingNode = el.messages.querySelector(`[data-message-id="${msg.client_temp_id}"]`);
        if (pendingNode) pendingNode.remove();
      }
      state.messageStatusById[msg.id] = "sent";
    } else {
      state.socket.emit("messages_read", { room_id: msg.room_id, message_id: msg.id });
    }
    renderMessage(msg);
    scrollMessagesToBottom();
  });

  state.socket.on("messages_read_update", ({ room_id, message_ids }) => {
    if (room_id !== state.currentRoomId) return;
    (message_ids || []).forEach((message_id) => {
      state.messageStatusById[message_id] = "read";
      const node = el.messages.querySelector(`[data-message-id="${message_id}"]`);
      if (!node) return;
      const statusNode = node.querySelector(".msg-status");
      if (statusNode) {
        statusNode.className = "msg-status read";
        statusNode.textContent = "✓✓";
      }
    });
  });

  state.socket.on("typing", ({ room_id, username, is_typing }) => {
    if (room_id !== state.currentRoomId) return;
    el.typingLabel.textContent = is_typing ? `${escapeHtml(username)} печатает...` : "";
  });

  state.socket.on("user_online", ({ user_id }) => {
    const u = state.users.find((x) => x.id === user_id);
    if (u) u.is_online = true;
    renderUsers();
  });

  state.socket.on("user_offline", ({ user_id }) => {
    const u = state.users.find((x) => x.id === user_id);
    if (u) u.is_online = false;
    renderUsers();
  });

  state.socket.on("room_participants", ({ room_id, user_ids }) => {
    if (room_id !== state.currentRoomId) return;
    state.participants = new Set(user_ids);
    renderParticipants();
  });

  state.socket.on("profile_updated", ({ user_id, username, avatar_url }) => {
    if (!user_id) return;
    const known = state.users.find((u) => u.id === user_id);
    if (known) {
      known.username = username || known.username;
      known.avatar_url = avatar_url || known.avatar_url;
    }
    if (state.user && state.user.id === user_id) {
      state.user.username = username || state.user.username;
      state.user.avatar_url = avatar_url || state.user.avatar_url;
      if (el.currentUserAvatar) {
        el.currentUserAvatar.src = state.user.avatar_url || "/static/assets/default-avatar.svg";
      }
      el.currentUserLabel.textContent = `@${state.user.username}`;
      upsertCurrentAccount();
    }
    if (state.viewedProfileUserId === user_id && !el.userProfileModal.classList.contains("hidden")) {
      el.userProfileAvatar.src = avatar_url || el.userProfileAvatar.src;
      el.userProfileUsername.textContent = `@${username || getActualUserLabel(known)}`;
      if (known?.alias && known.alias !== (username || known.username)) {
        el.userProfileAlias.textContent = known.alias;
        el.userProfileAliasWrap.classList.remove("hidden");
      } else {
        el.userProfileAliasWrap.classList.add("hidden");
      }
    }
    const affected = el.messages.querySelectorAll(`.message[data-user-id="${user_id}"]`);
    affected.forEach((node) => {
      const avatar = node.querySelector(".avatar");
      const uname = node.querySelector(".msg-username");
      if (avatar && avatar_url) avatar.src = avatar_url;
      if (uname && username) uname.textContent = username;
    });
    renderUsers();
    renderAccountsList();
  });

  state.socket.on("account_blocked", ({ reason }) => {
    alert(reason || "Аккаунт заблокирован системой безопасности");
    logout();
  });

  state.socket.on("call_offer", async ({ room_id, offer, from_user_id, call_type }) => {
    const caller = state.users.find((u) => u.id === from_user_id);
    stopRingtone();
    state.incomingCall = { room_id, offer, from_user_id, call_type };
    state.currentCallPeerId = from_user_id;
    if (room_id !== state.currentRoomId) {
      const room = state.rooms.find((r) => r.id === room_id);
      if (room) await openRoom(room_id);
      else {
        await loadRooms();
        await openRoom(room_id);
      }
    }
    state.currentCallType = call_type;
    state.currentChatTargetUserId = from_user_id;
    const callerName = getUserLabel(caller);
    el.callTitle.textContent = call_type === "video" ? "Входящий видеозвонок" : "Входящий аудиозвонок";
    el.callModal.classList.remove("hidden");
    toggleIncomingButtons(true);
    playIncomingRingtone();
    el.callStatus.textContent = `${callerName} звонит...`;
    document.querySelector(".call-grid")?.classList.toggle("audio-only", call_type !== "video");
  });

  state.socket.on("call_answer", async ({ room_id, answer }) => {
    if (room_id !== state.currentRoomId || !state.peerConnection) return;
    stopRingtone();
    await state.peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
    await flushPendingIceCandidates();
    el.callStatus.textContent = "Ответ получен, подключаем...";
  });

  state.socket.on("call_ice_candidate", async ({ room_id, candidate, from_user_id }) => {
    if (room_id !== state.currentRoomId) return;
    if (!state.currentChatTargetUserId) state.currentChatTargetUserId = from_user_id || null;
    if (!state.currentCallPeerId) state.currentCallPeerId = from_user_id || null;
    await queueOrApplyIceCandidate(candidate);
  });

  state.socket.on("call_end", ({ room_id }) => {
    if (room_id !== state.currentRoomId) return;
    stopRingtone();
    closeCallModal(false);
  });
}

async function openSettings() {
  try {
    const settings = await request("/settings", { headers: authHeaders() });
    const twofa = await request("/2fa/status", { headers: authHeaders() });
    el.settingsUsernameInput.value = settings.username;
    if (el.ringtoneSelect) el.ringtoneSelect.value = getSelectedRingtone();
    el.settingsAvatar.src = settings.avatar_url;
    el.twofaSecret.textContent = twofa.enabled ? "2FA включена" : "2FA выключена";
    el.settingsError.textContent = "";
    renderAccountsList();
    el.settingsModal.classList.remove("hidden");
  } catch (e) {
    alert(e.message);
  }
}

function closeSettings() {
  el.settingsModal.classList.add("hidden");
}

async function openChatSettings() {
  const room = state.rooms.find((r) => r.id === state.currentRoomId);
  if (!room) {
    el.chatSettingsError.textContent = "Сначала выберите комнату";
    el.chatSettingsModal.classList.remove("hidden");
    return;
  }

  const aliasLabel = document.querySelector('label[for="chatAliasInput"]');

  if (room.is_direct) {
    try {
      const settings = await request(`/chats/${state.currentChatTargetUserId}/settings`, { headers: authHeaders() });
      state.currentChatSettings = settings;
      el.chatSettingsTitle.textContent = "Настройки личного чата";
      if (aliasLabel) aliasLabel.style.display = "block";
      el.chatAliasInput.style.display = "block";
      el.chatAliasInput.value = settings.alias || "";
      el.muteUserBtn.style.display = "inline-block";
      el.muteUserBtn.textContent = settings.is_muted ? "Включить звук" : "Заглушить";
      el.blockUserBtn.style.display = "inline-block";
      el.blockUserBtn.textContent = settings.is_blocked ? "Разблокировать" : "Заблокировать";
      el.clearChatBtn.textContent = "Очистить чат";
      el.chatSettingsError.textContent = "";
      el.chatSettingsModal.classList.remove("hidden");
    } catch (e) {
      alert(formatError(e));
    }
    return;
  }

  el.chatSettingsTitle.textContent = room.is_private ? "Настройки группы" : "Настройки канала";
  if (aliasLabel) aliasLabel.style.display = "none";
  el.chatAliasInput.style.display = "none";
  el.muteUserBtn.style.display = "inline-block";
  el.muteUserBtn.textContent = state.currentChatSettings.is_muted ? "Включить уведомления" : "Отключить уведомления";
  el.blockUserBtn.style.display = "none";
  el.clearChatBtn.textContent = "Очистить историю";
  state.currentChatSettings = { is_muted: false, is_blocked: false, alias: null };
  el.chatSettingsError.textContent = "Управление группой и каналом работает локально: отключение уведомлений и очистка истории.";
  el.chatSettingsModal.classList.remove("hidden");
}

function closeChatSettings() {
  el.chatSettingsModal.classList.add("hidden");
}

async function saveChatSettings() {
  const room = state.rooms.find((r) => r.id === state.currentRoomId);
  if (!room) return;
  if (room.is_direct && state.currentChatTargetUserId) {
    try {
      const updated = await request(`/chats/${state.currentChatTargetUserId}/settings`, {
        method: "PUT",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          alias: el.chatAliasInput.value.trim(),
          is_muted: state.currentChatSettings.is_muted,
          is_blocked: state.currentChatSettings.is_blocked,
        }),
      });
      state.currentChatSettings = updated;
      await loadUsers();
      await loadRooms();
      if (state.currentRoomId) await openRoom(state.currentRoomId);
      el.chatSettingsError.textContent = "Настройки сохранены";
      alert("Настройки чата сохранены");
    } catch (e) {
      el.chatSettingsError.textContent = formatError(e);
      alert(`Не удалось сохранить: ${formatError(e)}`);
    }
    return;
  }

  el.chatSettingsError.textContent = "Настройки группы сохранены локально";
  alert("Настройки группы/канала сохранены");
}

async function toggleMuteUser() {
  const room = state.rooms.find((r) => r.id === state.currentRoomId);
  if (!room) {
    alert("Открой чат, чтобы изменить настройки");
    return;
  }
  state.currentChatSettings.is_muted = !state.currentChatSettings.is_muted;
  if (room.is_direct) {
    await saveChatSettings();
    return;
  }
  el.muteUserBtn.textContent = state.currentChatSettings.is_muted ? "Включить уведомления" : "Отключить уведомления";
  el.chatSettingsError.textContent = state.currentChatSettings.is_muted ? "Уведомления отключены" : "Уведомления включены";
  renderRooms();
}

async function toggleBlockUser() {
  if (!state.currentChatTargetUserId) {
    alert("Открой личный чат с пользователем");
    return;
  }
  state.currentChatSettings.is_blocked = !state.currentChatSettings.is_blocked;
  await saveChatSettings();
}

async function clearCurrentChat() {
  if (!state.currentRoomId) return;
  const confirmResult = await showDialog({ title: "Очистка чата", message: "Очистить сообщения в этом чате?", type: "confirm" });
  if (!confirmResult) return;
  try {
    await request(`/rooms/${state.currentRoomId}/clear`, { method: "POST", headers: authHeaders() });
    el.messages.innerHTML = "";
    el.chatSettingsError.textContent = "Чат очищен";
  } catch (e) {
    el.chatSettingsError.textContent = e.message;
  }
}

function closeCallModal(notifyPeer = true) {
  stopRingtone();
  el.callModal.classList.add("hidden");
  el.callStatus.textContent = "";
  clearTimeout(state.callConnectTimeout);
  state.callConnectTimeout = null;
  if (state.localStream) {
    state.localStream.getTracks().forEach((t) => t.stop());
    state.localStream = null;
  }
  if (state.peerConnection) {
    state.peerConnection.close();
    state.peerConnection = null;
  }
  state.remoteStream = null;
  state.currentCallPeerId = null;
  state.incomingCall = null;
  state.pendingIceCandidates = [];
  toggleIncomingButtons(false);
  el.localVideo.srcObject = null;
  el.remoteVideo.srcObject = null;
  document.querySelector(".call-grid")?.classList.remove("audio-only");
  if (notifyPeer && state.currentRoomId && state.socket && state.currentChatTargetUserId) {
    state.socket.emit("call_end", { room_id: state.currentRoomId, target_user_id: state.currentChatTargetUserId });
  }
  state.isMicMuted = false;
  state.isCameraMuted = false;
  state.isScreenSharing = false;
  updateCallControlsUI();
}

function updateCallControlsUI() {
  if (el.toggleMicBtn) {
    el.toggleMicBtn.classList.toggle("muted", state.isMicMuted);
    el.toggleMicBtn.innerHTML = state.isMicMuted ? '<i class="fa-solid fa-microphone-slash"></i>' : '<i class="fa-solid fa-microphone"></i>';
  }
  if (el.toggleCameraBtn) {
    el.toggleCameraBtn.classList.toggle("muted", state.isCameraMuted);
    el.toggleCameraBtn.innerHTML = state.isCameraMuted ? '<i class="fa-solid fa-video-slash"></i>' : '<i class="fa-solid fa-video"></i>';
  }
  if (el.toggleScreenBtn) {
    el.toggleScreenBtn.classList.toggle("active", state.isScreenSharing);
    el.toggleScreenBtn.innerHTML = state.isScreenSharing ? '<i class="fa-solid fa-desktop"></i>' : '<i class="fa-solid fa-desktop"></i>';
  }
}

function toggleMicrophone() {
  if (!state.localStream) return;
  state.isMicMuted = !state.isMicMuted;
  state.localStream.getAudioTracks().forEach((track) => {
    track.enabled = !state.isMicMuted;
  });
  updateCallControlsUI();
}

function toggleCamera() {
  if (!state.localStream) return;
  state.isCameraMuted = !state.isCameraMuted;
  state.localStream.getVideoTracks().forEach((track) => {
    track.enabled = !state.isCameraMuted;
  });
  updateCallControlsUI();
  if (state.isCameraMuted) {
    el.localVideo.style.opacity = "0.3";
  } else {
    el.localVideo.style.opacity = "1";
  }
}

async function toggleScreenShare() {
  try {
    if (state.isScreenSharing) {
      // Stop screen sharing
      state.isScreenSharing = false;
      if (state.localStream && state.currentCallType === "video") {
        try {
          const videoTrack = await navigator.mediaDevices.getUserMedia({ video: true }).then(s => s.getVideoTracks()[0]);
          const sender = state.peerConnection.getSenders().find(s => s.track?.kind === 'video');
          if (sender && videoTrack) {
            await sender.replaceTrack(videoTrack);
          }
        } catch (e) {
          console.error("Error switching back from screen:", e);
        }
      }
    } else {
      // Start screen sharing
      if (!state.peerConnection || state.currentCallType !== "video") {
        alert("Демонстрация экрана доступна только при видеозвонке");
        return;
      }
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: { cursor: "always" }, audio: false });
        const screenTrack = screenStream.getVideoTracks()[0];
        const sender = state.peerConnection.getSenders().find(s => s.track?.kind === 'video');
        if (sender) {
          await sender.replaceTrack(screenTrack);
          state.isScreenSharing = true;
          screenTrack.onended = () => {
            state.isScreenSharing = false;
            updateCallControlsUI();
          };
        }
      } catch (err) {
        if (err.name !== "NotAllowedError") {
          console.error("Screen share error:", err);
        }
      }
    }
    updateCallControlsUI();
  } catch (error) {
    console.error("Screen share toggle error:", error);
  }
}

async function queueOrApplyIceCandidate(candidate) {
  if (!candidate) return;
  if (!state.peerConnection || !state.peerConnection.remoteDescription) {
    state.pendingIceCandidates.push(candidate);
    return;
  }
  try {
    await state.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
  } catch (error) {
    console.error("ICE candidate error:", error);
  }
}

async function flushPendingIceCandidates() {
  if (!state.peerConnection || !state.peerConnection.remoteDescription || !state.pendingIceCandidates.length) {
    return;
  }
  const pending = [...state.pendingIceCandidates];
  state.pendingIceCandidates = [];
  for (const candidate of pending) {
    await queueOrApplyIceCandidate(candidate);
  }
}

function createPeerConnection() {
  const pc = new RTCPeerConnection({
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
      { urls: "stun:stun2.l.google.com:19302" },
      { urls: "stun:stun3.l.google.com:19302" },
      { urls: "stun:stun4.l.google.com:19302" },
      { urls: "stun:stun.stunprotocol.org:3478" },
      { urls: "stun:stun.voipbuster.com:3478" },
    ],
  });
  pc.onicecandidate = (event) => {
    if (event.candidate && state.currentRoomId && state.currentCallPeerId) {
      state.socket.emit("call_ice_candidate", {
        room_id: state.currentRoomId,
        candidate: event.candidate,
        target_user_id: state.currentCallPeerId,
      });
    }
  };
  pc.ontrack = (event) => {
    if (!state.remoteStream) {
      state.remoteStream = new MediaStream();
      el.remoteVideo.srcObject = state.remoteStream;
    }
    state.remoteStream.addTrack(event.track);
  };
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === "connected") {
      el.callStatus.textContent = "Соединение установлено";
      clearTimeout(state.callConnectTimeout);
      state.callConnectTimeout = null;
    } else if (pc.connectionState === "failed" || pc.connectionState === "disconnected") {
      el.callStatus.textContent = "Проблема соединения, переподключение...";
      clearTimeout(state.callConnectTimeout);
      state.callConnectTimeout = null;
    } else if (pc.connectionState === "connecting") {
      el.callStatus.textContent = "Подключение...";
    }
  };
  
  // Set connection timeout
  state.callConnectTimeout = setTimeout(() => {
    if (pc.connectionState !== "connected") {
      console.error("Call connection timeout");
      el.callStatus.textContent = "Истекло время соединения";
      setTimeout(() => closeCallModal(), 2000);
    }
  }, 30000); // 30 second timeout
  
  state.peerConnection = pc;
  return pc;
}

async function startCall(callType) {
  if (!state.currentRoomId || !state.currentChatTargetUserId) return;
  stopRingtone();
  state.currentCallPeerId = state.currentChatTargetUserId;
  state.currentCallType = callType;
  el.callTitle.textContent = callType === "video" ? "Видеозвонок" : "Аудиозвонок";
  el.callModal.classList.remove("hidden");
  setCallInterface(false);
  toggleIncomingButtons(false);
  el.callStatus.textContent = "Инициализация звонка...";
  document.querySelector(".call-grid")?.classList.toggle("audio-only", callType !== "video");
  const constraints = callType === "video" ? { audio: true, video: true } : { audio: true, video: false };
  try {
    state.localStream = await navigator.mediaDevices.getUserMedia(constraints);
  } catch (e) {
    let errorMsg = e.message || "Неизвестная ошибка";
    if (e.name === "NotAllowedError") {
      errorMsg = "Доступ запрещен. Проверьте разрешения браузера.";
    } else if (e.name === "NotFoundError") {
      errorMsg = "Устройство не найдено.";
    } else if (e.name === "NotReadableError") {
      errorMsg = "Устройство занято другим приложением.";
    }
    
    if (callType === "video") {
      const useAudio = confirm(`${errorMsg}\n\nПопытаться переключиться на аудиозвонок?`);
      if (useAudio) {
        state.currentCallType = "audio";
        el.callTitle.textContent = "Аудиозвонок";
        return await startCall("audio");
      }
    }
    el.callStatus.textContent = errorMsg;
    setTimeout(() => closeCallModal(), 3000);
    return;
  }
  el.localVideo.srcObject = state.localStream;
  const pc = createPeerConnection();
  state.localStream.getTracks().forEach((track) => pc.addTrack(track, state.localStream));
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  state.socket.emit("call_offer", {
    room_id: state.currentRoomId,
    offer,
    call_type: callType,
    target_user_id: state.currentChatTargetUserId,
  });
  playCallerRingback();
  el.callStatus.textContent = "Ожидание ответа...";
}

async function acceptIncomingCall() {
  const incoming = state.incomingCall;
  if (!incoming) return;
  stopRingtone();
  const { room_id, offer, from_user_id, call_type } = incoming;
  setCallInterface(false);
  toggleIncomingButtons(false);
  const constraints = call_type === "video" ? { audio: true, video: true } : { audio: true, video: false };
  try {
    state.localStream = await navigator.mediaDevices.getUserMedia(constraints);
  } catch (e) {
    let errorMsg = e.message || "Неизвестная ошибка";
    if (e.name === "NotAllowedError") {
      errorMsg = "Доступ запрещен. Проверьте разрешения браузера.";
    } else if (e.name === "NotFoundError") {
      errorMsg = "Устройство не найдено.";
    } else if (e.name === "NotReadableError") {
      errorMsg = "Устройство занято другим приложением.";
    }
    if (call_type === "video") {
      const useAudio = confirm(`${errorMsg}\n\nПринять звонок в режиме аудио?`);
      if (useAudio) {
        state.incomingCall.call_type = "audio";
        return await acceptIncomingCall();
      }
    }
    el.callStatus.textContent = errorMsg;
    state.socket.emit("call_end", { room_id, target_user_id: from_user_id });
    setTimeout(() => closeCallModal(), 3000);
    return;
  }
  el.localVideo.srcObject = state.localStream;
  const pc = createPeerConnection();
  state.localStream.getTracks().forEach((track) => pc.addTrack(track, state.localStream));
  await pc.setRemoteDescription(new RTCSessionDescription(offer));
  await flushPendingIceCandidates();
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  state.socket.emit("call_answer", { room_id, answer, target_user_id: from_user_id });
  el.callStatus.textContent = "Соединение...";
}

function rejectIncomingCall() {
  const incoming = state.incomingCall;
  stopRingtone();
  if (incoming) {
    state.socket.emit("call_end", { room_id: incoming.room_id, target_user_id: incoming.from_user_id });
  }
  closeCallModal(false);
}

function openCreateGroup() {
  state.selectedGroupMembers = new Set();
  el.groupNameInput.value = "";
  el.groupError.textContent = "";
  renderGroupMembersPicker();
  el.createGroupModal.classList.remove("hidden");
}

function closeCreateGroup() {
  el.createGroupModal.classList.add("hidden");
}

async function confirmCreateRoom() {
  const name = el.roomNameInput.value.trim();
  if (!name) {
    el.roomError.textContent = "Введите название комнаты";
    return;
  }
  try {
    const room = await request("/rooms", {
      method: "POST",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    state.rooms.push(room);
    renderRooms();
    claimTask("task-create-room");
    await openRoom(room.id);
    el.createRoomModal.classList.add("hidden");
  } catch (e) {
    el.roomError.textContent = e.message;
  }
}

function closeCreateRoom() {
  el.createRoomModal.classList.add("hidden");
}

function renderGroupMembersPicker() {
  if (!el.groupMembersList) return;
  el.groupMembersList.innerHTML = "";
  const friends = state.users.filter((u) => u.is_friend);
  if (!friends.length) {
    const item = document.createElement("div");
    item.className = "list-item";
    item.textContent = "Сначала добавьте друзей";
    el.groupMembersList.appendChild(item);
    return;
  }
  friends.forEach((friend) => {
    const item = document.createElement("div");
    item.className = "list-item";
    const selected = state.selectedGroupMembers.has(friend.id);
    item.innerHTML = `
      <img class="avatar" src="${friend.avatar_url}" alt="">
      <div style="flex:1">${escapeHtml(friend.username)}</div>
      <button class="mini-btn">${selected ? "Убрать" : "+ Добавить"}</button>
    `;
    item.querySelector(".mini-btn").onclick = () => {
      if (state.selectedGroupMembers.has(friend.id)) {
        state.selectedGroupMembers.delete(friend.id);
      } else {
        state.selectedGroupMembers.add(friend.id);
      }
      renderGroupMembersPicker();
    };
    el.groupMembersList.appendChild(item);
  });
}

async function createGroupRoom() {
  const name = el.groupNameInput.value.trim();
  if (!name) {
    el.groupError.textContent = "Введите название группы";
    return;
  }
  try {
    const room = await request("/rooms/group", {
      method: "POST",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ name, member_ids: Array.from(state.selectedGroupMembers) }),
    });
    closeCreateGroup();
    claimTask("task-create-room");
    await loadRooms();
    await openRoom(room.id);
  } catch (e) {
    el.groupError.textContent = e.message;
  }
}

async function refreshSocialData() {
  // Keep app alive even if optional social endpoints temporarily fail.
  try {
    await loadFriendRequests();
  } catch (e) {
    if (e.status === 401) throw e;
  }
  await loadUsers();
}

async function uploadAvatar(file) {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/settings/avatar", {
    method: "POST",
    headers: authHeaders(),
    body: fd,
  });
  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(payload.detail || "Avatar upload failed");
  }
  return res.json();
}

async function saveSettings() {
  try {
    const updated = await request("/settings", {
      method: "PUT",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({
        username: el.settingsUsernameInput.value.trim(),
      }),
    });
    state.user.username = updated.username;
    state.user.avatar_url = updated.avatar_url;
    if (el.currentUserAvatar) {
      el.currentUserAvatar.src = updated.avatar_url || "/static/assets/default-avatar.svg";
    }
    el.currentUserLabel.textContent = `@${updated.username}`;
    upsertCurrentAccount();
    await loadUsers();
    await loadRooms();
    if (state.socket) state.socket.emit("profile_updated", {});
    el.settingsError.textContent = "Сохранено";
    touchActivity();
  } catch (e) {
    el.settingsError.textContent = e.message;
  }
}

async function confirmDeleteAccount() {
  const confirmed = await showDialog({
    title: "Удалить аккаунт",
    message: "Вы уверены? Это действие необратимо.",
    type: "confirm",
  });
  if (!confirmed) return;
  if (el.deleteAccountBtn) el.deleteAccountBtn.disabled = true;
  try {
    await request("/account", { method: "DELETE", headers: authHeaders() });
    removeStoredAccount(state.token);
    showMessageModal("Аккаунт удален.");
    logout();
  } catch (e) {
    el.settingsError.textContent = `Не удалось удалить аккаунт: ${e.message}`;
    showMessageModal(`Не удалось удалить аккаунт: ${e.message}`);
  } finally {
    if (el.deleteAccountBtn) el.deleteAccountBtn.disabled = false;
  }
}

async function setup2FA() {
  try {
    const data = await request("/2fa/setup", { method: "POST", headers: authHeaders() });
    el.twofaSecret.textContent = `Секрет: ${data.secret} | Добавь аккаунт вручную в Authenticator`;
  } catch (e) {
    el.twofaSecret.textContent = e.message;
  }
}

async function enable2FA() {
  try {
    const otp = (el.twofaCodeInput.value || "").trim();
    await request("/2fa/enable", {
      method: "POST",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ otp }),
    });
    el.twofaSecret.textContent = "2FA включена";
  } catch (e) {
    el.twofaSecret.textContent = formatError(e);
  }
}

async function disable2FA() {
  try {
    const otp = (el.twofaCodeInput.value || "").trim();
    await request("/2fa/disable", {
      method: "POST",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ otp }),
    });
    el.twofaSecret.textContent = "2FA выключена";
  } catch (e) {
    el.twofaSecret.textContent = formatError(e);
  }
}

async function addUserToCurrentRoom() {
  const room = state.rooms.find((r) => r.id === state.currentRoomId);
  if (!room || room.is_direct) {
    showMessageModal("Добавление доступно только в группах");
    return;
  }
  const username = await showDialog({ title: "Добавить пользователя", message: "Введите username друга для добавления:", type: "prompt", placeholder: "username" });
  if (!username) return;
  const target = state.users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase());
  if (!target) {
    showMessageModal("Пользователь не найден среди ваших друзей/контактов");
    return;
  }
  try {
    await request(`/rooms/${state.currentRoomId}/members`, {
      method: "POST",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ target_user_id: target.id }),
    });
    alert("Пользователь добавлен в комнату");
    state.socket.emit("join_room", { room_id: state.currentRoomId });
  } catch (e) {
    alert(e.message);
  }
}

function logout() {
  stopRingtone();
  if (state.socket) {
    state.socket.disconnect();
    state.socket = null;
  }
  setActiveToken("");
  localStorage.removeItem("lastUsedAt");
  state.token = "";
  state.user = null;
  state.rooms = [];
  state.users = [];
  state.currentRoomId = null;
  el.app.classList.add("hidden");
  el.authModal.classList.remove("hidden");
  closeSettings();
}

function logoutToAddAccount() {
  stopRingtone();
  if (state.socket) {
    state.socket.disconnect();
    state.socket = null;
  }
  state.token = "";
  state.user = null;
  state.rooms = [];
  state.users = [];
  state.currentRoomId = null;
  setActiveToken("");
  closeSettings();
  el.app.classList.add("hidden");
  el.authModal.classList.remove("hidden");
  el.authError.textContent = "Войдите в другой аккаунт или зарегистрируйтесь";
}

async function switchAccount(token) {
  if (!token) return;
  clearPendingAttachment();
  if (state.socket) {
    state.socket.disconnect();
    state.socket = null;
  }
  setActiveToken(token);
  state.token = token;
  state.rooms = [];
  state.users = [];
  state.currentRoomId = null;
  closeSettings();
  try {
    await bootstrap();
    touchActivity();
  } catch (e) {
    if (e.status === 401) {
      const accounts = getStoredAccounts().filter((acc) => acc.token !== token);
      saveStoredAccounts(accounts);
      setActiveToken("");
      state.token = "";
      el.authModal.classList.remove("hidden");
      el.app.classList.add("hidden");
    } else {
      alert(`Не удалось переключить аккаунт: ${e.message}`);
    }
  }
}

function bindEvents() {
  el.registerBtn.onclick = () => auth("register");
  el.loginBtn.onclick = () => auth("login");
  el.qrLoginBtn.onclick = () => openQrModal();
  el.closeQrBtn.onclick = () => closeQrModal();
  el.sendBtn.onclick = () => sendMessage();
  el.createRoomBtn.onclick = () => createRoom();
  el.createRoomBtn.oncontextmenu = (e) => {
    e.preventDefault();
    openCreateGroup();
  };
  el.createRoomBtn.title = "ЛКМ: канал, ПКМ: приватная группа";
  el.settingsBtn.onclick = () => openSettings();
  if (el.economyBtn) el.economyBtn.onclick = () => openEconomy();
  el.attachBtn.onclick = () => el.fileInput.click();
  if (el.emojiBtn) el.emojiBtn.onclick = () => toggleEmojiPanel();
  if (el.recordBtn) el.recordBtn.onclick = () => toggleVoiceRecording();
  if (el.supportBtn) el.supportBtn.onclick = () => showSupport();
  if (el.reportBugBtn) el.reportBugBtn.onclick = () => showReportBug();
  if (el.verifyQrBtn) el.verifyQrBtn.onclick = () => verifyQrLoginPrompt();
  el.searchMessagesBtn.onclick = () => searchMessages();
  el.searchMessagesInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") searchMessages();
  });
  el.chatSettingsBtn.onclick = () => openChatSettings();
  if (el.closeEconomyBtn) el.closeEconomyBtn.onclick = () => closeEconomy();
  if (el.confirmAgeBtn) el.confirmAgeBtn.onclick = () => confirmAge();
  if (el.addRoomMemberBtn) el.addRoomMemberBtn.onclick = () => addUserToCurrentRoom();
  if (el.mobileBackBtn) el.mobileBackBtn.onclick = () => setMobileChatView(false);
  el.closeChatSettingsBtn.onclick = () => closeChatSettings();
  el.saveChatSettingsBtn.onclick = () => saveChatSettings();
  el.muteUserBtn.onclick = () => toggleMuteUser();
  el.blockUserBtn.onclick = () => toggleBlockUser();
  el.clearChatBtn.onclick = () => clearCurrentChat();
  el.voiceCallBtn.onclick = () => startCall("audio");
  el.videoCallBtn.onclick = () => startCall("video");
  el.endCallBtn.onclick = () => closeCallModal();
  if (el.acceptCallBtn) el.acceptCallBtn.onclick = () => acceptIncomingCall();
  if (el.rejectCallBtn) el.rejectCallBtn.onclick = () => rejectIncomingCall();
  
  // Call control buttons
  if (el.toggleMicBtn) el.toggleMicBtn.onclick = () => toggleMicrophone();
  if (el.toggleCameraBtn) el.toggleCameraBtn.onclick = () => toggleCamera();
  if (el.toggleScreenBtn) el.toggleScreenBtn.onclick = () => toggleScreenShare();

  el.participantsBtn.onclick = () => {
    el.participantsPanel.classList.toggle("hidden");
  };

  el.messageInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
      return;
    }
    if (state.currentRoomId) {
      state.socket.emit("typing", { room_id: state.currentRoomId, is_typing: true });
      clearTimeout(state.typingTimer);
      state.typingTimer = setTimeout(() => {
        state.socket.emit("typing", { room_id: state.currentRoomId, is_typing: false });
      }, 900);
    }
  });

  el.fileInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      state.pendingAttachment = await uploadAttachment(file);
      renderAttachmentPreview();
    } catch (err) {
      alert(err.message);
    }
    el.fileInput.value = "";
  });

  window.addEventListener("focus", () => {
    state.pageFocused = true;
    document.title = "Vaibgram";
  });
  window.addEventListener("blur", () => {
    state.pageFocused = false;
  });
  window.addEventListener("resize", () => {
    if (isMobileViewport()) {
      if (state.currentRoomId) setMobileChatView(true);
      return;
    }
    setMobileChatView(false);
  });

  el.themeToggle.onclick = () => {
    const current = document.body.getAttribute("data-theme");
    setTheme(current === "dark" ? "light" : "dark");
  };

  if (el.currentUserAvatar) el.currentUserAvatar.onclick = () => openSettings();
  if (el.ringtoneSelect) {
    el.ringtoneSelect.value = getSelectedRingtone();
    el.ringtoneSelect.onchange = () => {
      saveSelectedRingtone(el.ringtoneSelect.value);
      renderWallet();
    };
  }
  const buyCurrencyBtn = document.getElementById("buyCurrencyBtn");
  const earnCurrencyBtn = document.getElementById("earnCurrencyBtn");
  const closeDeepSeekBtn = document.getElementById("closeDeepSeekBtn");
  const enableDeepSeekBtn = document.getElementById("enableDeepSeekBtn");
  if (buyCurrencyBtn) buyCurrencyBtn.onclick = buyCurrency;
  if (earnCurrencyBtn) earnCurrencyBtn.onclick = () => showMessageModal("Отметьте задания как выполненные, чтобы получить валюту.");
  if (closeDeepSeekBtn) closeDeepSeekBtn.onclick = closeDeepSeekModal;
  if (enableDeepSeekBtn) enableDeepSeekBtn.onclick = enableDeepSeek;
  el.closeSettingsBtn.onclick = () => closeSettings();
  el.saveSettingsBtn.onclick = () => saveSettings();
  if (el.closeUserProfileBtn) el.closeUserProfileBtn.onclick = () => closeUserProfile();
  if (el.openProfileChatBtn) el.openProfileChatBtn.onclick = () => openChatFromProfile();
  if (el.userProfileAvatar) {
    el.userProfileAvatar.onclick = null;
  }
  if (el.clearAttachmentPreviewBtn) {
    el.clearAttachmentPreviewBtn.onclick = () => clearPendingAttachment();
  }
  if (el.setup2faBtn) el.setup2faBtn.onclick = () => setup2FA();
  if (el.enable2faBtn) el.enable2faBtn.onclick = () => enable2FA();
  if (el.disable2faBtn) el.disable2faBtn.onclick = () => disable2FA();
  el.addAccountBtn.onclick = () => logoutToAddAccount();
  el.logoutBtn.onclick = () => logout();
  el.avatarInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await uploadAvatar(file);
      el.settingsAvatar.src = data.avatar_url;
      state.user.avatar_url = data.avatar_url;
      if (el.currentUserAvatar) {
        el.currentUserAvatar.src = data.avatar_url;
      }
      upsertCurrentAccount();
      if (state.socket) state.socket.emit("profile_updated", {});
      el.settingsError.textContent = "Аватар обновлен";
      await loadUsers();
      touchActivity();
    } catch (err) {
      el.settingsError.textContent = err.message;
    }
    el.avatarInput.value = "";
  });
  el.closeGroupBtn.onclick = () => closeCreateGroup();
  el.createGroupConfirmBtn.onclick = () => createGroupRoom();
  if (el.closeMessageBtn) el.closeMessageBtn.onclick = () => closeMessageModal();
  if (el.dialogConfirmBtn) el.dialogConfirmBtn.onclick = () => closeDialog(el.dialogModalInput.value || true);
  if (el.dialogCancelBtn) el.dialogCancelBtn.onclick = () => closeDialog(false);
  if (el.deleteAccountBtn) el.deleteAccountBtn.onclick = () => confirmDeleteAccount();
  el.createRoomConfirmBtn.onclick = () => confirmCreateRoom();
  el.closeRoomBtn.onclick = () => closeCreateRoom();
}

async function bootstrap() {
  el.authModal.classList.add("hidden");
  el.app.classList.remove("hidden");
  await loadMe();
  await refreshSocialData();
  await loadRooms();
  loadEconomyState();
  renderEconomyPanels();
  maybeShowDeepSeek();
  if (!state.socket) {
    initSocket();
  }

  const general = state.rooms.find((r) => r.name === "general");
  if (general) {
    await openRoom(general.id);
  } else if (state.rooms[0]) {
    await openRoom(state.rooms[0].id);
  }
  if (isMobileViewport()) {
    setMobileChatView(false);
  }
  upsertCurrentAccount();
}

async function init() {
  initTheme();
  bindEvents();
  if (!localStorage.getItem("vaibgram_age_confirmed")) {
    openAgeModal();
    return;
  }
  const legacyToken = localStorage.getItem("token");
  if (!state.token && legacyToken) {
    state.token = legacyToken;
    setActiveToken(legacyToken);
    localStorage.removeItem("token");
  }
  const lastUsed = Number(localStorage.getItem("lastUsedAt") || "0");
  if (lastUsed && Date.now() - lastUsed > MAX_IDLE_MS) {
    setActiveToken("");
    localStorage.removeItem("lastUsedAt");
    state.token = "";
  }
  if (!state.token) return;
  try {
    await bootstrap();
    touchActivity();
  } catch (e) {
    // Logout only when token is truly invalid/expired.
    if (e.status === 401) {
      setActiveToken("");
      localStorage.removeItem("lastUsedAt");
      state.token = "";
      el.authModal.classList.remove("hidden");
      el.app.classList.add("hidden");
    } else {
      // Keep user logged in; show current app state and allow retry actions.
      console.error("Bootstrap warning:", e);
      el.authModal.classList.add("hidden");
      el.app.classList.remove("hidden");
    }
  }
}

setInterval(async () => {
  if (!state.token || document.hidden) return;
  try {
    await refreshSocialData();
  } catch {
    // silent background refresh
  }
}, 8000);

init();
