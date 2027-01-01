const STORAGE_KEY = "zping-chat-state";
const USERS_KEY = "zping-usernames";
const ACTIVE_SESSIONS_KEY = "zping-active-sessions";
const SESSION_KEY = "zping-session";
const SESSION_USER_KEY = "zping-session-user";

const nameSetup = document.querySelector("#name-setup");
const chatApp = document.querySelector("#chat-app");
const nameForm = document.querySelector("#name-form");
const nameInput = document.querySelector("#display-name");
const currentUserHeading = document.querySelector("#current-user");
const contactForm = document.querySelector("#contact-form");
const contactInput = document.querySelector("#contact-name");
const contactList = document.querySelector("#contact-list");
const emptyConversation = document.querySelector("#conversation-empty");
const conversation = document.querySelector("#conversation");
const conversationName = document.querySelector("#conversation-name");
const contactAvatar = document.querySelector("#contact-avatar");
const messageList = document.querySelector("#message-list");
const messageForm = document.querySelector("#message-form");
const messageInput = document.querySelector("#message-input");
const signOutButton = document.querySelector("#sign-out");

let state = loadState();
let activeContact = null;
const sessionId = getOrCreateSessionId();

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return { userName: "", contacts: [] };
  }

  try {
    const parsed = JSON.parse(saved);
    if (
      typeof parsed.userName === "string" &&
      Array.isArray(parsed.contacts) &&
      parsed.contacts.every(
        (contact) =>
          typeof contact.name === "string" && Array.isArray(contact.messages)
      )
    ) {
      return { userName: "", contacts: parsed.contacts };
    }
  } catch (error) {
    console.warn("Could not read saved ZPing chats:", error);
  }

  return { userName: "", contacts: [] };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getOrCreateSessionId() {
  let id = sessionStorage.getItem(SESSION_KEY);
  if (!id) {
    id = typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    sessionStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

function loadActiveSessions() {
  try {
    const saved = JSON.parse(localStorage.getItem(ACTIVE_SESSIONS_KEY));
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  } catch (error) {
    console.warn("Could not read active ZPing sessions:", error);
    return {};
  }
}

function saveActiveSessions(sessions) {
  localStorage.setItem(ACTIVE_SESSIONS_KEY, JSON.stringify(sessions));
}

function signInSession(username) {
  const sessions = loadActiveSessions();
  const existing = sessions[username] || [];
  sessions[username] = existing.includes(sessionId)
    ? existing
    : [...existing, sessionId];
  saveActiveSessions(sessions);
}

function signOutSession() {
  const username = normalizeUsername(state.userName);
  if (!username) {
    return;
  }

  const sessions = loadActiveSessions();
  const remaining = (sessions[username] || []).filter((id) => id !== sessionId);
  if (remaining.length) {
    sessions[username] = remaining;
  } else {
    delete sessions[username];
  }
  saveActiveSessions(sessions);
}

function isSignedInUsername(username) {
  const sessions = loadActiveSessions();
  const normalized = normalizeUsername(username);
  return Array.isArray(sessions[normalized]) &&
    sessions[normalized].some((id) => typeof id === "string" && id.length > 0);
}

function normalizeUsername(value) {
  return value.trim().replace(/^@/, "").toLocaleLowerCase();
}

function isValidUsername(value) {
  return /^[a-zA-Z0-9._-]{3,20}$/.test(value);
}

function loadUsernames() {
  try {
    const saved = JSON.parse(localStorage.getItem(USERS_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.warn("Could not read registered ZPing usernames:", error);
    return [];
  }
}

function saveUsername(username) {
  const usernames = loadUsernames();
  if (!usernames.includes(username)) {
    usernames.push(username);
    localStorage.setItem(USERS_KEY, JSON.stringify(usernames));
  }
}

function isRegisteredUsername(username) {
  return loadUsernames().includes(normalizeUsername(username));
}

function showChat() {
  saveUsername(normalizeUsername(state.userName));
  sessionStorage.setItem(SESSION_USER_KEY, normalizeUsername(state.userName));
  signInSession(normalizeUsername(state.userName));
  nameSetup.classList.add("is-hidden");
  chatApp.classList.remove("is-hidden");
  currentUserHeading.textContent = `@${normalizeUsername(state.userName)}`;
  renderContacts();
}

function getContact(name) {
  return state.contacts.find(
    (contact) => normalizeUsername(contact.name) === normalizeUsername(name)
  );
}

function renderContacts() {
  contactList.replaceChildren();

  state.contacts.forEach((contact) => {
    if (!isSignedInUsername(contact.name)) {
      return;
    }

    const item = document.createElement("li");
    const button = document.createElement("button");
    const avatar = document.createElement("span");
    const label = document.createElement("span");

    button.type = "button";
    button.className = "contact-button";
    button.setAttribute("aria-current", String(contact.name === activeContact));
    button.addEventListener("click", () => selectContact(contact.name));

    avatar.className = "avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = contact.name.trim().charAt(0).toLocaleUpperCase();
    label.textContent = `@${normalizeUsername(contact.name)}`;

    button.append(avatar, label);
    item.append(button);
    contactList.append(item);
  });
}

function renderMessages(contact) {
  messageList.replaceChildren();

  contact.messages.forEach((message) => {
    const bubble = document.createElement("article");
    const author = document.createElement("span");
    const text = document.createElement("span");

    bubble.className = normalizeUsername(message.author) === normalizeUsername(state.userName)
      ? "message is-own"
      : "message";
    author.className = "message-author";
    author.textContent = `@${normalizeUsername(message.author)}`;
    text.textContent = message.text;
    bubble.append(author, text);
    messageList.append(bubble);
  });

  messageList.scrollTop = messageList.scrollHeight;
}

function selectContact(name) {
  const contact = getContact(name);
  if (!contact) {
    return;
  }

  activeContact = contact.name;
  emptyConversation.classList.add("is-hidden");
  conversation.classList.remove("is-hidden");
  conversationName.textContent = `@${normalizeUsername(contact.name)}`;
  contactAvatar.textContent = contact.name.trim().charAt(0).toLocaleUpperCase();
  renderContacts();
  renderMessages(contact);
  messageInput.focus();
}

nameForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const userName = normalizeUsername(nameInput.value);
  if (!isValidUsername(userName)) {
    nameInput.setCustomValidity("Use 3-20 letters, numbers, dots, underscores, or hyphens.");
    nameInput.reportValidity();
    nameInput.setCustomValidity("");
    nameInput.focus();
    return;
  }

  if (isSignedInUsername(userName)) {
    const activeSessionIds = loadActiveSessions()[userName] || [];
    if (!activeSessionIds.includes(sessionId)) {
      nameInput.setCustomValidity("That username is already signed in in another tab.");
      nameInput.reportValidity();
      nameInput.setCustomValidity("");
      nameInput.focus();
      return;
    }
  }

  state.userName = userName;
  saveState();
  nameForm.reset();
  showChat();
  contactInput.focus();
});

contactForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = normalizeUsername(contactInput.value);
  if (!isValidUsername(name)) {
    contactInput.setCustomValidity("Enter a valid username.");
    contactInput.reportValidity();
    contactInput.setCustomValidity("");
    return;
  }

  if (name === normalizeUsername(state.userName)) {
    contactInput.setCustomValidity("Enter someone else's username.");
    contactInput.reportValidity();
    contactInput.setCustomValidity("");
    return;
  }

  const activeSessions = loadActiveSessions();
  const currentUser = normalizeUsername(state.userName);
  const currentUserSessions = activeSessions[currentUser];
  if (
    !currentUser ||
    normalizeUsername(sessionStorage.getItem(SESSION_USER_KEY) || "") !== currentUser ||
    !Array.isArray(currentUserSessions) ||
    !currentUserSessions.includes(sessionId)
  ) {
    contactInput.setCustomValidity("Your session is no longer active. Sign in again.");
    contactInput.reportValidity();
    contactInput.setCustomValidity("");
    return;
  }

  const targetSessions = activeSessions[name];
  if (
    !Array.isArray(targetSessions) ||
    !targetSessions.some((id) => typeof id === "string" && id.length > 0)
  ) {
    contactInput.setCustomValidity("That username is not signed in right now.");
    contactInput.reportValidity();
    contactInput.setCustomValidity("");
    return;
  }

  let contact = getContact(name);
  if (!contact) {
    contact = { name, messages: [] };
    state.contacts.push(contact);
    saveState();
  }

  contactForm.reset();
  selectContact(contact.name);
});

messageForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = messageInput.value.trim();
  state = loadState();
  state.userName = sessionStorage.getItem(SESSION_USER_KEY) || "";
  const contact = getContact(activeContact);
  if (!text || !contact || !isSignedInUsername(contact.name) || !isSignedInUsername(state.userName)) {
    return;
  }

  contact.messages.push({ author: normalizeUsername(state.userName), text });
  saveState();
  messageForm.reset();
  renderMessages(contact);
  messageInput.focus();
});

signOutButton.addEventListener("click", () => {
  signOutSession();
  state.userName = "";
  sessionStorage.removeItem(SESSION_USER_KEY);
  activeContact = null;
  saveState();
  chatApp.classList.add("is-hidden");
  conversation.classList.add("is-hidden");
  emptyConversation.classList.remove("is-hidden");
  nameSetup.classList.remove("is-hidden");
  nameInput.value = "";
  nameInput.focus();
});

const savedSessionUser = normalizeUsername(sessionStorage.getItem(SESSION_USER_KEY) || "");
if (savedSessionUser && isValidUsername(savedSessionUser)) {
  state.userName = savedSessionUser;
  showChat();
} else {
  sessionStorage.removeItem(SESSION_USER_KEY);
  nameInput.focus();
}

window.addEventListener("storage", (event) => {
  if (event.key === ACTIVE_SESSIONS_KEY || event.key === STORAGE_KEY) {
    if (event.key === STORAGE_KEY) {
      state = loadState();
      state.userName = normalizeUsername(sessionStorage.getItem(SESSION_USER_KEY) || "");
    }

    if (state.userName) {
      renderContacts();
      if (activeContact) {
        const contact = getContact(activeContact);
        if (!contact || !isSignedInUsername(contact.name)) {
          activeContact = null;
          conversation.classList.add("is-hidden");
          emptyConversation.classList.remove("is-hidden");
        } else {
          renderMessages(contact);
        }
      }
    }
  }
});

window.addEventListener("pagehide", (event) => {
  if (!event.persisted) {
    signOutSession();
  }
});

window.addEventListener("pageshow", (event) => {
  if (!event.persisted) {
    return;
  }

  const username = normalizeUsername(sessionStorage.getItem(SESSION_USER_KEY) || "");
  if (username && isValidUsername(username)) {
    state.userName = username;
    signInSession(username);
  }
});
