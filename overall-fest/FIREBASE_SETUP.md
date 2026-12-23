# Firebase Setup Guide — TECH SAMPRATHI 2K27 (`overall-fest`)

Your app is already wired for **Cloud Firestore**, **Firebase Authentication** (Admin login), and **Firebase Storage** (UPI payment screenshots). It automatically activates as soon as the environment variables are set.

## 1. Create a Firebase Project
1. Go to https://console.firebase.google.com/ and click **Add project**.
2. Register a **Web app** (`</>`) and copy the `firebaseConfig` values.

## 2. Enable Services
1. **Authentication → Sign-in method:** Enable **Email/Password**, then create your admin user in **Users → Add user** (e.g., `admin@nnrg.edu.in` + a strong password).
2. **Firestore Database:** Click **Create database** → choose **Production mode**.
3. **Storage (optional, for UPI screenshots):** Click **Get started**. *(If you don't enable Storage, smaller screenshots still store cleanly as fallback data URLs.)*

## 3. Security Rules (Copy & Paste)

### Firestore Rules (`Firestore Database → Rules`)
```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /registrations/{regId} {
      // Anyone can submit a new registration (no student login required)
      allow create: if true;
      // Only signed-in Admin users can read, update, or delete registrations
      allow read, update, delete: if request.auth != null;
    }
  }
}
```

### Storage Rules (`Storage → Rules`)
```js
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /payment-proofs/{allPaths=**} {
      // Allow students to upload images/PDFs up to 5 MB
      allow write: if request.resource.size < 5 * 1024 * 1024
                   && request.resource.contentType.matches('image/.*|application/pdf');
      // Only signed-in Admins can view uploaded screenshots
      allow read, delete: if request.auth != null;
    }
  }
}
```

## 4. Add Environment Variables
### Local Development (`overall-fest/.env.local`)
Copy `.env.example` values into `overall-fest/.env.local` and fill in your Firebase keys (this file is ignored by Git).

### Vercel Production (`Project → Settings → Environment Variables`)
Add these 6 variables in Vercel and click **Redeploy**:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
