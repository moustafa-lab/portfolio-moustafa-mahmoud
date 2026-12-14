# Moustafa Mahmoud — Personal Portfolio Website

A single-page personal portfolio built with semantic **HTML5**, **CSS3**, and vanilla **JavaScript (ES6+)** featuring an interactive **Three.js** 3D background, **Light/Dark** theming, full **English / Arabic (RTL)** switching, scroll choreography, and an accessible lightbox & contact workflow.

## Project Structure

```text
/
├── index.html
├── README.md
├── css/
│   └── style.css
├── js/
│   ├── main.js
│   ├── background3d.js
│   ├── i18n.js
│   └── testimonials.js
└── assets/
    └── images/
        └── README.md
```

---

## 1. How to Run

### Option A — Direct File Open (Zero Setup)
Double-click `index.html` to open it directly in any modern browser (`file://`). All scripts use classic `<script defer>` loading so there are no ES module CORS restrictions on `file://`.

### Option B — Local Dev Server (Optional)
Serve the folder over HTTP using VS Code **Live Server** (or `npx serve .` / `python -m http.server`).

### Option C — Deploy to GitHub Pages
1. Push all files to a GitHub repository (e.g., `username.github.io` or a project repo).
2. Go to **Settings -> Pages**, choose your branch (e.g., `main`) and root folder `/`, then click **Save**.
3. Wait ~1 minute and open the published GitHub Pages URL.

---

## 2. How to Replace Images & Links

Every image and external URL slot is clearly marked in `index.html` and `js/testimonials.js`:

### Replacing Images (`<!-- ADD IMAGE HERE: ... -->`)
1. Save your optimized image files inside `assets/images/` using the suggested names in `assets/images/README.md` (e.g., `profile.jpg`, `project-solar-thermal.jpg`, `gallery-1.jpg`, `cert-gci.jpg`).
2. Search `index.html` for `ADD IMAGE HERE`.
3. Replace the styled `<div class="media-placeholder ...">...</div>` block inside the card/frame with a standard `<img>` tag, for example:
   ```html
   <img src="assets/images/profile.jpg" alt="Moustafa Mahmoud portrait" class="profile-photo">
   ```
   The lightbox modal automatically detects an `<img>` inside any project, gallery tile, or certificate card and displays it inside the modal preview.

### Replacing Links (`<!-- ADD LINK HERE: ... -->`)
1. Search `index.html` for `ADD LINK HERE`.
2. Replace `href="#"` on buttons such as **Download CV**, **View on GitHub**, **View on Kaggle**, **Live Demo**, **View 3D Render**, and **Verify Credential** with your real URLs (and update `data-action-url="#"` on cards so the modal action button points to the same URL).
3. **Contact Form (Formspree / EmailJS)**:
   - To enable direct form submissions via **Formspree**, paste your form endpoint URL into `data-form-endpoint="https://formspree.io/f/YOUR_ID"` on `<form id="contact-form">` in `index.html` (or set `FORMSPREE_ENDPOINT` in `js/main.js`).
   - While `data-form-endpoint` is empty, the form automatically opens the visitor's email client via `mailto:mustafataha572006@gmail.com` and provides a clickable draft link.

---

## 3. How to Edit Testimonials

Open `js/testimonials.js` and edit `window.TESTIMONIALS_DATA`:

```js
window.TESTIMONIALS_DATA = [
  {
    name: "Client or Supervisor Name",
    role: "Role / Organization",
    message: "Your real quote here...",
    avatar: "assets/images/avatar-1.jpg" // optional; leave "" to show initial circle
  }
];
```

- Replace the 3 placeholder entries before publishing.
- Leave `avatar: ""` if you do not have a photo—the UI automatically displays the first letter of `name` inside an accented circle.
- All testimonial values are rendered via `textContent` only (never `innerHTML`).

---

## 4. How to Change Colors

1. **CSS Theme Variables (`css/style.css`)**:
   - Edit Light Mode tokens inside `:root, [data-theme="light"]` (`--bg`, `--surface`, `--accent`, `--text`, plus derived surface/glow tokens).
   - Edit Dark Mode tokens inside `[data-theme="dark"]` (`--bg`, `--surface`, `--accent`, `--accent-2`, `--text`, borders, and glows).
   - All components reference CSS variables exclusively—there are no hard-coded colors outside the theme blocks.
2. **3D Scene Palette (`js/background3d.js`)**:
   - Update hex colors inside `THEME_PALETTES.light` and `THEME_PALETTES.dark` so the Three.js meshes, wireframes, fog, lights, and particles match your updated CSS theme.

---

## 5. How to Add a New Language String

1. Open `js/i18n.js` and add your new key to **both** `en` and `ar` objects inside `window.I18N_DICTIONARY`:
   ```js
   // inside en:
   "custom.badge": "New Feature",

   // inside ar:
   "custom.badge": "ميزة جديدة",
   ```
2. Attach `data-i18n="custom.badge"` to any element in `index.html` (use `data-i18n-placeholder` for input placeholders and `data-i18n-aria` for `aria-label` attributes).
3. Switching languages with the navbar **EN | ع** button updates `<html lang="..." dir="...">` and applies the translation automatically.
