/**
 * Items Data Management Module
 * Handles item creation, querying, filtering, single-item retrieval, and auto-matching
 * Automatically falls back to reactive storage when Firebase is not yet configured.
 */
import { 
  db, 
  collection, 
  addDoc, 
  getDocs, 
  getDoc, 
  doc, 
  query, 
  where, 
  orderBy, 
  serverTimestamp, 
  updateDoc,
  isConfigured 
} from "./firebase-config.js";
import { ITEM_STATUS, DEFAULT_ITEM_IMAGE } from "./constants.js";
import { DIU_DEMO_ITEMS } from "./seed.js";

const ITEMS_COLLECTION = "items";

// Mapping dictionary to automatically update any existing items with new matching SVG assets
const SEED_IMAGE_MAP = {
  "Casio FX-991EX ClassWiz Scientific Calculator": "public/images/scientific-calculator.svg",
  "DIU Student ID Card with Green Lanyard": "public/images/diu-student-id.svg",
  "Navy Blue Compact Windproof Umbrella": "public/images/blue-umbrella.svg",
  "Anker 20000mAh Power Bank (Fast Charge)": "public/images/anker-powerbank.svg",
  "Spiral Engineering Notebook & Lecture Notes": "public/images/engineering-notebook.svg",
  "Black Leather Bi-fold Wallet with DIU Bus Pass": "public/images/leather-wallet.svg"
};

function getLocalItems() {
  try {
    const version = localStorage.getItem("diu_demo_items_version");
    const stored = localStorage.getItem("diu_local_items");
    
    if (!stored || version !== "v3") {
      let items = [];
      if (stored && version === "v2") {
        try {
          items = JSON.parse(stored);
        } catch (_) {
          items = [];
        }
      }

      if (!items || items.length === 0) {
        items = DIU_DEMO_ITEMS.map((item, idx) => ({
          id: "item_demo_" + (idx + 1),
          userId: "demo_student_" + (idx + 1),
          claimedByUserId: null,
          createdAt: { seconds: Math.floor(Date.now() / 1000) - (idx * 3600) },
          ...item
        }));
      } else {
        // Heal and update image URLs
        items = items.map(item => {
          if (SEED_IMAGE_MAP[item.title]) {
            return { ...item, imageUrl: SEED_IMAGE_MAP[item.title] };
          }
          if (item.imageUrl && item.imageUrl.includes("unsplash.com")) {
            return { ...item, imageUrl: DEFAULT_ITEM_IMAGE };
          }
          return item;
        });
      }
      localStorage.setItem("diu_local_items", JSON.stringify(items));
      localStorage.setItem("diu_demo_items_version", "v3");
      return items;
    }

    const items = JSON.parse(stored);
    return items.map(item => {
      if (SEED_IMAGE_MAP[item.title] && item.imageUrl !== SEED_IMAGE_MAP[item.title]) {
        item.imageUrl = SEED_IMAGE_MAP[item.title];
      }
      return item;
    });
  } catch (_) {
    return [];
  }
}

function saveLocalItems(items) {
  localStorage.setItem("diu_local_items", JSON.stringify(items));
}

/**
 * Create a new Lost or Found item
 */
