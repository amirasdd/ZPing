const STORAGE_KEY = "zping-chat-state";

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

let state = loadState();
let activeContact = null;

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
      return parsed;
    }
  } catch (error) {
    console.warn("Could not read saved ZPing chats:", error);
  }

  return { userName: "", contacts: [] };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function showChat() {
  nameSetup.classList.add("is-hidden");
  chatApp.classList.remove("is-hidden");
  currentUserHeading.textContent = state.userName;
  renderContacts();
}

function getContact(name) {
  return state.contacts.find(
    (contact) => contact.name.toLocaleLowerCase() === name.toLocaleLowerCase()
  );
}

function renderContacts() {
  contactList.replaceChildren();

  state.contacts.forEach((contact) => {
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
    label.textContent = contact.name;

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

    bubble.className = "message is-own";
    author.className = "message-author";
    author.textContent = message.author;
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
  conversationName.textContent = contact.name;
  contactAvatar.textContent = contact.name.trim().charAt(0).toLocaleUpperCase();
  renderContacts();
  renderMessages(contact);
  messageInput.focus();
}

nameForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const userName = nameInput.value.trim();
  if (!userName) {
    nameInput.focus();
    return;
  }

  state.userName = userName;
  saveState();
  showChat();
  contactInput.focus();
});

contactForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = contactInput.value.trim();
  if (!name || name.toLocaleLowerCase() === state.userName.toLocaleLowerCase()) {
    contactInput.setCustomValidity("Enter someone else's name.");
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
  const contact = getContact(activeContact);
  if (!text || !contact) {
    return;
  }

  contact.messages.push({ author: state.userName, text });
  saveState();
  messageForm.reset();
  renderMessages(contact);
  messageInput.focus();
});

if (state.userName) {
  showChat();
} else {
  nameInput.focus();
}
