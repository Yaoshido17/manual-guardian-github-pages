import { initializeApp } from "https://www.gstatic.com/firebasejs/13.1.0/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/13.1.0/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, query, where, orderBy, limit, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.1.0/firebase-firestore.js";
import { firebaseConfig, appCheckSiteKey } from "./firebase-config.js";

const form = document.querySelector("#comment-form");
const nameInput = document.querySelector("#comment-name");
const textInput = document.querySelector("#comment-text");
const submitButton = document.querySelector("#comment-submit");
const statusBox = document.querySelector("#comment-status");
const list = document.querySelector("#comment-list");
const count = document.querySelector("#comment-count");

function configured() {
  return firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId &&
    !Object.values(firebaseConfig).some(value => typeof value === "string" && /^(REEMPLAZAR_|REPLACE_)/.test(value));
}

function setStatus(element, message, kind = "") {
  element.textContent = message;
  element.dataset.kind = kind;
}

function appendMeta(container, item) {
  const meta = document.createElement("div");
  meta.className = "comment-meta";
  const author = document.createElement("span");
  author.textContent = item.name || "Visitante";
  meta.append(author);
  const date = document.createElement("time");
  if (item.createdAt?.toDate) {
    const created = item.createdAt.toDate();
    date.dateTime = created.toISOString();
    date.textContent = new Intl.DateTimeFormat("es", { dateStyle: "medium" }).format(created);
  }
  meta.append(date);
  const message = document.createElement("p");
  message.className = "comment-message";
  message.textContent = item.text || "";
  container.append(meta, message);
}

function createReplyForm(parent) {
  const replyForm = document.createElement("form");
  replyForm.className = "comment-reply-form";
  const textarea = document.createElement("textarea");
  textarea.maxLength = 500;
  textarea.required = true;
  textarea.rows = 3;
  textarea.placeholder = `Responder a ${parent.name || "Visitante"}…`;
  textarea.setAttribute("aria-label", `Respuesta a ${parent.name || "Visitante"}`);
  const feedback = document.createElement("p");
  feedback.className = "comment-reply-feedback";
  feedback.setAttribute("role", "status");
  const controls = document.createElement("div");
  controls.className = "comment-reply-controls";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "comment-reply-cancel";
  cancel.textContent = "Cancelar";
  cancel.addEventListener("click", () => replyForm.remove());
  const send = document.createElement("button");
  send.type = "submit";
  send.textContent = "Enviar respuesta";
  controls.append(cancel, send);
  replyForm.append(textarea, controls, feedback);
  replyForm.addEventListener("submit", async event => {
    event.preventDefault();
    const text = textarea.value.trim();
    const name = nameInput.value.trim() || "Visitante";
    if (!window.commentsFirebase || !text || text.length > 500 || name.length > 40) {
      setStatus(feedback, "Revisa la respuesta y el límite de caracteres.", "error");
      return;
    }
    send.disabled = true;
    cancel.disabled = true;
    setStatus(feedback, "Enviando respuesta…");
    try {
      await addDoc(collection(window.commentsFirebase.db, "comments"), {
        name,
        text,
        parentId: parent.id,
        status: "pending",
        authorId: window.commentsFirebase.user.uid,
        createdAt: serverTimestamp()
      });
      textarea.value = "";
      setStatus(feedback, "Recibimos tu respuesta. Aparecerá cuando sea aprobada.", "success");
    } catch (error) {
      console.error("No se pudo guardar la respuesta", error);
      setStatus(feedback, "No pudimos enviar tu respuesta. Inténtalo de nuevo más tarde.", "error");
    } finally {
      send.disabled = false;
      cancel.disabled = false;
    }
  });
  return replyForm;
}

