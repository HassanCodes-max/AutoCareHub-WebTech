# Image Upload and Branding Guide

## 1. Upload a profile photo from your device
1. Log in → **My Profile**.
2. Click **Choose from device**. Your browser opens its own file picker (on phones: gallery, files or camera).
3. Pick a photo. A preview appears; click **Save photo** to upload (a progress bar is shown) or **Cancel** to keep your current photo.
4. **Remove photo** (with confirmation) goes back to your initials.

The photo appears in the top bar and on your profile straight away. Pasting an image URL is no longer needed.

## 2. Upload a vehicle photo
1. **My Vehicles → Add vehicle** (or open a vehicle → **Edit**).
2. In **Vehicle photo**, click **Choose from device** and pick a photo; a preview appears.
3. Click **Add vehicle / Save changes**. The photo is uploaded together with the form.
4. To remove it, click **Remove photo** and save. Vehicles without a photo show a default illustration for their type (car, motorcycle, truck…).

## 3. Change the website logo (admins)
1. Log in as an admin → **Admin Panel → Settings → Branding & appearance**.
2. **Website logo → Choose from device**, preview it, then **Save photo**.
3. The new logo replaces the default **everywhere at once**: sidebar, top header, login and registration pages, footer and the browser tab icon. Every visitor sees it (it is loaded from `GET /api/branding`).
4. **Reset to default logo** (with confirmation) deletes the upload and restores the built-in mark.

A square PNG with a transparent background works best. Logos are shown with `object-fit: contain`, so they are never stretched.

The **Home page vehicle image** works the same way. It replaces the illustrated preview in the home page hero and is also shown on the login and registration pages.

## 4. Storage provider
Images are stored in **MongoDB GridFS** (bucket `images`) in the same Atlas database the app already uses.

* The hosting disk on Render is wiped on every deploy, so local files would disappear; GridFS keeps them.
* No extra account or secret is needed.
* Images are shrunk in the browser before upload (avatars to 800 px, vehicle photos to 1600 px, logos to 512 px), so they use little of the free 512 MB Atlas storage.
* MongoDB stores only the **public URL** (`/api/files/<key>`) and the **storage key** on the user, vehicle or settings document. Each key is a random 128-bit value, so a file cannot be guessed. Replacing or removing an image deletes the old file, and deleting a vehicle deletes its photo.

If the project later needs a CDN, the storage functions in [backend/services/storage/imageStore.js](backend/services/storage/imageStore.js) are the single place to swap in Cloudinary or S3.

## 5. Environment variables
| Variable | Default | Meaning |
|---|---|---|
| `UPLOAD_MAX_IMAGE_MB` | `5` | Maximum size of one uploaded image |
| `MONGO_URI` | – | Already required; images go to this database |

There are no secrets to add.

## 6. File types and limits
* **Allowed:** PNG, JPG/JPEG and WebP, up to 5 MB.
* The browser checks type and size first for a quick message. **The server checks again** by reading the file's actual bytes (PNG/JPEG/WebP signatures), so a renamed text file or a fake MIME type is rejected with **415**. A file that is too large gets **413**.
* **SVG is not accepted**, because SVG files can contain scripts.
* Uploads require login and are limited to 30 per 15 minutes per account.

**Permissions:**
* Profile photo: only your own (the server uses the logged-in account and never a user id from the browser).
* Vehicle photo: only for vehicles you own (another user gets 404).
* Logo and hero image: **admins only** (others get 403). This is enforced on the server, not just by hiding buttons.

## 7. Testing upload, replace and delete
Automated: `cd backend && npm run test:features` runs 71 checks. They include valid and invalid types, the size limit, replace (old file deleted), remove, the ownership 404, the admin-only 403 and cleanup on vehicle delete.

Manual:
1. Upload a profile photo and reload the page; the photo stays.
2. Upload a different photo; the old URL (`/api/files/<old key>`) now returns 404.
3. Try a `.txt` file renamed to `.png`; you get "Only PNG, JPG/JPEG and WebP images are supported."
4. As an owner, try `PUT /api/admin/branding/logo` in Postman; you get 403.
5. As admin, upload a logo, open the login page in a private window, and see the new logo.

## 8. Browser file-picker permissions and limitations
* The site uses a normal `<input type="file">`, opened only when you click **Choose from device**. The website receives **only the single file you pick**. It cannot browse or read anything else on your device, and cancelling the picker changes nothing.
* Because of this, the browser shows **no "Allow all / Allow limited / Deny" permission prompt** for image selection. Picking a file *is* the permission. On Android and iOS the system picker may offer "Photos", "Files" or "Camera"; that menu belongs to the phone, not to AutoCare Hub.
* The app does not ask for camera, contacts or location permission, because no feature needs them. Phone numbers are typed in, so contacts access is never requested.
* iPhones convert HEIC photos to JPEG automatically when picked through the browser.

## 9. Troubleshooting
| Problem | Fix |
|---|---|
| "The image is too large" | Pick a smaller image or raise `UPLOAD_MAX_IMAGE_MB`. |
| "Only PNG, JPG/JPEG and WebP images are supported" | Convert the image (e.g. export as PNG/JPG). |
| Preview is blank | Hard-refresh. The Content Security Policy must allow `blob:` in `img-src` (already set in `backend/app.js`). |
| "Too many uploads" | Wait 15 minutes (per-account limit). |
| Image shows on the dev server but not on the hosted site | Make sure the frontend calls `/api` on the same server, or set `VITE_API_URL` to the API origin; image URLs are adjusted automatically. |
| Atlas storage full | Delete unused vehicles or photos, or upgrade the cluster. |
