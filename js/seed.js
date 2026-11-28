/**
 * Realistic DIU Demo Dataset
 * Curated specifically for Daffodil International University (DIU) Ashulia Campus
 */
import { db, collection, addDoc, serverTimestamp, isConfigured } from "./firebase-config.js";
import { ITEM_STATUS } from "./constants.js";

export const DIU_DEMO_ITEMS = [
  {
    type: "found",
    title: "Casio FX-991EX ClassWiz Scientific Calculator",
    description: "Found on a desk in Annex Building Room 402 after MAT101 lecture. Black and white casing with a small student initials sticker on the back cover.",
    category: "Calculator & Books",
    location: "Annex Building",
    date: new Date().toISOString().split("T")[0],
    imageUrl: "public/images/scientific-calculator.svg",
    secretQuestion: "What handwritten initials or marker symbol is on the back battery cover?",
    status: ITEM_STATUS.OPEN,
    reporterName: "Tanvir Ahmed",
    reporterStudentId: "241-15-7812",
    reporterDepartment: "SWE",
    reporterPhone: "01711223344"
  },
  {
    type: "found",
    title: "DIU Student ID Card with Green Lanyard",
    description: "Found near Knowledge Tower ground floor elevator lobby. Official Daffodil International University RFID smart card in a transparent card sleeve.",
    category: "ID Card",
    location: "Knowledge Tower",
    date: new Date().toISOString().split("T")[0],
    imageUrl: "public/images/diu-student-id.svg",
    secretQuestion: "What is the full student name and Department printed on the front of this ID?",
    status: ITEM_STATUS.OPEN,
    reporterName: "Nusrat Jahan",
    reporterStudentId: "233-15-4421",
    reporterDepartment: "CSE",
    reporterPhone: "01822334455"
  },
  {
    type: "lost",
    title: "Navy Blue Compact Windproof Umbrella",
    description: "Left on DIU Route-3 (Ashulia to Dhanmondi campus bus), 4th row window seat during the 5:00 PM trip. Automatic button handle.",
    category: "Others",
    location: "DIU Bus / Transport",
    date: new Date().toISOString().split("T")[0],
    imageUrl: "public/images/blue-umbrella.svg",
    secretQuestion: "",
    status: ITEM_STATUS.OPEN,
    reporterName: "Rafiqul Islam",
    reporterStudentId: "221-15-9901",
    reporterDepartment: "EEE",
    reporterPhone: "01933445566"
  },
  {
    type: "found",
    title: "Anker 20000mAh Power Bank (Fast Charge)",
    description: "Found left connected near the charging station at DIU Central Library 2nd floor reading hall. Dark matte finish with dual USB-C ports.",
    category: "Electronics",
    location: "DIU Central Library",
    date: new Date().toISOString().split("T")[0],
    imageUrl: "public/images/anker-powerbank.svg",
    secretQuestion: "What brand logo is printed on the front, and what color is the charging cable attached?",
    status: ITEM_STATUS.OPEN,
    reporterName: "Sadia Sultana",
    reporterStudentId: "242-15-1034",
    reporterDepartment: "BBA",
    reporterPhone: "01644556677"
  },
  {
    type: "lost",
    title: "Spiral Engineering Notebook & Lecture Notes",
    description: "Lost in CSE & Innovation Lab 3 during Algorithm lab test. Contains handwritten notes for CSE221 and a DIU course syllabus.",
    category: "Calculator & Books",
    location: "CSE & Innovation Labs",
    date: new Date().toISOString().split("T")[0],
    imageUrl: "public/images/engineering-notebook.svg",
    secretQuestion: "",
    status: ITEM_STATUS.OPEN,
    reporterName: "Arif Hossain",
    reporterStudentId: "213-15-6677",
    reporterDepartment: "CSE",
    reporterPhone: "01755667788"
  },
  {
    type: "found",
    title: "Black Leather Bi-fold Wallet with DIU Bus Pass",
    description: "Found on a bench at Green Garden & Food Court near the pond pavilion. Safely placed in custody for rightful owner verification.",
    category: "Wallet & Keys",
    location: "Green Garden & Food Court",
    date: new Date().toISOString().split("T")[0],
    imageUrl: "public/images/leather-wallet.svg",
    secretQuestion: "What specific bank card or currency denomination is inside the central pocket?",
    status: ITEM_STATUS.OPEN,
    reporterName: "Kazi Fahim",
    reporterStudentId: "251-15-8899",
    reporterDepartment: "English",
    reporterPhone: "01866778899"
  }
];

/**
 * Reset and re-seed demo data
 */
export async function seedDemoData(currentUser = null, forceReset = true) {
  if (!isConfigured()) {
    const itemsToAdd = DIU_DEMO_ITEMS.map((item, idx) => ({
      id: "item_demo_" + (idx + 1),
      userId: currentUser ? currentUser.uid : "demo_student_" + (idx + 1),
      claimedByUserId: null,
      createdAt: { seconds: Math.floor(Date.now() / 1000) - (idx * 3600) },
      ...item
    }));

    // Reset local items cleanly with new images
    localStorage.setItem("diu_local_items", JSON.stringify(itemsToAdd));
    localStorage.setItem("diu_demo_items_version", "v3");
    // Clear demo claims
    localStorage.removeItem("diu_local_claims");
    return itemsToAdd.length;
  }

  // Firestore seeding - Check existing items and update or add
  try {
    const colRef = collection(db, "items");
    const snapshot = await getDocs(colRef);
    const existing = [];
    snapshot.forEach(docSnap => {
      existing.push({ docId: docSnap.id, data: docSnap.data() });
    });

    let updatedCount = 0;
    for (const demoItem of DIU_DEMO_ITEMS) {
      // Find matching item by title if already seeded
      const match = existing.find(e => e.data.title === demoItem.title);
      if (match) {
        // Update document with new accurate image path
        const docRef = doc(db, "items", match.docId);
        await updateDoc(docRef, {
          imageUrl: demoItem.imageUrl,
          updatedAt: serverTimestamp()
        });
        updatedCount++;
      } else {
        // Add new document
        const fallbackUid = currentUser ? currentUser.uid : "demo_diu_system";
        const docData = {
          ...demoItem,
          userId: currentUser ? currentUser.uid : fallbackUid,
          claimedByUserId: null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        await addDoc(colRef, docData);
        updatedCount++;
      }
    }
    return updatedCount;
  } catch (err) {
    console.error("Firestore seeding error:", err);
    throw err;
  }
}
