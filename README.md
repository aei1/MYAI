# ບັນທຶກຮຽນພາສາ

ເວັບໄຊບັນທຶກສ່ວນຕົວສຳລັບການຮຽນພາສາອັງກິດ ແລະ ພາສາຈີນ — ສ້າງດ້ວຍ [Hugo](https://gohugo.io) ແລະ deploy ຜ່ານ GitHub Pages

## ໂຄງສ້າງເນື້ອຫາ

```
content/
  english/            ພາສາອັງກິດ
    vocabulary/        ຄຳສັບໃໝ່
    grammar/            ໄວຍະກອນ
    phrases/            ປະໂຫຍກໃຊ້ບ່ອຍ
    progress/           ບັນທຶກສະທ້ອນຄິດ (ຄວາມຄືບໜ້າ)
  chinese/            ພາສາຈີນ (ໂຄງສ້າງດຽວກັນ)
data/
  progress-english.yaml   ເປົ້າໝາຍ + streak ພາສາອັງກິດ (ແກ້ໄຂດ້ວຍມື)
  progress-chinese.yaml   ເປົ້າໝາຍ + streak ພາສາຈີນ (ແກ້ໄຂດ້ວຍມື)
```

## ວິທີເພີ່ມບົດໃໝ່

ໃຊ້ Hugo CLI ສ້າງໄຟລ໌ຈາກ archetype (ຈະໄດ້ front matter ຄົບໂຕນ):

```bash
hugo new content english/vocabulary/my-word.md
hugo new content english/grammar/my-topic.md
hugo new content english/phrases/my-phrase.md
hugo new content chinese/vocabulary/my-word.md
```

ແລ້ວແກ້ໄຂເນື້ອຫາໃນໄຟລ໌ (title, meaning, example, tags, ...) ຈາກນັ້ນ:

```bash
git add .
git commit -m "add: ຄຳສັບ/ບົດໃໝ່"
git push
```

GitHub Actions ຈະ build ແລະ deploy ອັດຕະໂນມັດ (ໃຊ້ເວລາປະມານ 1-2 ນາທີ)

**ອັບເດດ streak/ເປົ້າໝາຍ:** ແກ້ໄຂຄ່າໃນ `data/progress-english.yaml` ຫຼື `data/progress-chinese.yaml` ດ້ວຍມື ແລ້ວ commit+push ຄືກັນ

## ການພັດທະນາໃນເຄື່ອງ (local)

```bash
hugo server -D
```

ເປີດ `http://localhost:1313`

## ການປ່ຽນລະຫັດຜ່ານ login

ລະຫັດຜ່ານເລີ່ມຕົ້ນຄື `changeme123` — **ຄວນປ່ຽນກ່ອນ deploy ຈິງ**

1. ເປີດ browser console ແລ້ວລັນ:
   ```js
   async function hash(t){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
   await hash("ລະຫັດຜ່ານໃໝ່ຂອງເຈົ້າ")
   ```
2. ຄັດລອກຄ່າ hash ທີ່ໄດ້ ໄປແທນທີ່ຄ່າ `CORRECT_HASH` ໃນໄຟລ໌ [static/js/auth.js](static/js/auth.js)

## ຂໍ້ຈຳກັດເລື່ອງຄວາມປອດໄພ (ຮັບຮູ້ແລ້ວ)

Login gate ນີ້ເປັນ client-side password check ເທົ່ານັ້ນ — code ແລະ ເນື້ອຫາທັງໝົດຢູ່ໃນ static files ທີ່ download ໄດ້ຢູ່ແລ້ວ, ຄົນທີ່ຮູ້ເທັກນິກສາມາດເບິ່ງຜ່ານ browser developer tools ໄດ້. ຈຸດປະສົງແມ່ນກັນຄົນທົ່ວໄປບໍ່ໃຫ້ບັງເອີນເຫັນ ບໍ່ແມ່ນປ້ອງກັນຜູ້ໂຈມຕີລະດັບເທັກນິກ. ຢ່າບັນທຶກຂໍ້ມູນອ່ອນໄຫວແທ້ໆ (ລະຫັດຜ່ານບັນຊີ, ເລກບັດ, ...) ໃນເນື້ອຫາ

ໜ້າທຸກໜ້າມີ `<meta name="robots" content="noindex, nofollow">` ເພື່ອກັນ search engine ບໍ່ໃຫ້ index ແຕ່ URL ຍັງເຂົ້າໄດ້ຖ້າມີລິ້ງກົງ

## ການຕັ້ງຄ່າ GitHub Pages (ເຮັດຄັ້ງດຽວ)

1. ສ້າງ repository ໃໝ່ໃນ GitHub ແລ້ວ push ໂຄງການນີ້ຂຶ້ນ branch `main`
2. ໄປ **Settings → Pages → Source** ເລືອກ **GitHub Actions**
3. push ຄັ້ງຕໍ່ໄປ workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) ຈະ build+deploy ອັດຕະໂນມັດ, ເວັບຈະຂຶ້ນທີ່ `https://<username>.github.io/<repo>/`

## ໂຕນສີ / ຟອນ

- ຂຽວ `#639922` (ອ່ອນ `#C0DD97`, ແກ່ `#173404`) ເປັນສີເນັ້ນ — ນິຍາມຢູ່ [static/css/tokens.css](static/css/tokens.css)
- ຟອນ: **Noto Sans Lao + Noto Sans + Noto Sans SC** (ຕະກູນດຽວກັນ, ຮອງຮັບລາວ/ອັງກິດ/ຈີນ, ໂຫຼດຈາກ Google Fonts)
