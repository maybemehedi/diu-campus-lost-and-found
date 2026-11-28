/**
 * Claims Management Module
 * Handles claim submission, verification review, approval, rejection,
 * and contact info revelation between matched DIU students.
 */
import { 
  db, 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  query, 
  where, 
  serverTimestamp, 
  updateDoc,
  isConfigured 
} from "./firebase-config.js";
import { updateItemStatus } from "./items.js";
import { ITEM_STATUS } from "./constants.js";

const CLAIMS_COLLECTION = "claims";

export const CLAIM_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected"
};

function getLocalClaims() {
  try {
    return JSON.parse(localStorage.getItem("diu_local_claims") || "[]");
  } catch (_) {
    return [];
  }
}

function saveLocalClaims(claims) {
  localStorage.setItem("diu_local_claims", JSON.stringify(claims));
}

/**
 * Submit a claim on an item
 */
export async function submitClaim({
  itemId,
  itemTitle,
  itemPosterId,
  itemPosterPhone,
  claimantProfile,
  secretAnswer,
  additionalProof
}) {
  if (!claimantProfile || !claimantProfile.uid) {
    throw new Error("You must be logged in to claim an item.");
  }

  if (claimantProfile.uid === itemPosterId) {
    throw new Error("You cannot submit a claim on your own post.");
  }

  const existingClaims = await getClaimsForItem(itemId);
  const alreadyClaimed = existingClaims.some(c => c.claimantId === claimantProfile.uid && c.status !== CLAIM_STATUS.REJECTED);
  if (alreadyClaimed) {
    throw new Error("You have already submitted an active claim for this item.");
  }

  const claimData = {
    itemId,
    itemTitle: itemTitle || "Item",
    itemPosterId,
    itemPosterPhone: itemPosterPhone || "",
    claimantId: claimantProfile.uid,
    claimantName: claimantProfile.fullName || "DIU Student",
    claimantStudentId: claimantProfile.studentId || "N/A",
    claimantDepartment: claimantProfile.department || "",
    claimantPhone: claimantProfile.phone || "",
    claimantEmail: claimantProfile.email || "",
    secretAnswer: (secretAnswer || "").trim(),
    additionalProof: (additionalProof || "").trim(),
    status: CLAIM_STATUS.PENDING
  };

  if (!isConfigured()) {
    const claims = getLocalClaims();
    const newClaim = {
      id: "claim_" + Date.now(),
      ...claimData,
      createdAt: { seconds: Math.floor(Date.now() / 1000) }
    };
    claims.unshift(newClaim);
    saveLocalClaims(claims);
    return newClaim;
  }

  const docRef = await addDoc(collection(db, CLAIMS_COLLECTION), {
    ...claimData,
    createdAt: serverTimestamp(),
    resolvedAt: null
  });
  return { id: docRef.id, ...claimData };
}

/**
 * Fetch all claims for a specific item
 */
export async function getClaimsForItem(itemId) {
  if (!isConfigured()) {
    const claims = getLocalClaims();
    return claims.filter(c => c.itemId === itemId);
  }

  try {
    const q = query(
      collection(db, CLAIMS_COLLECTION),
      where("itemId", "==", itemId)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.warn("Firestore getClaimsForItem failed, using local:", err);
    return getLocalClaims().filter(c => c.itemId === itemId);
  }
}

/**
 * Fetch all incoming claims for poster
 */
export async function getIncomingClaimsForPoster(posterUid) {
  if (!isConfigured()) {
    const claims = getLocalClaims();
    return claims.filter(c => c.itemPosterId === posterUid);
  }

  try {
    const q = query(
      collection(db, CLAIMS_COLLECTION),
      where("itemPosterId", "==", posterUid)
    );
    const snap = await getDocs(q);
    const claims = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return claims.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    console.warn("Firestore getIncomingClaimsForPoster failed, using local:", err);
    return getLocalClaims().filter(c => c.itemPosterId === posterUid);
  }
}

/**
 * Fetch all claims submitted by current user
 */
export async function getMySubmittedClaims(claimantUid) {
  if (!isConfigured()) {
    const claims = getLocalClaims();
    return claims.filter(c => c.claimantId === claimantUid);
  }

  try {
    const q = query(
      collection(db, CLAIMS_COLLECTION),
      where("claimantId", "==", claimantUid)
    );
    const snap = await getDocs(q);
    const claims = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return claims.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    console.warn("Firestore getMySubmittedClaims failed, using local:", err);
    return getLocalClaims().filter(c => c.claimantId === claimantUid);
  }
}

/**
 * Approve a claim
 */
export async function approveClaim(claimId, itemId, claimantUserId) {
  if (!isConfigured()) {
    const claims = getLocalClaims();
    const target = claims.find(c => c.id === claimId);
    if (target) {
      target.status = CLAIM_STATUS.APPROVED;
      target.resolvedAt = new Date().toISOString();
    }
    // Reject others for same item
    claims.forEach(c => {
      if (c.itemId === itemId && c.id !== claimId && c.status === CLAIM_STATUS.PENDING) {
        c.status = CLAIM_STATUS.REJECTED;
      }
    });
    saveLocalClaims(claims);
    await updateItemStatus(itemId, ITEM_STATUS.CLAIMED, claimantUserId);
    return;
  }

  const claimRef = doc(db, CLAIMS_COLLECTION, claimId);
  await updateDoc(claimRef, {
    status: CLAIM_STATUS.APPROVED,
    resolvedAt: serverTimestamp()
  });

  await updateItemStatus(itemId, ITEM_STATUS.CLAIMED, claimantUserId);

  try {
    const otherClaims = await getClaimsForItem(itemId);
    for (const other of otherClaims) {
      if (other.id !== claimId && other.status === CLAIM_STATUS.PENDING) {
        await updateDoc(doc(db, CLAIMS_COLLECTION, other.id), {
          status: CLAIM_STATUS.REJECTED,
          resolvedAt: serverTimestamp()
        });
      }
    }
  } catch (err) {
    console.warn("Error rejecting other claims:", err);
  }
}

/**
 * Reject a claim
 */
export async function rejectClaim(claimId) {
  if (!isConfigured()) {
    const claims = getLocalClaims();
    const target = claims.find(c => c.id === claimId);
    if (target) {
      target.status = CLAIM_STATUS.REJECTED;
      target.resolvedAt = new Date().toISOString();
      saveLocalClaims(claims);
    }
    return;
  }

  const claimRef = doc(db, CLAIMS_COLLECTION, claimId);
  await updateDoc(claimRef, {
    status: CLAIM_STATUS.REJECTED,
    resolvedAt: serverTimestamp()
  });
}
