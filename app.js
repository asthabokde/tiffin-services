import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, collection, addDoc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

let db, auth, userId = null, appId = "default-app-id";

window.onload = function () {
  const firebaseConfig = typeof __firebase_config !== "undefined" ? JSON.parse(__firebase_config) : {};
  appId = typeof __app_id !== "undefined" ? __app_id : appId;
  const initialAuthToken = typeof __initial_auth_token !== "undefined" ? __initial_auth_token : null;

  // Init Firebase
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  auth = getAuth(app);

  // Auth
  const authenticateUser = async () => {
    try {
      if (initialAuthToken) {
        await signInWithCustomToken(auth, initialAuthToken);
      } else {
        await signInAnonymously(auth);
      }
    } catch (err) {
      console.error("Auth failed:", err);
      try { await signInAnonymously(auth); } catch {}
    }
  };

  onAuthStateChanged(auth, (user) => {
    if (user) {
      userId = user.uid;
      document.getElementById("user-id-display").textContent = `User ID: ${userId}`;
      fetchAndRenderFeedbacks();
    } else {
      userId = null;
      document.getElementById("user-id-display").textContent = "User ID: —";
    }
  });

  authenticateUser();

  // Fetch feedbacks
  const fetchAndRenderFeedbacks = () => {
    const feedbacksContainer = document.getElementById("feedbacks-container");
    if (!feedbacksContainer) return;
    onSnapshot(collection(db, `artifacts/${appId}/public/data/feedbacks`), (snap) => {
      feedbacksContainer.innerHTML = "";
      snap.forEach((doc) => {
        const f = doc.data();
        const stars = "⭐".repeat(f.rating);
        const card = document.createElement("div");
        card.className = "p-6 bg-white rounded-lg shadow-md border-t-4 border-yellow-400 transition-transform hover:scale-105";
        card.innerHTML = `
          <div class="flex items-center gap-2 mb-2">
            <span class="text-xl">${stars}</span>
            <span class="text-xs text-gray-400">(${f.rating} / 5)</span>
          </div>
          <p class="text-gray-600 italic mb-4">"${f.comment}"</p>
          <p class="text-red-600 font-semibold">- ${f.name} <br> <span class="text-sm text-gray-500">${f.userId}</span></p>
        `;
        feedbacksContainer.appendChild(card);
      });
    });
  };

  // Submit feedback
  document.getElementById("feedback-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const rating = document.querySelector('input[name="rating"]:checked')?.value || 0;
    const comment = document.getElementById("feedback-comment").value.trim();
    const name = document.getElementById("feedback-name").value.trim();
    if (!userId) return showMessage("Please wait for auth.", "error");
    if (!rating || !comment || !name) return showMessage("Fill all fields.", "error");

    try {
      await addDoc(collection(db, `artifacts/${appId}/public/data/feedbacks`), {
        userId, name, rating: Number(rating), comment, createdAt: serverTimestamp(),
      });
      document.getElementById("feedback-form").reset();
      toggleModal("feedback-modal", false);
      showMessage("Feedback submitted!", "success");
    } catch {
      showMessage("Error submitting feedback.", "error");
    }
  });

  // Place order
  document.querySelectorAll(".cta-button").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const card = e.target.closest(".plan-card");
      const planName = card?.querySelector("h3")?.textContent || "Unspecified";
      const price = card?.querySelector(".plan-price")?.textContent || "Variable";
      placeOrder(planName, price);
    });
  });

  const placeOrder = async (planName, price) => {
    if (!userId) return showMessage("Please wait for auth.", "error");
    try {
      await addDoc(collection(db, `artifacts/${appId}/users/${userId}/orders`), {
        planName, price, orderDate: serverTimestamp(), status: "Pending",
      });
      showMessage(`Order for ${planName} placed!`, "success");
    } catch {
      showMessage("Error placing order.", "error");
    }
  };

  // UI helpers
  const toggleModal = (id, show) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("hidden", !show);
  };

  const showMessage = (msg, type) => {
    const box = document.getElementById("message-box");
    box.textContent = msg;
    box.classList.remove("hidden", "bg-red-600", "bg-green-600");
    box.classList.add(type === "error" ? "bg-red-600" : "bg-green-600");
    setTimeout(() => box.classList.add("hidden"), 4000);
  };

  // Modal / menu buttons
  document.getElementById("open-menu-btn").onclick = () => toggleModal("sidebar", true);
  document.getElementById("close-menu-btn").onclick = () => toggleModal("sidebar", false);
  document.getElementById("close-terms-btn").onclick = () => toggleModal("terms-modal", false);
  document.getElementById("close-feedback-btn").onclick = () => toggleModal("feedback-modal", false);
  document.getElementById("close-feedback-btn-2").onclick = () => toggleModal("feedback-modal", false);
  document.querySelector("#feedbacks .section-subtitle").onclick = () => toggleModal("feedback-modal", true);
  document.getElementById("open-terms-btn").onclick = (e) => { e.preventDefault(); toggleModal("terms-modal", true); };
  document.getElementById("open-terms-btn-menu").onclick = (e) => { e.preventDefault(); toggleModal("terms-modal", true); };
  document.getElementById("open-cart-btn-top").onclick = () => showMessage("Cart coming soon!", "info");
  document.getElementById("open-login-btn-top").onclick = () => showMessage("You’re already authenticated!", "info");

  // Loader hide
  setTimeout(() => {
    document.getElementById("loader-overlay").classList.add("loader-fade-out");
    document.getElementById("main-content").classList.remove("invisible");
    setTimeout(() => document.getElementById("loader-overlay").style.display = "none", 500);
    if (window.lucide) window.lucide.createIcons();
  }, 2500);
};
