# Investment Calculator

So sánh 2 hướng đầu tư: Chứng chỉ quỹ vs Bất động sản.

## Chạy local

```bash
npm install
npm run dev
```

Mở http://localhost:5173

## Deploy lên Vercel (recommended)

### Cách 1 — Qua GitHub (tự động deploy mỗi lần push)

1. Tạo repo mới trên GitHub (github.com → New repository)
2. Chạy các lệnh sau trong thư mục project:

```bash
git init
git add .
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/TEN_BAN/TEN_REPO.git
git push -u origin main
```

3. Vào vercel.com → Sign up bằng GitHub
4. Click "Add New Project" → Import repo vừa tạo
5. Giữ nguyên mọi setting → Click "Deploy"
6. Xong — Vercel trả về link dạng `https://investment-calculator-xxx.vercel.app`

### Cách 2 — Deploy thẳng không cần GitHub

```bash
npm install -g vercel
vercel
```

Làm theo hướng dẫn CLI, cuối cùng nhận link luôn.

---

## Deploy lên Netlify

### Cách 1 — Kéo thả (nhanh nhất, không cần tài khoản GitHub)

```bash
npm run build
```

Vào netlify.com → "Deploy manually" → kéo thả thư mục `dist/` vào → xong.

### Cách 2 — Qua GitHub (tự động deploy)

Tương tự Vercel, connect GitHub repo rồi Netlify tự build.

---

## Cấu trúc project

```
investment-calculator/
├── index.html
├── package.json
├── vite.config.js
├── .gitignore
└── src/
    ├── main.jsx
    └── InvestmentCalculator.jsx   ← toàn bộ logic ở đây
```