function showComments(items, replies = []) {
  list.replaceChildren();
  if (!items.length) {
    const empty = document.createElement("li");
    empty.className = "comment-empty";
    empty.textContent = "Todavía no hay comentarios publicados. ¡Sé el primero!";
    list.append(empty);
    return;
  }

  const repliesByParent = new Map();
  for (const reply of replies) {
    if (!repliesByParent.has(reply.parentId)) repliesByParent.set(reply.parentId, []);
    repliesByParent.get(reply.parentId).push(reply);
  }

  for (const item of items) {
    const li = document.createElement("li");
    li.className = "comment-item";
    appendMeta(li, item);

    const actions = document.createElement("div");
    actions.className = "comment-actions";
    const replyButton = document.createElement("button");
    replyButton.type = "button";
    replyButton.className = "comment-reply-toggle";
    replyButton.textContent = "Responder";
    actions.append(replyButton);
    const repliesList = document.createElement("ol");
    repliesList.className = "comment-replies";
    const itemReplies = repliesByParent.get(item.id) || [];
    for (const reply of itemReplies) {
      const replyItem = document.createElement("li");
      replyItem.className = "comment-item comment-item--reply";
      appendMeta(replyItem, reply);
      repliesList.append(replyItem);
    }
    li.append(repliesList);
    replyButton.addEventListener("click", () => {
      const existing = li.querySelector(".comment-reply-form");
      if (existing) {
        existing.remove();
        replyButton.setAttribute("aria-expanded", "false");
        return;
      }
      const replyForm = createReplyForm(item);
      li.insertBefore(replyForm, repliesList);
      replyButton.setAttribute("aria-expanded", "true");
      replyForm.querySelector("textarea").focus();
    });
    li.insertBefore(actions, repliesList);
    list.append(li);
  }
}

textInput.addEventListener("input", () => count.textContent = String(textInput.value.length));

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!window.commentsFirebase) return;
  const text = textInput.value.trim();
  const name = nameInput.value.trim() || "Visitante";
  if (!text || text.length > 500 || name.length > 40) {
    setStatus(statusBox, "Revisa el comentario y el límite de caracteres.", "error");
    return;
  }
  submitButton.disabled = true;
  setStatus(statusBox, "Enviando comentario…");
  try {
    await addDoc(collection(window.commentsFirebase.db, "comments"), {
      name, text, status: "pending", authorId: window.commentsFirebase.user.uid, createdAt: serverTimestamp()
    });
    form.reset();
    count.textContent = "0";
    setStatus(statusBox, "Recibimos tu comentario. Aparecerá cuando sea aprobado.", "success");
  } catch (error) {
    console.error("No se pudo guardar el comentario", error);
    setStatus(statusBox, "No pudimos enviar tu comentario. Inténtalo de nuevo más tarde.", "error");
  } finally {
    submitButton.disabled = false;
  }
});

async function loadApprovedReplies(db, parentIds) {
  const groups = [];
  for (let index = 0; index < parentIds.length; index += 30) {
    groups.push(parentIds.slice(index, index + 30));
  }
  const snapshots = await Promise.all(groups.map(ids => getDocs(query(
    collection(db, "comments"),
    where("status", "==", "approved"),
    where("parentId", "in", ids),
    orderBy("createdAt", "asc"),
    limit(50)
  ))));
  return snapshots.flatMap(snapshot => snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
}

async function start() {
  if (!configured()) {
    list.innerHTML = "<li class=\"comment-empty\">Este espacio se activará cuando se complete la conexión de comentarios.</li>";
    setStatus(statusBox, "Falta conectar el proyecto de comentarios.");
    return;
  }
  try {
    const app = initializeApp(firebaseConfig);
    if (appCheckSiteKey) {
      const { initializeAppCheck, ReCaptchaV3Provider } = await import("https://www.gstatic.com/firebasejs/13.1.0/firebase-app-check.js");
      initializeAppCheck(app, { provider: new ReCaptchaV3Provider(appCheckSiteKey), isTokenAutoRefreshEnabled: true });
    }
    const auth = getAuth(app);
    const credential = await signInAnonymously(auth);
    const db = getFirestore(app);
    window.commentsFirebase = { db, user: credential.user };
    submitButton.disabled = false;
    const commentsQuery = query(collection(db, "comments"), where("status", "==", "approved"), orderBy("createdAt", "desc"), limit(50));
    const snapshot = await getDocs(commentsQuery);
    const approved = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const roots = approved.filter(item => !item.parentId);
    showComments(roots);
    try {
      const replies = await loadApprovedReplies(db, roots.map(item => item.id));
      showComments(roots, replies);
    } catch (error) {
      console.error("No se pudieron cargar las respuestas", error);
      setStatus(statusBox, "Los comentarios cargaron, pero no pudimos cargar las respuestas.", "error");
      return;
    }
    setStatus(statusBox, "Puedes comentar sin crear una cuenta. Los mensajes nuevos y sus respuestas se revisan antes de publicarse.");
  } catch (error) {
    console.error("Error al iniciar comentarios y sugerencias", error);
    setStatus(statusBox, "No pudimos conectar los comentarios. El administrador debe revisar la configuración.", "error");
    list.innerHTML = "<li class=\"comment-empty\">Los comentarios no están disponibles por el momento.</li>";
  }
}

start();
