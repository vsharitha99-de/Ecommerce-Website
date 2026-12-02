const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { setGlobalOptions } = require("firebase-functions/v2");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

initializeApp();

const db = getFirestore();

setGlobalOptions({
  region: "asia-south1",
  maxInstances: 10,
});

function requireAuth(request) {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Please sign in first.");
  }
  return request.auth.uid;
}

async function requireAdmin(request) {
  const uid = requireAuth(request);

  // Admin access is granted by a trusted administrator by setting
  // users/{uid}.role = "admin" in the Firebase Console.
  const userSnap = await db.collection("users").doc(uid).get();

  if (!userSnap.exists || userSnap.data().role !== "admin") {
    throw new HttpsError("permission-denied", "Administrator access required.");
  }

  return uid;
}

function cleanString(value, field, maxLength = 200) {
  if (typeof value !== "string" || !value.trim()) {
    throw new HttpsError("invalid-argument", `${field} is required.`);
  }
  const result = value.trim();
  if (result.length > maxLength) {
    throw new HttpsError("invalid-argument", `${field} is too long.`);
  }
  return result;
}

function validPrice(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function validStock(value) {
  return Number.isInteger(value) && value >= 0;
}

// Create or refresh the signed-in customer's own profile.
exports.createUserProfile = onCall(async (request) => {
  const uid = requireAuth(request);
  const email = request.auth.token.email || "";
  const displayName =
    typeof request.data?.displayName === "string"
      ? request.data.displayName.trim().slice(0, 100)
      : "";

  const ref = db.collection("users").doc(uid);
  const snap = await ref.get();

  if (!snap.exists) {
    await ref.set({
      uid,
      email,
      displayName,
      role: "customer",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  } else {
    await ref.set({
      email,
      ...(displayName ? { displayName } : {}),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
  }

  return { success: true, uid };
});

exports.getMyProfile = onCall(async (request) => {
  const uid = requireAuth(request);
  const snap = await db.collection("users").doc(uid).get();

  if (!snap.exists) {
    throw new HttpsError("not-found", "Profile not found. Create your profile first.");
  }

  return { profile: snap.data() };
});

exports.updateMyProfile = onCall(async (request) => {
  const uid = requireAuth(request);
  const allowed = {};
  const data = request.data || {};

  if (data.displayName !== undefined) {
    if (typeof data.displayName !== "string" || data.displayName.trim().length > 100) {
      throw new HttpsError("invalid-argument", "Invalid display name.");
    }
    allowed.displayName = data.displayName.trim();
  }

  if (data.phone !== undefined) {
    if (typeof data.phone !== "string" || data.phone.length > 30) {
      throw new HttpsError("invalid-argument", "Invalid phone number.");
    }
    allowed.phone = data.phone.trim();
  }

  if (data.address !== undefined) {
    if (typeof data.address !== "string" || data.address.length > 500) {
      throw new HttpsError("invalid-argument", "Invalid address.");
    }
    allowed.address = data.address.trim();
  }

  if (Object.keys(allowed).length === 0) {
    throw new HttpsError("invalid-argument", "No profile fields supplied.");
  }

  allowed.updatedAt = FieldValue.serverTimestamp();
  const profileRef = db.collection("users").doc(uid);
const profileSnap = await profileRef.get();

if (!profileSnap.exists) {
  throw new HttpsError(
    "not-found",
    "Profile not found. Create your profile first."
  );
}

await profileRef.set(allowed, { merge: true });

  return { success: true };
});

// Product fields used by this starter backend:
// name, description, category, imageUrl, price, stock, active
exports.createProduct = onCall(async (request) => {
  await requireAdmin(request);
  const data = request.data || {};

  const product = {
    name: cleanString(data.name, "Product name", 120),
    description: typeof data.description === "string" ? data.description.trim().slice(0, 3000) : "",
    category: typeof data.category === "string" ? data.category.trim().slice(0, 80) : "",
    imageUrl: typeof data.imageUrl === "string" ? data.imageUrl.trim().slice(0, 2000) : "",
    price: data.price,
    stock: data.stock,
    active: data.active !== false,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (!validPrice(product.price)) {
    throw new HttpsError("invalid-argument", "Price must be a non-negative number.");
  }
  if (!validStock(product.stock)) {
    throw new HttpsError("invalid-argument", "Stock must be a non-negative whole number.");
  }

  const ref = await db.collection("products").add(product);
  return { success: true, productId: ref.id };
});

exports.updateProduct = onCall(async (request) => {
  await requireAdmin(request);
  const productId = cleanString(request.data?.productId, "Product ID", 150);
  const data = request.data || {};
  const updates = {};

  for (const field of ["name", "description", "category", "imageUrl"]) {
    if (data[field] !== undefined) {
      if (typeof data[field] !== "string") {
        throw new HttpsError("invalid-argument", `Invalid ${field}.`);
      }
      updates[field] = data[field].trim();
    }
  }

  if (updates.name !== undefined) {
    updates.name = cleanString(updates.name, "Product name", 120);
  }
  if (updates.description !== undefined) updates.description = updates.description.slice(0, 3000);
  if (updates.category !== undefined) updates.category = updates.category.slice(0, 80);
  if (updates.imageUrl !== undefined) updates.imageUrl = updates.imageUrl.slice(0, 2000);

  if (data.price !== undefined) {
    if (!validPrice(data.price)) throw new HttpsError("invalid-argument", "Invalid price.");
    updates.price = data.price;
  }

  if (data.stock !== undefined) {
    if (!validStock(data.stock)) throw new HttpsError("invalid-argument", "Invalid stock.");
    updates.stock = data.stock;
  }

  if (data.active !== undefined) {
    if (typeof data.active !== "boolean") throw new HttpsError("invalid-argument", "Invalid active flag.");
    updates.active = data.active;
  }

  if (Object.keys(updates).length === 0) {
    throw new HttpsError("invalid-argument", "No product fields supplied.");
  }

  updates.updatedAt = FieldValue.serverTimestamp();
  const ref = db.collection("products").doc(productId);
  const snap = await ref.get();

  if (!snap.exists) throw new HttpsError("not-found", "Product not found.");

  await ref.update(updates);
  return { success: true };
});

exports.deleteProduct = onCall(async (request) => {
  await requireAdmin(request);
  const productId = cleanString(request.data?.productId, "Product ID", 150);
  const ref = db.collection("products").doc(productId);
  const snap = await ref.get();

  if (!snap.exists) throw new HttpsError("not-found", "Product not found.");

  // Keep old orders intact; only remove the product catalogue document.
  await ref.delete();
  return { success: true };
});

// Orders are created on the server. The browser cannot choose the final total.
exports.placeOrder = onCall(async (request) => {
  const uid = requireAuth(request);
  const items = request.data?.items;

  if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
    throw new HttpsError("invalid-argument", "Your cart is empty or contains too many items.");
  }

  const normalized = [];
  const seen = new Set();

  for (const item of items) {
    const productId = cleanString(item?.productId, "Product ID", 150);
    const quantity = item?.quantity;

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      throw new HttpsError("invalid-argument", "Each quantity must be between 1 and 20.");
    }
    if (seen.has(productId)) {
      throw new HttpsError("invalid-argument", "Duplicate products are not allowed in one order.");
    }
    seen.add(productId);
    normalized.push({ productId, quantity });
  }

  const orderRef = db.collection("orders").doc();

  const orderResult = await db.runTransaction(async (transaction) => {
    const productRefs = normalized.map((item) => db.collection("products").doc(item.productId));
    const productSnaps = [];

    // Read every product before writing, as required by Firestore transactions.
    for (const ref of productRefs) {
      productSnaps.push(await transaction.get(ref));
    }

    const orderItems = [];
    let total = 0;

    for (let i = 0; i < normalized.length; i++) {
      const snap = productSnaps[i];
      const requested = normalized[i];

      if (!snap.exists) {
        throw new HttpsError("not-found", `Product ${requested.productId} was not found.`);
      }

      const product = snap.data();
      if (product.active === false) {
        throw new HttpsError("failed-precondition", `${product.name || "A product"} is unavailable.`);
      }

      const price = product.price;
      const stock = product.stock;

      if (!validPrice(price) || !validStock(stock)) {
        throw new HttpsError("failed-precondition", "A product has invalid price or stock data.");
      }
      if (stock < requested.quantity) {
        throw new HttpsError("failed-precondition", `Not enough stock for ${product.name || "a product"}.`);
      }

      const lineTotal = Math.round(price * requested.quantity * 100) / 100;
      total = Math.round((total + lineTotal) * 100) / 100;

      orderItems.push({
        productId: requested.productId,
        name: product.name || "Product",
        imageUrl: product.imageUrl || "",
        price,
        quantity: requested.quantity,
        lineTotal,
      });
    }

    for (let i = 0; i < normalized.length; i++) {
      transaction.update(productRefs[i], {
        stock: productSnaps[i].data().stock - normalized[i].quantity,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    transaction.set(orderRef, {
      userId: uid,
      items: orderItems,
      total,
      currency: "INR",
      status: "pending",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return { total, itemCount: orderItems.length };
  });

  return { success: true, orderId: orderRef.id, ...orderResult };
});

exports.getMyOrders = onCall(async (request) => {
  const uid = requireAuth(request);
  const snap = await db.collection("orders")
    .where("userId", "==", uid)
    .orderBy("createdAt", "desc")
    .limit(50)
    .get();

  return {
    orders: snap.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
  };
});

exports.updateOrderStatus = onCall(async (request) => {
  await requireAdmin(request);
  const orderId = cleanString(request.data?.orderId, "Order ID", 150);
  const status = request.data?.status;
  const allowedStatuses = ["pending", "processing", "shipped", "delivered", "cancelled"];

  if (!allowedStatuses.includes(status)) {
    throw new HttpsError("invalid-argument", "Invalid order status.");
  }

  const ref = db.collection("orders").doc(orderId);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpsError("not-found", "Order not found.");

  await ref.update({
    status,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return { success: true };
});

exports.adminGetOrders = onCall(async (request) => {
  await requireAdmin(request);
  const snap = await db.collection("orders")
    .orderBy("createdAt", "desc")
    .limit(100)
    .get();

  return {
    orders: snap.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
  };
});

exports.adminGetDashboard = onCall(async (request) => {
  await requireAdmin(request);

  const [productsCount, ordersCount, usersCount] = await Promise.all([
    db.collection("products").count().get(),
    db.collection("orders").count().get(),
    db.collection("users").count().get(),
  ]);

  return {
    products: productsCount.data().count,
    orders: ordersCount.data().count,
    users: usersCount.data().count,
  };
});