export async function createItem({
  type,
  title,
  description,
  category,
  location,
  date,
  imageUrl,
  secretQuestion,
  userProfile
}) {
  if (!userProfile || !userProfile.uid) {
    throw new Error("You must be logged in to post an item.");
  }

  const finalImageUrl = imageUrl && imageUrl.trim() !== "" ? imageUrl.trim() : DEFAULT_ITEM_IMAGE;

  const newItem = {
    userId: userProfile.uid,
    reporterName: userProfile.fullName || "DIU Student",
    reporterStudentId: userProfile.studentId || "N/A",
    reporterPhone: userProfile.phone || "",
    reporterDepartment: userProfile.department || "",
    reporterEmail: userProfile.email || "",
    type: type,
    title: title.trim(),
    description: description.trim(),
    category: category,
    location: location,
    date: date,
    imageUrl: finalImageUrl,
    secretQuestion: type === "found" ? (secretQuestion || "").trim() : "",
    status: ITEM_STATUS.OPEN,
    claimedByUserId: null
  };

  if (!isConfigured()) {
    const items = getLocalItems();
    const itemWithId = {
      id: "item_" + Date.now(),
      ...newItem,
      createdAt: { seconds: Math.floor(Date.now() / 1000) }
    };
    items.unshift(itemWithId);
    saveLocalItems(items);
    return itemWithId;
  }

  const docRef = await addDoc(collection(db, ITEMS_COLLECTION), {
    ...newItem,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return { id: docRef.id, ...newItem };
}

/**
 * Fetch a single item by ID
 */
export async function getItemById(itemId) {
  if (!isConfigured()) {
    const items = getLocalItems();
    return items.find(i => i.id === itemId) || null;
  }

  const docRef = doc(db, ITEMS_COLLECTION, itemId);
  const snap = await getDoc(docRef);
  if (snap.exists()) {
    return { id: snap.id, ...snap.data() };
  }
  return null;
}

/**
 * Fetch all items with filters
 */
export async function getItems({ type, category, location, status } = {}) {
  let items = [];

  if (!isConfigured()) {
    items = getLocalItems();
  } else {
    try {
      const colRef = collection(db, ITEMS_COLLECTION);
      const q = query(colRef, orderBy("createdAt", "desc"));
      const snapshot = await getDocs(q);
      items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (err) {
      console.warn("Firestore read failed, falling back to local:", err);
      items = getLocalItems();
    }
  }

  if (type && type !== "all") {
    items = items.filter(item => item.type === type);
  }
  if (category && category !== "all") {
    items = items.filter(item => item.category === category);
  }
  if (location && location !== "all") {
    items = items.filter(item => item.location === location);
  }
  if (status && status !== "all") {
    items = items.filter(item => item.status === status);
  }

  return items;
}

/**
 * Fetch items posted by a specific user
 */
export async function getItemsByUser(userId) {
  if (!isConfigured()) {
    const items = getLocalItems();
    return items.filter(i => i.userId === userId);
  }

  try {
    const colRef = collection(db, ITEMS_COLLECTION);
    const q = query(colRef, where("userId", "==", userId));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    return items.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    console.warn("Firestore getItemsByUser failed:", err);
    return getLocalItems().filter(i => i.userId === userId);
  }
}

/**
 * Update item status
 */
export async function updateItemStatus(itemId, newStatus, claimedByUserId = null) {
  if (!isConfigured()) {
    const items = getLocalItems();
    const item = items.find(i => i.id === itemId);
    if (item) {
      item.status = newStatus;
      if (claimedByUserId) item.claimedByUserId = claimedByUserId;
      saveLocalItems(items);
    }
    return;
  }

  const docRef = doc(db, ITEMS_COLLECTION, itemId);
  const updateData = {
    status: newStatus,
    updatedAt: serverTimestamp()
  };
  if (claimedByUserId) {
    updateData.claimedByUserId = claimedByUserId;
  }
  await updateDoc(docRef, updateData);
}

/**
 * Auto-Match Algorithm
 */
export async function findMatchingItems(currentItem) {
  if (!currentItem) return [];
  const targetType = currentItem.type === "lost" ? "found" : "lost";
  
  try {
    const all = await getItems({ type: targetType, status: ITEM_STATUS.OPEN });

    return all
      .filter(candidate => candidate.id !== currentItem.id)
      .map(candidate => {
        let score = 0;
        const reasons = [];

        if (candidate.category && candidate.category === currentItem.category) {
          score += 5;
          reasons.push(`Same Category (${candidate.category})`);
        }

        if (candidate.location && candidate.location === currentItem.location) {
          score += 4;
          reasons.push(`Same DIU Location (${candidate.location})`);
        }

        const curWords = (currentItem.title || "").toLowerCase().split(/\s+/).filter(w => w.length > 3);
        const candWords = (candidate.title || "").toLowerCase().split(/\s+/).filter(w => w.length > 3);
        const commonWords = curWords.filter(w => candWords.includes(w));
        if (commonWords.length > 0) {
          score += commonWords.length * 3;
          reasons.push(`Matching Keyword: "${commonWords.join(", ")}"`);
        }

        return { item: candidate, score, reasons };
      })
      .filter(m => m.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  } catch (err) {
    console.error("Error computing auto-matches:", err);
    return [];
  }
}
