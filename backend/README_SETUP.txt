ECOMMERCE FIREBASE BACKEND - SETUP

Folder location:
Put this backend folder inside your ecommerce frontend project if you want
to keep the current arrangement. This package expects the Firebase project
configuration files (firebase.json and .firebaserc) at the BACKEND ROOT.

1. Replace REPLACE_WITH_YOUR_FIREBASE_PROJECT_ID in .firebaserc with the
   Project ID shown in Firebase Console > Project settings > General.
2. Open a terminal in this backend folder.
3. Run: npm --prefix functions install
4. Run: firebase login
5. Run: firebase use --add
   Select the same Firebase project. This will configure the project alias.
6. Deploy Firestore rules and indexes:
   firebase deploy --only firestore:rules,firestore:indexes
7. For local testing, run:
   firebase emulators:start --only functions,firestore,auth
8. Cloud Functions deployment:
   firebase deploy --only functions

BILLING:
Deploying Cloud Functions requires the Firebase project to be on the Blaze
(pay-as-you-go) plan. Review billing with a parent/guardian before enabling
billing. You can use the local emulators without deploying functions.

ADMIN BOOTSTRAP:
1. Register a customer account in the frontend.
2. In Firebase Console > Firestore Database > users, open the document whose
   ID is that account's Firebase Authentication UID.
3. Set role to the exact string "admin".
4. Do not let customers edit their role. The supplied rules prevent a user
   from changing their own role.

FUNCTIONS INCLUDED:
- createUserProfile
- getMyProfile
- updateMyProfile
- createProduct
- updateProduct
- deleteProduct
- placeOrder
- getMyOrders
- updateOrderStatus
- adminGetOrders
- adminGetDashboard

IMPORTANT FRONTEND NOTE:
These are callable Cloud Functions. Your frontend must call them using the
Firebase Functions SDK (httpsCallable), in the same region "asia-south1".
The earlier frontend code may still read/write Firestore directly. Once these
rules are deployed, direct client writes to products and orders are denied.
The frontend's product/admin/order/cart code must be connected to these
functions before deploying the rules to a live store.

PRODUCT DOCUMENT FIELDS:
name (string), description (string), category (string), imageUrl (string),
price (number), stock (integer), active (boolean).

ORDER INPUT:
placeOrder expects:
{ items: [{ productId: "FIRESTORE_PRODUCT_DOC_ID", quantity: 2 }] }
It calculates the price and total from Firestore, and checks/decrements stock
inside a transaction. It does not process payments.

SECURITY:
Never put a Firebase service-account private key in frontend files.
Use a trusted payment provider and server-side payment verification before
marking any order as paid. This starter backend does not process payments.
