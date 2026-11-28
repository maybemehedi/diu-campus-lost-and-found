/**
 * Authentication Module
 * Handles User Registration, Login, Logout, and User Profile fetching
 * Supports live Firebase Auth with local fallback when unconfigured.
 */
import { 
  auth, 
  db, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updateProfile,
  doc, 
  setDoc, 
  getDoc, 
  serverTimestamp,
  isConfigured 
} from "./firebase-config.js";

function getLocalUsers() {
  try {
    return JSON.parse(localStorage.getItem("diu_local_users") || "[]");
  } catch (_) {
    return [];
  }
}

function saveLocalUsers(users) {
  localStorage.setItem("diu_local_users", JSON.stringify(users));
}

/**
 * Register a new DIU student
 */
export async function registerUser({ fullName, studentId, department, email, phone, password }) {
  const cleanEmail = email.trim().toLowerCase();
  const cleanStudentId = studentId.trim();

  if (!isConfigured()) {
    const users = getLocalUsers();
    if (users.find(u => u.email === cleanEmail)) {
      throw new Error("An account with this DIU email already exists.");
    }
    const uid = "user_" + Date.now();
    const userProfile = {
      uid,
      fullName: fullName.trim(),
      studentId: cleanStudentId,
      department,
      email: cleanEmail,
      phone: phone.trim(),
      password,
      createdAt: new Date().toISOString()
    };
    users.push(userProfile);
    saveLocalUsers(users);
    localStorage.setItem("diu_user_profile", JSON.stringify(userProfile));
    return userProfile;
  }

  // Live Firebase Auth
  const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  const user = userCredential.user;
  await updateProfile(user, { displayName: fullName.trim() });

  const userProfile = {
    uid: user.uid,
    fullName: fullName.trim(),
    studentId: cleanStudentId,
    department: department,
    email: cleanEmail,
    phone: phone.trim(),
    createdAt: serverTimestamp()
  };

  await setDoc(doc(db, "users", user.uid), userProfile);
  localStorage.setItem("diu_user_profile", JSON.stringify({
    uid: user.uid,
    fullName: fullName.trim(),
    studentId: cleanStudentId,
    department,
    email: cleanEmail,
    phone: phone.trim()
  }));

  return userProfile;
}

/**
 * Sign in existing student
 */
export async function loginUser(email, password) {
  const cleanEmail = email.trim().toLowerCase();

  if (!isConfigured()) {
    const users = getLocalUsers();
    const found = users.find(u => u.email === cleanEmail && u.password === password);
    if (!found) {
      throw new Error("Invalid DIU email or password.");
    }
    localStorage.setItem("diu_user_profile", JSON.stringify(found));
    return { user: { uid: found.uid, email: found.email, displayName: found.fullName }, profile: found };
  }

  const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, password);
  const user = userCredential.user;
  const profile = await getUserProfile(user.uid);
  if (profile) {
    localStorage.setItem("diu_user_profile", JSON.stringify(profile));
  }
  return { user, profile };
}

/**
 * Logout student
 */
export async function logoutUser() {
  localStorage.removeItem("diu_user_profile");
  if (isConfigured()) {
    await signOut(auth);
  }
}

/**
 * Fetch profile data for a given UID
 */
export async function getUserProfile(uid) {
  if (!isConfigured()) {
    const users = getLocalUsers();
    return users.find(u => u.uid === uid) || null;
  }
  try {
    const docRef = doc(db, "users", uid);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data();
    }
  } catch (err) {
    console.error("Error fetching user profile:", err);
  }
  return null;
}

/**
 * Listen to auth state changes
 */
export function initAuthListener(onStateChange) {
  if (!isConfigured()) {
    const cached = localStorage.getItem("diu_user_profile");
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        onStateChange({ uid: parsed.uid, email: parsed.email, displayName: parsed.fullName }, parsed);
        return;
      } catch (_) {}
    }
    onStateChange(null, null);
    return;
  }

  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      let profile = null;
      const cached = localStorage.getItem("diu_user_profile");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (parsed.uid === user.uid) profile = parsed;
        } catch (_) {}
      }

      if (!profile) {
        profile = await getUserProfile(user.uid);
        if (profile) {
          localStorage.setItem("diu_user_profile", JSON.stringify(profile));
        }
      }
      onStateChange(user, profile);
    } else {
      localStorage.removeItem("diu_user_profile");
      onStateChange(null, null);
    }
  });
}
