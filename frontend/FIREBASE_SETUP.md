# ShopEase Firebase setup

## 1. Add your Firebase Web App configuration

Open Firebase Console -> Project settings (gear) -> General -> Your apps -> select your Web app -> SDK setup and configuration -> Config.

Open `js/firebase-init.js` and replace the six placeholder values in `firebaseConfig` with the values shown by Firebase. Do not paste a service-account JSON or private key into the frontend.

The Firebase web config is intended to be present in a browser app. Protect your database with the Firestore Security Rules in `firestore.rules`.

## 2. Enable Email/Password sign-in

Firebase Console -> Authentication -> Get started -> Sign-in method -> Email/Password -> Enable -> Save.

## 3. Create Firestore

Firebase Console -> Firestore Database -> Create database. After creating it, open the Rules tab and publish the contents of `firestore.rules`.

## 4. Create an administrator

1. Register a normal account through `register.html`.
2. In Firebase Console -> Firestore Database -> Data, open the `users` collection.
3. Open the document whose ID is the user's Firebase Authentication UID.
4. Change its `role` field from `customer` to `admin` (string) and save.
5. Sign out, then use `admin/admin_login.html`.

Do not provide an admin-role editing feature in the public website. The rules prevent a user from changing their own role. Only a trusted administrator should assign admin roles in the Firebase Console or a secured server environment.

## 5. Run the site

Serve the folder with VS Code Live Server or another local web server. Do not open the HTML files directly with `file://`. Start at `index.html`.

## Firestore collections

- `users/{uid}`: `uid`, `name`, `email`, `role`, `createdAt`
- `products/{productId}`: `name`, `description`, `price`, `stock`, `category`, `image_url`, `createdAt`, `updatedAt`
- `orders/{orderId}`: `ownerUid`, `customerEmail`, `items`, `total`, `shipping_address`, `payment_method`, `status`, `createdAt`

Product images are regular public image URLs. Firebase Storage is not used.

## Important limitations for this starter frontend

- The cart is stored in the visitor's browser localStorage.
- Checkout creates an order document but does not reserve/decrement product inventory. For a production store, implement checkout and stock validation in a trusted Cloud Function or backend transaction.
- The customer can create their own order document. The Firestore rules restrict reads and modifications, but production-grade order validation (prices, quantities, stock, payment) should be done on a trusted server.
- Firebase client configuration is not a secret. Never put service-account keys, private keys, or admin SDK credentials in frontend files.
