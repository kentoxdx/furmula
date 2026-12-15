# Spec: SEO และความปลอดภัย (ขั้นที่ 3–4)

ผู้เขียน: `f1-seo-security` | เขียนเมื่อ 2026-12-15 | สถานะ: **ร่างสำหรับ `f1-frontend-dev`**

ข้อมูลที่ใช้เขียน spec นี้ (ตรวจเมื่อ 2026-12-15)
- `docs/redesign/plan.md`
- `index.html` เดิม (2,224 บรรทัด) และไฟล์ `.glb` ทั้ง 12 ไฟล์ใน `3D model/` (อ่านเฉพาะส่วน JSON ของไฟล์)
- ตอนเริ่มเขียนยังไม่มี `docs/redesign/ia.md` และ `vercel.json` รายชื่อหน้าในส่วน SEO จึงใช้ตัวอย่างจากขั้นที่ 3 ข้อ 1 ของแผน **ต้องปรับตาม `ia.md` เมื่อ UX Architect เขียนเสร็จ**
- ระหว่างเขียน `f1-frontend-dev` เริ่มย้ายไป Astro แล้ว ผมตรวจของที่ติดตั้งจริง: **astro 7.5.1** และ **three 0.170.0** schema ของ `security.csp` ใน `node_modules/astro/dist/core/config/schemas/base.js` รองรับ `algorithm`, `directives`, `scriptDirective` และ `styleDirective` ตามที่ใช้ในข้อ S2 และ directive ทุกตัวที่ใช้อยู่ในรายการที่ Astro อนุญาต (`@astrojs/runtime/.../csp/sources.js`) ส่วน `node_modules/three/examples/jsm/loaders/GLTFLoader.js` ยังใช้ `URL.createObjectURL` (ข้อ S2)
- สิ่งที่ `astro.config.mjs` ตอนนี้ยังขาดเมื่อเทียบกับ spec: `@astrojs/sitemap`, fallback ไป `VERCEL_URL`, `trailingSlash`, `build.inlineStylesheets` และ `security.csp` ส่วน `public/models/main.glb` (45 MB) ถูกย้ายเข้ามาแล้วแต่ไม่มีโค้ดเรียกใช้ ควรลบออก (ข้อ 1.6)
- เอกสารทางการ: Astro configuration reference (`security.csp`, `build.inlineStylesheets`), Astro client-side scripts guide, Vercel `vercel.json` reference และซอร์สโค้ด three.js r170 (`GLTFLoader.js`, `ImageBitmapLoader.js`) ลิงก์อยู่ท้ายไฟล์

ค่าที่ใช้ทั้งไฟล์
- โดเมนหลัก: `https://f1guide.site` (ไม่มี www) ตั้งเป็น env `SITE_URL` ใน Vercel เฉพาะ Production
- โปรเจกต์ Vercel: `furmula-hkpt` และ production alias คือ `furmula-hkpt.vercel.app`
- ในโค้ด**ห้ามเขียน URL เต็มตายตัว** ทุก URL เต็มต้องสร้างจาก `Astro.site` เช่น `new URL(path, Astro.site)` ส่วน URL ที่เขียนในไฟล์นี้เป็นตัวอย่างผลลัพธ์เท่านั้น ข้อยกเว้นมีที่เดียวคือ `vercel.json` เพราะไฟล์ JSON อ่าน env ไม่ได้ (ดูส่วน S3)

---

# ส่วนที่ 1: SEO

## 1.1 คีย์เวิร์ดภาษาไทย

**ไม่มีข้อมูลปริมาณการค้นหา** ผมไม่มีเครื่องมือดูปริมาณการค้น (เช่น Google Keyword Planner ซึ่งต้องใช้บัญชี Google Ads ของผู้ใช้) และไม่ได้ใส่ตัวเลขใดๆ ไว้ คำในตารางด้านล่างเป็นสมมติฐานจากหัวข้อที่มือใหม่ต้องรู้ตามแผน และจากรูปแบบการถามที่คนไทยใช้บ่อย ("คืออะไร", "แปลว่า", "ยังไง", "กี่แบบ") ควรยืนยันด้วยวิธีที่ใช้ข้อมูลจริง:
1. หลังเปิดเว็บ 4–8 สัปดาห์ ให้ดู Search Console > Performance > Queries ว่าคนค้นด้วยคำไหนแล้วเจอเว็บ แล้วปรับ title และ description ตามนั้น
2. พิมพ์คำต้นในช่อง Google ด้วยมือ แล้วดูคำที่ Google เติมให้ (autocomplete) และกล่อง "คำถามที่ผู้คนถามบ่อย"
3. ถ้าผู้ใช้มีบัญชี Google Ads ให้ใช้ Keyword Planner ตั้งภาษาไทยและประเทศไทย

หลักการเขียน: ใส่คำหลักใน `<title>`, `<h1>` และย่อหน้าแรกของหน้าอย่างละครั้งแบบที่คนอ่านแล้วเป็นธรรมชาติ **ห้ามยัดคำซ้ำ ห้ามซ่อนข้อความ และห้ามทำหน้าซ้ำที่ต่างกันแค่คำค้น** (ขัดกับ Google spam policies)

| กลุ่มคำค้น | ตัวอย่างคำที่น่าจะใช้ | หน้าที่ควรรับ |
|---|---|---|
| F1 คืออะไร / เริ่มดู | F1 คืออะไร, ฟอร์มูลาวัน คืออะไร, Formula 1 คือ, ดู F1 ยังไง, F1 สำหรับมือใหม่, F1 แข่งยังไง | `/` |
| คะแนนและแชมป์ | นับคะแนน F1, คะแนน F1 ได้ยังไง, ระบบคะแนน F1, Sprint F1 ได้กี่คะแนน, แชมป์ผู้ผลิต คือ | `/points/` |
| ธง | ธง F1, ธงเหลือง F1, ธงแดง F1 คือ, ธงน้ำเงิน F1, ธงตาหมากรุก, ธง F1 แต่ละสี | `/flags/` |
| กติกาใหม่ | กติกา F1 2026, F1 2026 เปลี่ยนอะไร, Active Aero คือ, DRS ยกเลิก, เครื่องยนต์ F1 2026 | `/rules-2026/` |
| ยางและ pit | ยาง F1 สี, ยาง F1 มีกี่แบบ, ยางซอฟต์ มีเดียม ฮาร์ด, ยางฝน F1, Pit Stop คือ | `/tyres/` |
| ทีมและนักแข่ง | ทีม F1 2026, นักแข่ง F1 2026, อัลบอน ทีมอะไร, ทีม Cadillac F1, ทีม Audi F1 | `/teams/` |
| ศัพท์ | ศัพท์ F1, Undercut คือ, Box box แปลว่า, Pole Position คือ, DNF คือ, Parc fermé คือ, VSC คือ | `/glossary/` |
| สุดสัปดาห์แข่ง | FP1 คือ, ควอลิฟาย F1 คือ, Q1 Q2 Q3, Sprint คืออะไร, ตารางแข่ง F1 วันไหนบ้าง | `/weekend/` |
| ดูถ่ายทอดสด | ดู F1 ให้รู้เรื่อง, gap F1 คือ, ตารางอันดับ F1 ข้างจอ | `/watch/` (ถ้า ia.md แยกหน้า) |
| รถ | รถ F1 ส่วนประกอบ, Halo F1 คือ, ปีกหน้า F1 ทำหน้าที่อะไร | `/car/` (ถ้า ia.md แยกหน้า) |

ข้อควรระวัง: อย่าใช้คำค้นเรื่องช่องถ่ายทอดสดหรือ "ตาราง F1 เวลาไทย" ถ้าหน้านั้นยังไม่มีเนื้อหาที่ fact-checker ตรวจแล้ว เพราะ title ที่สัญญาเกินเนื้อหาทำให้คนกดออกเร็วและไม่ช่วยอันดับ

## 1.2 ตารางทุกหน้า

ความยาวในตารางนับเป็นจำนวน code point ด้วย `[...str].length` (สระบน-ล่างและวรรณยุกต์ไทยนับเป็น 1) ทุกแถววัดแล้ว: title 42–59 และ description 129–153 Google ตัด title ตามความกว้างเป็นพิกเซล ไม่ได้ตัดตามจำนวนตัวอักษร ตัวเลขนี้จึงเป็นค่าประมาณ

**ข้อความทุกช่องต้องตรงกับเนื้อหาจริงใน `content.md` และ `factcheck.md`** ถ้าตัวเลขในเนื้อหาเปลี่ยน เช่น คะแนนหรือจำนวนทีม ให้แก้ description ด้วย

| path | `<title>` | meta description | `<h1>` | JSON-LD | ลิงก์ไปหน้า |
|---|---|---|---|---|---|
| `/` | คู่มือดู F1 ฉบับมือใหม่: แข่งยังไง ชนะยังไง เข้าใจใน 5 นาที | F1 คืออะไร แข่งยังไง ใครชนะ นับคะแนนแบบไหน คู่มือภาษาไทยสำหรับคนที่ไม่เคยดู Formula 1 อ่านจบใน 5 นาที พร้อมธง ยาง ทีม และกติกาใหม่ 2026 | F1 คืออะไร? คู่มือดู Formula 1 ฉบับมือใหม่ | `WebSite` (+ `FAQPage` ถ้ามีส่วน FAQ ในหน้านี้) | ทุกหน้าย่อย (การ์ดหัวข้อ) |
| `/points/` | นับคะแนน F1 ยังไง? ตารางคะแนน อันดับ 1–10 และ Sprint | วิธีนับคะแนน F1 แบบเข้าใจง่าย อันดับ 1 ได้ 25 คะแนน ไล่ลงไปถึงอันดับ 10 พร้อมคะแนนของ Sprint และวิธีตัดสินแชมป์นักแข่งกับแชมป์ทีม | นับคะแนน F1 ยังไง | `Article`, `BreadcrumbList` | `/weekend/`, `/teams/`, `/glossary/` |
| `/flags/` | ธง F1 แต่ละสีหมายถึงอะไร? ธงเหลือง ธงแดง ธงน้ำเงิน | ธงในการแข่ง F1 มีอะไรบ้าง ธงเหลืองแปลว่าห้ามแซง ธงแดงคือหยุดแข่ง ธงน้ำเงินให้หลีกทาง สรุปความหมายทุกธงพร้อมรูป อ่านแล้วดูถ่ายทอดสดรู้เรื่อง | ธง F1 แต่ละสีหมายถึงอะไร | `Article`, `BreadcrumbList` | `/glossary/` (VSC, Safety Car), `/watch/`, `/` |
| `/rules-2026/` | กติกา F1 2026 เปลี่ยนอะไรบ้าง? สรุปแบบเข้าใจง่าย | สรุปกติกาใหม่ F1 ปี 2026 สำหรับมือใหม่ รถเล็กและเบาลง ปีกปรับได้ (Active Aero) แทน DRS และเครื่องยนต์ไฮบริดที่ใช้ไฟฟ้ามากขึ้น อธิบายด้วยภาษาง่ายๆ | กติกา F1 2026 มีอะไรใหม่ | `Article`, `BreadcrumbList` | `/car/`, `/glossary/`, `/teams/` |
| `/tyres/` | ยาง F1 มีกี่แบบ? สีแดง เหลือง ขาว ต่างกันยังไง | ยาง F1 แต่ละสีหมายถึงอะไร ยางนิ่ม กลาง แข็ง ยางกึ่งเปียก และยางฝน ต่างกันเรื่องความเร็วและความทนอย่างไร และทำไมรถต้องเข้า Pit Stop เปลี่ยนยาง | ยาง F1 แต่ละสีต่างกันยังไง | `Article`, `BreadcrumbList` | `/glossary/` (Undercut, Box box), `/watch/` |
| `/teams/` | ทีมและนักแข่ง F1 2026 ครบทุกทีม พร้อมรถ 3D | รู้จักทีม F1 ปี 2026 ทุกทีมและนักแข่งทีมละ 2 คน แต่ละทีมเด่นเรื่องอะไร ใช้เครื่องยนต์ของใคร และหมุนดูรถแต่ละทีมแบบ 3 มิติได้ เหมาะสำหรับคนเพิ่งเริ่มดู F1 | ทีมและนักแข่ง F1 ปี 2026 | `Article`, `BreadcrumbList` | `/points/`, `/rules-2026/` |
| `/glossary/` | ศัพท์ F1 สำหรับมือใหม่: Pole, Undercut, DNF แปลว่าอะไร | รวมศัพท์ F1 ที่ได้ยินบ่อยตอนดูถ่ายทอดสด เช่น Pole Position, Undercut, VSC, DNF, Parc fermé และ Box box แปลเป็นภาษาไทยพร้อมคำอธิบายสั้นๆ ค้นหาคำได้ | ศัพท์ F1 ที่มือใหม่ควรรู้ | `DefinedTermSet`, `BreadcrumbList` | ลิงก์จากแต่ละคำไปหน้าที่อธิบายละเอียด |
| `/weekend/` | สุดสัปดาห์แข่ง F1 มีอะไรบ้าง? ซ้อม ควอลิฟาย แข่งจริง | หนึ่งสุดสัปดาห์ของ F1 มีอะไรบ้าง ตั้งแต่รอบซ้อม FP1–FP3 รอบควอลิฟาย Q1–Q3 จนถึงวันแข่ง และสุดสัปดาห์แบบ Sprint ต่างจากแบบปกติอย่างไร ดูช่วงไหนให้สนุก | สุดสัปดาห์แข่ง F1 มีอะไรบ้าง | `Article`, `BreadcrumbList` | `/points/`, `/tyres/`, `/watch/` |
| `/watch/` (ถ้ามี) | ดู F1 ทางทีวีให้รู้เรื่อง: อ่านตารางอันดับ gap และ pit | ดูถ่ายทอดสด F1 ให้เข้าใจ ตารางอันดับข้างจอบอกอะไร gap คืออะไร ช่วงเข้า Pit และ Undercut สำคัญยังไง และช่วงไหนของการแข่งที่ควรตั้งใจดูเป็นพิเศษ | ดู F1 ทางทีวีให้รู้เรื่อง | `Article`, `BreadcrumbList` | `/flags/`, `/tyres/`, `/glossary/` |
| `/car/` (ถ้ามี) | รถ F1 มีอะไรบ้าง? ส่วนประกอบรถแข่ง ดูโมเดล 3 มิติ | รู้จักส่วนประกอบของรถ F1 แบบง่ายๆ ปีกหน้า Halo ไซด์พอด เครื่องยนต์ไฮบริด และปีกหลัง กดดูแต่ละส่วนบนโมเดล 3 มิติที่หมุนและซูมได้ อธิบายเป็นภาษาไทย | รถ F1 มีส่วนประกอบอะไรบ้าง | `Article`, `BreadcrumbList` | `/rules-2026/`, `/teams/` |
| `/404` | ไม่พบหน้านี้ – คู่มือ F1 มือใหม่ | (ไม่ต้องมี) | ไม่พบหน้าที่คุณหา | ไม่มี | `/` และรายการหน้าย่อย | 

กฎเพิ่มเติม
- หน้า `/404` ต้องเป็น `noindex` และไม่อยู่ใน sitemap
- มี `<h1>` เดียวต่อหน้า และหัวข้อเรียงลำดับ `h2` → `h3` โดยไม่ข้ามระดับ
- ลิงก์ภายในต้องเป็น `<a href>` ธรรมดาที่ Google ตามได้ ข้อความลิงก์ต้องบอกว่าไปไหน เช่น "ดูความหมายของธงทุกสี" ไม่ใช้ "คลิกที่นี่"
- รูปทุกรูปมี `alt` ภาษาไทยที่บอกว่าเป็นรูปอะไร ส่วนรูปตกแต่งให้ใช้ `alt=""`
- ถ้าหน้าแรกยังคงมีเนื้อหาครบทุกส่วน ให้ใส่แค่สรุปสั้นและลิงก์ไปหน้าย่อย ไม่ต้องคัดลอกเนื้อหาทั้งหน้ามาไว้ซ้ำ เพราะเนื้อหาซ้ำทำให้ Google ไม่รู้ว่าควรให้หน้าไหนขึ้นอันดับ

## 1.3 สเปกของ `src/components/Seo.astro`

ใส่ไว้ใน `<head>` ของ `Base.astro` และ `Base.astro` ต้องมี `<html lang="th">`

**Props**

```ts
interface Props {
  title: string;               // ไม่เกินประมาณ 60 ตัวอักษร ห้ามซ้ำกับหน้าอื่น
  description: string;         // ประมาณ 120–155 ตัวอักษร ห้ามซ้ำกับหน้าอื่น
  image?: string;              // path ใน public เช่น '/og/flags.png' ค่าเริ่มต้น '/og/default.png'
  imageAlt?: string;           // คำอธิบายรูปแชร์ภาษาไทย
  type?: 'website' | 'article';// หน้าแรก = website, หน้าย่อย = article
  noindex?: boolean;           // ใช้กับ 404 หรือหน้าที่ไม่ต้องการให้ติดอันดับ
  publishedTime?: string;      // ISO 8601 เช่น '2026-12-20' ใช้กับ Article
  modifiedTime?: string;       // ISO 8601 อัปเดตเมื่อแก้เนื้อหาจริงเท่านั้น
  jsonLd?: object | object[];  // structured data ของหน้า (ดูข้อ 1.4)
}
```

**ตรรกะที่ต้องมี**

```astro
---
const { title, description, image = '/og/default.png', imageAlt = 'คู่มือดู F1 ฉบับมือใหม่',
        type = 'article', noindex = false, publishedTime, modifiedTime, jsonLd } = Astro.props;

const base = import.meta.env.BASE_URL;                     // '/' บน Vercel
const canonical = new URL(Astro.url.pathname, Astro.site).href;
const ogImage = new URL(image.replace(/^\//, base), Astro.site).href;

// preview, development และ build ในเครื่อง = noindex / production = index ได้
// ไฟล์นี้รันตอน build เท่านั้น จึงอ่าน process.env ได้
const isProduction = process.env.VERCEL_ENV === 'production';
const robots = noindex || !isProduction ? 'noindex, nofollow' : 'index, follow, max-image-preview:large';

// กัน </script> ใน JSON-LD
const ld = jsonLd ? JSON.stringify(jsonLd).replace(/</g, '\\u003c') : null;
---
<title>{title}</title>
<meta name="description" content={description} />
<link rel="canonical" href={canonical} />
<meta name="robots" content={robots} />

<meta property="og:type" content={type} />
<meta property="og:site_name" content="F1 Beginner's Guide" />
<meta property="og:locale" content="th_TH" />
<meta property="og:title" content={title} />
<meta property="og:description" content={description} />
<meta property="og:url" content={canonical} />
<meta property="og:image" content={ogImage} />
<meta property="og:image:type" content="image/png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content={imageAlt} />
{type === 'article' && publishedTime && <meta property="article:published_time" content={publishedTime} />}
{type === 'article' && modifiedTime && <meta property="article:modified_time" content={modifiedTime} />}

<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content={title} />
<meta name="twitter:description" content={description} />
<meta name="twitter:image" content={ogImage} />
<meta name="twitter:image:alt" content={imageAlt} />

<link rel="icon" href={`${base}favicon.ico`} sizes="48x48" />
<link rel="icon" href={`${base}favicon.svg`} type="image/svg+xml" />
<link rel="apple-touch-icon" href={`${base}apple-touch-icon.png`} />
<link rel="manifest" href={`${base}site.webmanifest`} />
<meta name="theme-color" content="#0b0b0e" />

{ld && <script type="application/ld+json" set:html={ld} />}
```

หมายเหตุ
- ใช้ `set:html` ได้**เฉพาะ**กับ JSON-LD ที่ผ่าน `JSON.stringify` และแทน `<` แล้วเท่านั้น
- `<script type="application/ld+json">` เป็นบล็อกข้อมูลที่เบราว์เซอร์ไม่รัน CSP `script-src` จึงไม่บล็อก
- `Astro.url.pathname` ใน build แบบ `format: 'directory'` จะลงท้ายด้วย `/` เสมอ ซึ่งตรงกับ URL ใน sitemap และ `trailingSlash` ใน `vercel.json` (ข้อ S3)

**รูปแชร์และ favicon**

| ไฟล์ | ขนาด | หมายเหตุ |
|---|---|---|
| `public/og/default.png` | 1200×630, ต่ำกว่า 300 KB | ใช้โลโก้ของเว็บเอง ห้ามใช้โลโก้ F1 ทางการ ตัวอักษรสำคัญอยู่ตรงกลาง เพราะบางแอปจะครอปเป็นสี่เหลี่ยมจัตุรัส |
| `public/og/<หน้า>.png` | 1200×630 | ไม่บังคับ ทำเฉพาะหน้าที่คนน่าจะแชร์ เช่น flags และ points |
| `public/favicon.svg` | vector | โลโก้ใหม่จากขั้นที่ 1 ข้อ 10 |
| `public/favicon.ico` | 48×48 | สำหรับเบราว์เซอร์เก่า Google Search ต้องการ favicon ที่เป็นสี่เหลี่ยมจัตุรัสขนาดเป็นพหุคูณของ 48px หรือเป็น SVG |
| `public/apple-touch-icon.png` | 180×180 | พื้นทึบ ไม่โปร่งใส |
| `public/icon-192.png`, `public/icon-512.png` | 192, 512 | ใช้ใน `site.webmanifest` |
| `public/site.webmanifest` | – | `name`, `short_name`, `icons`, `theme_color: "#0b0b0e"`, `background_color: "#0b0b0e"`, `lang: "th"` |

ลบ `<link rel="icon" href="/F1logo.png">` เดิม (`index.html` บรรทัด 15) ออก

## 1.4 ตัวอย่าง JSON-LD

ตัวอย่างด้านล่างแสดงผลลัพธ์บนโดเมนจริง แต่**ในโค้ดต้องสร้าง URL ทุกตัวจาก `Astro.site`** เช่น

```ts
const site = Astro.site!;
const abs = (p: string) => new URL(p, site).href;
```

**WebSite** (หน้าแรก) ไม่ใส่ `SearchAction` เพราะเว็บไม่มีระบบค้นหาที่มี URL ของตัวเอง

```json
{
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://f1guide.site/#website",
  "name": "F1 Beginner's Guide",
  "alternateName": "คู่มือดู F1 ฉบับมือใหม่",
  "url": "https://f1guide.site/",
  "inLanguage": "th"
}
```

**Article** (หน้าย่อย)

```json
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "ธง F1 แต่ละสีหมายถึงอะไร",
  "description": "ธงในการแข่ง F1 มีอะไรบ้าง ธงเหลืองแปลว่าห้ามแซง ...",
  "inLanguage": "th",
  "image": ["https://f1guide.site/og/flags.png"],
  "datePublished": "2026-12-20",
  "dateModified": "2026-12-20",
  "author": { "@type": "Organization", "name": "F1 Beginner's Guide", "url": "https://f1guide.site/" },
  "publisher": { "@type": "Organization", "name": "F1 Beginner's Guide", "url": "https://f1guide.site/" },
  "mainEntityOfPage": "https://f1guide.site/flags/",
  "isPartOf": { "@id": "https://f1guide.site/#website" }
}
```
`headline` ให้ตรงกับ `<h1>` และ `dateModified` ต้องเปลี่ยนเมื่อแก้เนื้อหาจริงเท่านั้น ห้ามใส่วันที่ build อัตโนมัติ

**BreadcrumbList** (หน้าย่อย)

```json
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "หน้าแรก", "item": "https://f1guide.site/" },
    { "@type": "ListItem", "position": 2, "name": "ธง F1", "item": "https://f1guide.site/flags/" }
  ]
}
```
ต้องมี breadcrumb ที่มองเห็นได้บนหน้าด้วย (`<nav aria-label="breadcrumb">`) และข้อความต้องตรงกับ JSON-LD

**FAQPage** (ส่วน FAQ ถ้ามี)

```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "ธงเหลืองใน F1 แปลว่าอะไร",
      "acceptedAnswer": { "@type": "Answer", "text": "มีอันตรายข้างหน้า นักแข่งต้องลดความเร็วและห้ามแซงในช่วงนั้น" }
    }
  ]
}
```
- คำถามและคำตอบต้อง**แสดงบนหน้าตรงตามตัวอักษร** ห้ามมีเฉพาะใน JSON-LD
- ตั้งแต่ปี 2023 Google แสดงผลแบบ FAQ rich result เฉพาะเว็บรัฐบาลและเว็บสุขภาพที่น่าเชื่อถือ เว็บนี้จึง**ไม่น่าจะได้กล่อง FAQ ในผลค้นหา** แต่ข้อมูลยังถูกต้องตาม schema.org และไม่เสียหาย ใส่ได้ถ้ามีส่วน FAQ จริง

**DefinedTermSet** (`/glossary/`) สร้างจาก `src/data/glossary.json` ไฟล์เดียวกับที่ใช้แสดงผล

```json
{
  "@context": "https://schema.org",
  "@type": "DefinedTermSet",
  "@id": "https://f1guide.site/glossary/#terms",
  "name": "ศัพท์ F1 สำหรับมือใหม่",
  "inLanguage": "th",
  "hasDefinedTerm": [
    {
      "@type": "DefinedTerm",
      "name": "Undercut",
      "alternateName": "อันเดอร์คัต",
      "description": "การเข้า Pit เปลี่ยนยางก่อนคู่แข่ง เพื่อใช้ยางใหม่ที่เร็วกว่าทำเวลาแซงตอนคู่แข่งเข้า Pit ทีหลัง",
      "url": "https://f1guide.site/glossary/#undercut",
      "inDefinedTermSet": "https://f1guide.site/glossary/#terms"
    }
  ]
}
```
Google ไม่มี rich result สำหรับ `DefinedTermSet` ข้อมูลนี้ช่วยให้ระบบเข้าใจโครงสร้างหน้า แต่ไม่ได้รับประกันการแสดงผลพิเศษ แต่ละคำต้องมี `id` บนหน้าตรงกับ anchor เช่น `<dt id="undercut">`

## 1.5 Sitemap และ robots

**`astro.config.mjs`** (ส่วนที่เกี่ยวกับ SEO ส่วน CSP อยู่ในข้อ S2)

```js
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Production: ตั้ง SITE_URL=https://f1guide.site ใน Vercel (เฉพาะ Production)
// Preview: ใช้ URL ของ deploy นั้นเอง (หน้าเป็น noindex อยู่แล้ว)
// ในเครื่อง: localhost
const site =
  process.env.SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:4321');

export default defineConfig({
  site,
  base: '/',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'never' },
  integrations: [
    sitemap({
      filter: (page) => !/\/404\/?$/.test(page),
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
```
- `@astrojs/sitemap` สร้าง `sitemap-index.xml` และ `sitemap-0.xml` จาก `site` ให้อัตโนมัติ ไม่ต้องใส่ `changefreq` และ `priority` เพราะ Google ไม่ใช้ค่าเหล่านี้
- เลือกใช้ `fallback` ไป `VERCEL_URL` แทน localhost ใน preview เพื่อให้ OG และ canonical ใน preview ชี้ไปที่ URL ที่เปิดได้จริง (หน้า preview เป็น noindex อยู่แล้ว จึงไม่กระทบอันดับ)

**`robots.txt`** ให้สร้างเป็น endpoint แทน `public/robots.txt` เพราะไฟล์ใน `public/` ต้องเขียน URL ของ sitemap ตายตัว

```ts
// src/pages/robots.txt.ts
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  const sitemapUrl = new URL('sitemap-index.xml', site).href;
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
```
ผลที่ได้บน production:
```
User-agent: *
Allow: /

Sitemap: https://f1guide.site/sitemap-index.xml
```
**ห้ามใส่ `Disallow: /` ใน preview** ถ้า robots.txt บล็อก Google จะอ่าน `noindex` ไม่ได้ และอาจยังเก็บ URL ไว้ วิธีกันที่ถูกคือ `noindex` (meta และ header)

## 1.6 ความเร็ว (Core Web Vitals)

| ปัญหาในเว็บเดิม | ตำแหน่ง | กระทบ | วิธีแก้ |
|---|---|---|---|
| Tailwind Play CDN คอมไพล์ CSS ในเบราว์เซอร์ และบล็อกการแสดงผล | `index.html:8` | LCP | ใช้ Tailwind v4 ผ่าน `@tailwindcss/vite` ให้ได้ไฟล์ CSS ตอน build |
| Font Awesome โหลด CSS ทั้งชุดพร้อม webfont | `index.html:10` | LCP, CLS (ไอคอนกระพริบ) | ใช้ SVG แบบ inline เฉพาะไอคอนที่ใช้จริง |
| Google Fonts โหลด Kanit 5 น้ำหนักและ Inter 5 น้ำหนัก | `index.html:12-14` | LCP, CLS ตอนฟอนต์สลับ | ใช้ `@fontsource/kanit` เฉพาะน้ำหนักที่ใช้จริง (ควรไม่เกิน 3 น้ำหนัก) และ subset `thai` กับ `latin` ทำ `<link rel="preload">` เฉพาะไฟล์ Kanit 400 subset thai และกำหนด fallback ที่ขนาดใกล้เคียงด้วย `size-adjust` ถ้าใช้ Astro 6 ขึ้นไป ให้พิจารณา Fonts API ของ Astro ซึ่งเก็บฟอนต์ในเว็บเองและสร้าง fallback ให้ |
| โมเดล `.glb` 19–45 MB ต่อไฟล์ และ `carv2.glb` 39 MB โหลดทันทีที่เปิดหน้า | `index.html:1428`, `:1843` | LCP บนมือถือ, เน็ตผู้ใช้ | ทำตามขั้นที่ 1 ข้อ 8: ภาพนิ่ง WebP พร้อมปุ่ม "แตะเพื่อดู 3D" และค่อย dynamic import `three` กับโมเดลหลังผู้ใช้แตะ บนคอมอาจโหลดเมื่อเลื่อนมาถึงด้วย IntersectionObserver การบีบอัดโมเดลเป็นงานแยก |
| `main.glb` (45 MB) ไม่มีโค้ดไหนเรียกใช้ | ค้นใน `index.html` ไม่เจอ | ขนาด deploy | ไม่ต้องคัดลอกไป `public/models/` |
| กล่อง canvas 3D ไม่มีขนาดตายตัวก่อนโหลด | ส่วน car และ aero | CLS | ใช้ `aspect-ratio` หรือความสูงตายตัวกับกล่อง และให้ภาพนิ่งมีขนาดเท่ากัน |
| รูปยาง PNG รวม 1.6 MB และธงชาติ 22 รูปจาก flagcdn.com | `index.html:250`, `:472–736` | LCP, CLS | ใช้ `<Image>` ของ `astro:assets` แปลงเป็น WebP และใส่ `width`/`height` ทุกรูป ใช้ `loading="lazy"` กับรูปใต้จอแรก แต่ไม่ใช้กับรูปที่เป็น LCP |
| render loop ของ 3D ทำงานตลอด | สคริปต์ 3D | INP | หยุด loop เมื่อกล่องไม่อยู่บนจอ (IntersectionObserver) และคงตรรกะ reduced-motion เดิมไว้ |
| Three.js ใหญ่หลายร้อย KB | – | LCP, INP | dynamic import เฉพาะหน้าที่มี 3D อย่าให้อยู่ใน bundle ของทุกหน้า |

เป้าหมายที่ควรได้บนมือถือ (เกณฑ์ "ดี" ของ Google): LCP ไม่เกิน 2.5 วินาที, CLS ไม่เกิน 0.1 และ INP ไม่เกิน 200 ms วัดหลัง deploy ด้วย PageSpeed Insights ส่วนข้อมูลจากผู้ใช้จริงจะมีใน Search Console เมื่อมีคนเข้าเว็บมากพอ

## 1.7 สิ่งที่ผู้ใช้ต้องทำเอง

ผมทำแทนไม่ได้ เพราะต้องล็อกอินด้วยบัญชี Google และบัญชีผู้ให้บริการโดเมนของผู้ใช้
1. รอจนเปิด `https://f1guide.site` ได้จริงก่อน (DNS เสร็จและ Vercel ไม่ขึ้นว่า misconfigured แล้ว)
2. เข้า Google Search Console เพิ่ม property แบบ **Domain** ใส่ `f1guide.site` แล้วเพิ่ม TXT record ที่ Google ให้มาไว้ใน DNS ของโดเมน property แบบนี้ครอบคลุมทั้ง `www`, `http` และ `https`
3. เมนู Sitemaps: ส่ง `https://f1guide.site/sitemap-index.xml`
4. เมนู URL Inspection: ตรวจหน้าแรกแล้วกด Request indexing (ทำกับหน้าสำคัญไม่กี่หน้าก็พอ)
5. ทดสอบหน้าที่มี JSON-LD ด้วย Rich Results Test และทดสอบความเร็วด้วย PageSpeed Insights
6. ไม่ต้องยืนยัน `furmula-hkpt.vercel.app` ใน Search Console
7. (ไม่บังคับ) Bing Webmaster Tools นำเข้าข้อมูลจาก Search Console ได้

## 1.8 Preview, noindex และเช็กลิสต์วันที่โดเมนพร้อม

การกัน URL ชั่วคราวไม่ให้ติดอันดับมี 3 ชั้น
1. `<meta name="robots" content="noindex, nofollow">` เมื่อ `VERCEL_ENV !== 'production'` (ข้อ 1.3)
2. header `X-Robots-Tag: noindex` สำหรับทุก host ที่ลงท้ายด้วย `.vercel.app` (ข้อ S3) ทำให้ production alias บน vercel.app ไม่ติดอันดับซ้ำกับโดเมนจริง
3. canonical ทุกหน้าชี้ไป `SITE_URL` ซึ่งคือ `https://f1guide.site`
4. Vercel Authentication ของ preview ยังเปิดไว้เหมือนเดิม

**เช็กลิสต์วันที่โดเมนพร้อม**
- [ ] Vercel > Settings > Environment Variables: `SITE_URL=https://f1guide.site` เลือกเฉพาะ **Production**
- [ ] Vercel > Settings > Domains: `f1guide.site` และ `www.f1guide.site` ขึ้นสถานะ Valid Configuration
- [ ] Vercel > Domains: ตั้ง `www.f1guide.site` ให้ชี้ไป Production โดย**ไม่ตั้ง redirect ในหน้า Domains** เพื่อให้กฎ 301 ใน `vercel.json` ทำงาน ถ้าตั้ง redirect ในหน้า Domains ไว้ Vercel จะตอบ 308 ก่อน ซึ่ง Google ก็ถือว่าเป็น redirect ถาวรเช่นกัน เลือกอย่างใดอย่างหนึ่ง ไม่ต้องมีทั้งสองอย่าง
- [ ] เพิ่มกฎ redirect จาก `furmula-hkpt.vercel.app` ใน `vercel.json` (ระยะที่ 2 ในข้อ S3) **หลังจากโดเมนจริงเปิดได้แล้วเท่านั้น** ถ้าเพิ่มก่อน เว็บจะเปิดไม่ได้
- [ ] Redeploy production แล้วตรวจด้วย `curl -I` ตามข้อ S3
- [ ] ดู source ของหน้าแรก: canonical, `og:url` และ `Sitemap:` ใน robots.txt ต้องเป็น `https://f1guide.site/...`
- [ ] ยืนยันเว็บใน Search Console และส่ง sitemap (ข้อ 1.7)

---

# ส่วนที่ 2: ความปลอดภัย

แต่ละมาตรการด้านล่าง**ลดความเสี่ยงเฉพาะเรื่อง** ไม่มีมาตรการไหนทำให้เว็บปลอดภัยสมบูรณ์

## S1. ทรัพยากรภายนอกที่ยังโหลดอยู่ใน `index.html`

| ทรัพยากร | ตำแหน่ง | ความเสี่ยง | วิธีย้ายมาไว้ในเว็บเอง |
|---|---|---|---|
| `cdn.tailwindcss.com` (สคริปต์) | บรรทัด 8 และ config inline บรรทัด 16–33 | ถ้า CDN ถูกเจาะ จะรันโค้ดอะไรก็ได้บนเว็บ | `tailwindcss` + `@tailwindcss/vite` และย้ายสีไปไว้ใน `@theme` ของ `global.css` |
| `cdnjs.cloudflare.com` Font Awesome 6.4.0 (CSS และฟอนต์) | บรรทัด 10 | CSS injection และส่ง IP ผู้ชมให้บุคคลที่สาม | SVG แบบ inline (แนะนำ) หรือ `@fortawesome/fontawesome-free` จาก npm |
| `fonts.googleapis.com` และ `fonts.gstatic.com` | บรรทัด 12–14 | ส่ง IP ผู้ชมให้บุคคลที่สาม | `@fontsource/kanit` (และ `@fontsource/inter` ถ้ายังใช้) |
| `cdn.jsdelivr.net` three@0.170.0 (importmap และ dynamic import 4 จุด) | บรรทัด 34–40, 1141–1142, 1978–1979 | ถ้า CDN ถูกเจาะ จะรันโค้ดได้ | `npm i three` แล้ว `import('three')` และ `import('three/examples/jsm/loaders/GLTFLoader.js')` |
| `flagcdn.com` ธงชาติ 22 รูป (ซ้ำกันเหลือ 15 ประเทศ) | บรรทัด 472–736 | ส่ง IP และ Referer ผู้ชม และรูปหายถ้าบริการล่ม | ดาวน์โหลดมาไว้ใน `public/img/flags/<code>.png` หรือ `src/assets/flags/` เพื่อให้ `astro:assets` แปลงไฟล์ ใส่ชื่อไฟล์ใน `teams.json` |
| ลิงก์ Wikipedia ของนักแข่ง 22 ลิงก์ | บรรทัด 472–736 | ไม่ใช่การโหลดทรัพยากร (เป็นแค่ลิงก์) | ไม่ต้องย้าย แต่ต้องมี `rel="noopener noreferrer"` เหมือนเดิม |

หลังย้ายเสร็จ ต้องไม่มี `https://` ที่ไม่ใช่โดเมนตัวเองใน `src=`, `href=` ของ `<link>`, `<script>` หรือ `url()` ของ CSS ใน `dist/` (ยกเว้นลิงก์ `<a>` ไปเว็บอื่น และ URL ใน JSON-LD/OG ที่เป็นโดเมนตัวเอง)

## S2. Content-Security-Policy

### สิ่งที่ตรวจจากโค้ดจริง
1. **โมเดลทุกไฟล์มีรูป texture ฝังอยู่ในไฟล์:** 10 ใน 12 ไฟล์มีรูป PNG 4–44 รูป ฝังผ่าน `bufferView` (`carv2.glb` และ `main.glb` ไม่มีรูป) โมเดลทุกไฟล์เป็นไฟล์ `.glb` ไฟล์เดียว ไม่มี buffer หรือรูปที่เป็น `data:` URI
2. **GLTFLoader ของ three.js r170** แปลงรูปที่ฝังเป็น `Blob` แล้วสร้าง URL ด้วย `URL.createObjectURL(blob)` จากนั้นโหลดด้วย `ImageBitmapLoader` ซึ่งเรียก `fetch(url)` (เบราว์เซอร์ปัจจุบัน) หรือ `TextureLoader` ซึ่งใช้แท็ก `<img>` (Safari ต่ำกว่า 17 และ Firefox ต่ำกว่า 98) ดังนั้น:
   - `connect-src` ต้องมี `blob:` เพราะ `fetch()` ของ URL แบบ `blob:` ถูกควบคุมโดย `connect-src`
   - `img-src` ต้องมี `blob:` สำหรับเบราว์เซอร์เก่า
   - ตัวไฟล์ `.glb` โหลดด้วย `fetch` จากโดเมนตัวเอง จึงต้องมี `connect-src 'self'`
3. **ไม่ต้องใช้ `'wasm-unsafe-eval'` หรือ `worker-src blob:`** เพราะ `extensionsUsed` ของทุกไฟล์มีแค่ `KHR_materials_specular`, `KHR_materials_clearcoat` และ `KHR_texture_transform` ซึ่งไม่ต้องใช้ตัวถอดรหัส ไม่มี `KHR_draco_mesh_compression`, `KHR_texture_basisu` หรือ `EXT_meshopt_compression` และในโค้ดไม่มี `DRACOLoader`, `KTX2Loader`, `new Worker`, `eval` หรือ `new Function`
   - **ถ้างานบีบอัดโมเดลในอนาคตใช้ Draco, meshopt หรือ KTX2** ต้องเพิ่ม `'wasm-unsafe-eval'` ใน `script-src` และ `worker-src 'self' blob:` เพราะ DRACOLoader สร้าง worker จาก blob และต้องเก็บไฟล์ decoder ไว้ในเว็บเองแทนการโหลดจาก gstatic
4. **Astro จะใส่ `<script>` แบบ inline เอง** ถ้าสคริปต์ที่ bundle แล้วมีขนาดเล็กและไม่ import ไฟล์อื่นตอนรัน (ตามเอกสาร Astro) และใส่ `<style>` แบบ inline ถ้า CSS เล็กกว่า 4 KB เมื่อ `build.inlineStylesheets` เป็น `'auto'` (ค่าเริ่มต้น) ดังนั้น `script-src 'self'` อย่างเดียวอาจบล็อกสคริปต์ของ Astro เอง
5. **`style="..."` ในแท็ก HTML** มี 4 จุด (`index.html:263, 273, 368, 389`) ถ้า `style-src` ไม่มี `'unsafe-inline'` attribute เหล่านี้จะถูกบล็อก ต้องย้ายไปเป็น class ของ Tailwind ส่วนการตั้งค่าผ่าน JS เช่น `el.style.width = ...` และ `Object.assign(canvas.style, ...)` (บรรทัด 1038, 1047, 1103, 1128–1130, 1155, 1378, 1608–1611) **ไม่ถูกบล็อก** เพราะ CSP ไม่ควบคุมการแก้ style ผ่าน CSSOM
6. **`onclick` และ `oninput` ในแท็ก HTML** มี 66 จุด ทั้งหมดจะถูกบล็อกเมื่อไม่มี `'unsafe-inline'` ต้องเปลี่ยนเป็น `addEventListener` (ดู S4)

### แผน A (แนะนำ): ใช้ `security.csp` ของ Astro ร่วมกับ header ของ Vercel

Astro ตั้งแต่เวอร์ชัน 6 มี `security.csp` (ไม่ใช่ experimental แล้ว และ astro 7.5.1 ที่ติดตั้งอยู่รองรับ ตรวจจาก schema แล้ว) ซึ่งคำนวณ hash ของสคริปต์และ style ที่ Astro ใส่แบบ inline ให้ทุก build แล้วใส่ไว้ใน `<meta http-equiv="content-security-policy">` ของทุกหน้า แต่ `frame-ancestors` ใช้ใน `<meta>` ไม่ได้ จึงต้องส่งผ่าน header ของ Vercel แยกอีกชุด เบราว์เซอร์จะบังคับใช้**ทั้งสองชุดพร้อมกัน** (ทรัพยากรต้องผ่านทั้งสองชุด) ดังนั้น header ของ Vercel **ห้ามมี `default-src`, `script-src` หรือ `style-src`** ไม่อย่างนั้นจะไปบล็อกสคริปต์ inline ที่ meta อนุญาต

เพิ่มใน `astro.config.mjs`:

```js
security: {
  csp: {
    algorithm: 'SHA-256',
    directives: [
      "default-src 'self'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "connect-src 'self' blob:",
      "media-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "manifest-src 'self'",
    ],
    scriptDirective: { resources: ["'self'"] },
    styleDirective: { resources: ["'self'"] },
  },
},
```
- ต้องใส่ `"'self'"` ใน `resources` เอง เพราะเอกสาร Astro ระบุว่าเมื่อกำหนด `resources` แล้ว Astro จะไม่ใส่ `'self'` ให้
- `img-src data:` ใช้รองรับรูปเล็กที่ Vite ฝังเป็น `data:` ใน CSS (ไฟล์ต่ำกว่า 4 KB) ถ้าตรวจ `dist/` แล้วไม่มี `data:image` ให้ลบออกได้
- ถ้าเจอฟอนต์เป็น `data:font` ใน CSS ของ `dist/` ให้เพิ่ม `data:` ใน `font-src` หรือย้ายฟอนต์ไปเป็นไฟล์แยก
- `security.csp` ใช้ใน `astro dev` ไม่ได้ ต้องทดสอบด้วย `npm run build` แล้ว `npm run preview`
- `<ClientRouter />` (view transitions) ใช้ร่วมกับ `security.csp` ไม่ได้ **ห้ามใช้**
- ห้ามใส่ `script-src` หรือ `style-src` ใน `directives` เพราะ Astro จะ error ให้ใช้ `scriptDirective` และ `styleDirective` แทน

CSP ส่วนที่อยู่ใน header (`vercel.json`) มีแค่ directive ที่ใช้ใน meta ไม่ได้ หรือไม่ทับกับ meta:
```
frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests
```

### แผน B: CSP ทั้งชุดใน header (สำรอง ใช้เมื่อ `security.csp` มีปัญหากับ build จริง)

ใช้ได้**เฉพาะเมื่อ** build แล้วใน `dist/**/*.html` ไม่มี `<script>` ที่ไม่มี `src` (ยกเว้น `type="application/ld+json"`) และไม่มี `<style>` หรือ `style="` เลย ถ้ามี ให้กลับไปใช้แผน A หรือเพิ่ม hash เอง ซึ่งต้องคำนวณใหม่ทุกครั้งที่สคริปต์เปลี่ยน ตั้ง `build.inlineStylesheets: 'never'` ด้วย

```
default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' blob:; media-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; manifest-src 'self'; frame-ancestors 'none'; upgrade-insecure-requests
```

### สิ่งที่ CSP ชุดนี้ช่วยลด
- XSS: สคริปต์ที่ไม่ได้มาจากโดเมนตัวเองหรือไม่มี hash ที่ถูกต้องจะไม่ทำงาน
- Supply chain จาก CDN: ไม่มีโดเมนภายนอกที่อนุญาต
- Clickjacking: `frame-ancestors 'none'` ห้ามเว็บอื่นฝังเว็บนี้ใน iframe
- `base-uri` และ `form-action` กันการเปลี่ยน base URL และการส่งฟอร์มไปเว็บอื่นถ้ามี HTML แปลกปลอมถูกแทรกเข้ามา

**หมายเหตุเรื่อง preview:** Vercel Toolbar ฉีดสคริปต์จาก `vercel.live` เข้าไปใน preview deploy CSP นี้จะบล็อกสคริปต์นั้น และ console ของ preview จะมี CSP violation ที่มาจาก `vercel.live` ไม่ต้องแก้ CSP ของ production ให้หลวมลง ถ้ารำคาญให้ปิด Toolbar ใน Vercel > Settings ส่วน QA ให้ดู CSP violation จาก build ในเครื่อง (`npm run preview`) เป็นหลัก ยกเว้น `frame-ancestors` ที่ต้องตรวจหลัง deploy

## S3. `vercel.json`

### ระยะที่ 1: ใช้ได้ทันที (ก่อน DNS ของ `f1guide.site` เสร็จก็ใช้ได้)

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "trailingSlash": true,
  "redirects": [
    {
      "source": "/:path*",
      "has": [{ "type": "host", "value": "www.f1guide.site" }],
      "destination": "https://f1guide.site/:path*",
      "statusCode": 301
    }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Content-Security-Policy", "value": "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests" },
        { "key": "Strict-Transport-Security", "value": "max-age=63072000; includeSubDomains" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
        { "key": "Cross-Origin-Opener-Policy", "value": "same-origin" }
      ]
    },
    {
      "source": "/(.*)",
      "has": [{ "type": "host", "value": { "suf": ".vercel.app" } }],
      "headers": [
        { "key": "X-Robots-Tag", "value": "noindex" }
      ]
    },
    {
      "source": "/_astro/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    },
    {
      "source": "/models/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    }
  ]
}
```

### ระยะที่ 2: หลังเปิด `https://f1guide.site` ได้แล้ว

แทนที่ `redirects` ทั้งก้อนด้วยก้อนนี้ (เพิ่มกฎให้ production alias บน vercel.app ไปโดเมนจริง):

```json
"redirects": [
  {
    "source": "/:path*",
    "has": [{ "type": "host", "value": "www.f1guide.site" }],
    "destination": "https://f1guide.site/:path*",
    "statusCode": 301
  },
  {
    "source": "/:path*",
    "has": [{ "type": "host", "value": "furmula-hkpt.vercel.app" }],
    "destination": "https://f1guide.site/:path*",
    "statusCode": 301
  }
]
```
กฎนี้จับเฉพาะ host `furmula-hkpt.vercel.app` ส่วน URL ของ preview มี host ต่างกัน จึงยังเปิด preview ได้ตามปกติ

### เหตุผลของแต่ละค่า
- **Hostname ใน `vercel.json`:** ไฟล์ JSON อ่าน env ไม่ได้ ชื่อโดเมนจึงต้องเขียนตรงๆ เฉพาะในไฟล์นี้ ถ้าเปลี่ยนโดเมนต้องแก้ทั้ง `SITE_URL` และไฟล์นี้
- **`statusCode: 301`:** `permanent: true` ของ Vercel ให้ 308 ส่วนที่ขอ 301 จึงต้องใช้ `statusCode` (ห้ามใช้คู่กับ `permanent`) ทั้ง 301 และ 308 Google ถือว่าเป็น redirect ถาวร
- **`trailingSlash: true`:** ให้ `/flags` redirect ไป `/flags/` เพื่อให้ตรงกับ canonical และ sitemap ไฟล์ที่มีนามสกุล เช่น `/robots.txt` ไม่ถูกเติม `/`
- **HSTS:** บังคับใช้ HTTPS ลดความเสี่ยงการดักแก้ข้อมูลระหว่างทาง ยังไม่ใส่ `preload` เพราะถอนออกจากรายชื่อ preload ได้ยาก ให้ผู้ใช้ตัดสินใจภายหลัง เมื่อมั่นใจว่าทุก subdomain ใช้ HTTPS ได้
- **`X-Frame-Options: DENY`:** สำรองสำหรับเบราว์เซอร์เก่าที่ไม่รองรับ `frame-ancestors`
- **`X-Robots-Tag` สำหรับ `.vercel.app`:** กัน URL ชั่วคราวติดอันดับ ใน production alias ก่อน DNS เสร็จก็จะไม่ถูก index ซึ่งตรงกับแผนที่ให้รอโดเมนจริง
- **`/_astro/`:** ชื่อไฟล์มี hash เปลี่ยนตามเนื้อหา จึง cache ได้ 1 ปีอย่างปลอดภัย
- **`/models/`:** ชื่อไฟล์ `.glb` **ไม่มี hash** การ cache แบบ `immutable` 1 ปีจะทำให้ผู้ชมที่เคยโหลดไปแล้วเห็นโมเดลเก่าตลอด ถ้าแก้ไฟล์ทับชื่อเดิม **กฎ: ถ้าเปลี่ยนเนื้อหาโมเดล ต้องเปลี่ยนชื่อไฟล์ด้วย** เช่น `ferrari2026-v2.glb` แล้วแก้ชื่อใน `teams.json` ถ้าคิดว่าทำตามกฎนี้ไม่ได้ ให้ใช้ `public, max-age=604800, stale-while-revalidate=86400` แทน
- **ห้ามตั้ง cache ยาวให้ `/img/donate/`:** ถ้ารูป QR ถูกเปลี่ยนแต่เบราว์เซอร์ยังจำรูปเก่า เงินอาจโอนไปผิดบัญชี ไฟล์อื่นใน `public/` ที่ไม่ได้ตั้งไว้ใช้ค่าเริ่มต้นของ Vercel ซึ่งตรวจกับเซิร์ฟเวอร์ทุกครั้ง
- ไม่ใส่ `Cross-Origin-Embedder-Policy` เพราะไม่จำเป็นกับเว็บนี้ และอาจบล็อกทรัพยากรได้

ถ้าย้าย hosting ในอนาคต ให้ย้ายค่าชุดเดียวกันไปไว้ในไฟล์ `_headers` และ `_redirects` ของ hosting นั้น

### ตรวจหลัง deploy

```bash
# 1) security headers ของหน้า HTML (production)
curl -sI https://f1guide.site/ | grep -iE "content-security-policy|strict-transport|x-content-type|x-frame|referrer-policy|permissions-policy|cross-origin-opener|x-robots-tag"
#    ต้องเห็นทุกตัว ยกเว้น x-robots-tag (โดเมนจริงต้องไม่มี)

# 2) CSP แบบ meta ใน HTML (แผน A)
curl -s https://f1guide.site/ | grep -io '<meta http-equiv="content-security-policy"[^>]*>'

# 3) www -> โดเมนหลัก แบบ 301
curl -sI https://www.f1guide.site/flags/ | grep -iE "^HTTP|^location"
#    HTTP/2 301 และ location: https://f1guide.site/flags/

# 4) (ระยะที่ 2) vercel.app -> โดเมนหลัก แบบ 301
curl -sI https://furmula-hkpt.vercel.app/ | grep -iE "^HTTP|^location"

# 5) ไม่มี / ท้าย -> redirect ไปแบบมี /
curl -sI https://f1guide.site/flags | grep -iE "^HTTP|^location"

# 6) cache ของ asset ที่มี hash และโมเดล
curl -sI "https://f1guide.site$(curl -s https://f1guide.site/ | grep -o '/_astro/[^"]*\.css' | head -1)" | grep -i cache-control
curl -sI https://f1guide.site/models/carv2.glb | grep -iE "cache-control|content-type|content-length"

# 7) robots และ sitemap
curl -s https://f1guide.site/robots.txt
curl -sI https://f1guide.site/sitemap-index.xml | grep -iE "^HTTP|content-type"
```
บน Windows PowerShell ให้ใช้ `curl.exe` แทน `curl` ส่วน preview เปิดด้วย `curl` ไม่ได้เพราะติด Vercel Authentication ซึ่งถือว่าปกติ

## S4. จุดเสี่ยงในโค้ด (`index.html` เดิม)

| ปัญหา | ตำแหน่ง | ความเสี่ยงตอนนี้ | สิ่งที่ต้องทำใน Astro |
|---|---|---|---|
| `innerHTML` ประกอบสตริงกับ `part.fact` | บรรทัด 921 | ต่ำ ข้อมูลเขียนไว้ในโค้ด แต่จะกลายเป็นจุดเสี่ยงเมื่อย้ายข้อมูลไป JSON | สร้าง `<i>` และ `<strong>` ด้วย DOM หรือใส่ไว้ใน template แล้วตั้งค่าส่วนข้อความด้วย `textContent` |
| `innerHTML = data.desc` (ข้อมูลมีแท็ก `<strong>`) | บรรทัด 1106 (ข้อมูลบรรทัด 1063–1079) | ต่ำ เหตุผลเดียวกัน | แยกข้อมูลเป็น `{ label, text }` แล้วใช้ `textContent` หรือ render ทั้ง 3 โหมดไว้ใน HTML ตอน build แล้วสลับด้วย `hidden` |
| `innerHTML` สร้างรายชื่อนักแข่งจาก `info.drivers` | บรรทัด 2133–2137 | ต่ำ เหตุผลเดียวกัน | ใช้ `<template>` + `cloneNode` + `textContent` |
| `onclick` ในแท็ก HTML 65 จุด และ `oninput` 1 จุด | บรรทัด 173–192, 228–240, 350–356, 455, 461–741 (การ์ดทีม 11 ใบ, ปุ่ม 3D 11 ปุ่ม, ลิงก์ Wikipedia 22 ลิงก์), 835, 857 | CSP แบบเข้มงวดจะบล็อกทั้งหมด | ใช้ `data-*` + `addEventListener` ใน `src/scripts/` เช่น `data-tyre="soft"` และ `data-team="redbull"` แทนที่ `event.stopPropagation()` ในลิงก์ Wikipedia ด้วยการเช็ก `event.target.closest('a')` ใน handler ของการ์ด |
| `<div onclick>` เป็นการ์ดทีมที่กดได้ | บรรทัด 461, 487, 513, … 721 | ไม่ใช่ปัญหาความปลอดภัย แต่คีย์บอร์ดใช้ไม่ได้ | ใช้ `<button>` ในการ์ดที่มีอยู่แล้วเป็นจุดกดหลัก |
| `style="..."` ในแท็ก | บรรทัด 263, 273, 368, 389 | CSP บล็อกเมื่อไม่มี `'unsafe-inline'` | เปลี่ยนเป็น class เช่น `w-full`, `w-[30%]` และย้าย radial-gradient ไปไว้ใน CSS |
| สคริปต์ inline 4 บล็อกและ importmap | บรรทัด 16, 34, 871, 1136 | ต้องใช้ `'unsafe-inline'` ถ้าคงไว้ | ย้ายไป `src/scripts/*.ts` ตามแผน ห้ามใช้ `is:inline` |
| ลิงก์ภายนอก `target="_blank"` | 22 ลิงก์ บรรทัด 472–736 | **ผ่าน** ทุกลิงก์มี `rel="noopener noreferrer"` แล้ว | คงไว้ใน component `TeamCard` |
| path โมเดลแบบ relative `./3D%20model/` | บรรทัด 1428, 1843 | ไม่ใช่ความปลอดภัย แต่จะพังบนหน้าย่อย เช่น `/teams/` | ใช้ `${import.meta.env.BASE_URL}models/` |

ไม่พบ `eval`, `new Function`, `document.write`, `insertAdjacentHTML`, `<iframe>`, `<form>`, `localStorage` หรือการส่งข้อมูลออกไปภายนอก

(ตัวเลือก) เมื่อเลิกใช้ `innerHTML` หมดแล้ว อาจเพิ่ม `require-trusted-types-for 'script'` ใน CSP เพื่อให้เบราว์เซอร์ที่รองรับบล็อกการใช้ `innerHTML` กับสตริง ควรทดสอบกับ three.js ก่อนเปิดใช้

## S5. Dependencies

**ผล `npm audit` (2026-12-15, astro 7.5.1, three 0.170.0, tailwindcss 4.3.x):** มีช่องโหว่ระดับ **moderate 4 รายการ ไม่มี high หรือ critical** ทั้งหมดมาจากสายเดียวกันคือ `astro` → `svgo` → `css-select` → `css-what` (GHSA-4x64-245j-54h4, GHSA-2xp8-p559-r942, GHSA-9j36-46c5-8qff) เป็นปัญหาตอนแยกวิเคราะห์ CSS selector ของ SVG ซึ่งทำงานตอน build กับไฟล์ SVG ของโปรเจกต์เอง ไม่ได้รับข้อมูลจากผู้ชม และไม่ได้อยู่ใน `dist/` ความเสี่ยงต่อเว็บที่ deploy จึงต่ำ **ห้ามรัน `npm audit fix --force`** เพราะ npm เสนอให้ถอย astro ลงไป 5.15.9 ซึ่งเป็น major version ที่เก่ากว่าและไม่มี `security.csp` ให้รอ astro ออกเวอร์ชันที่อัปเดต svgo แล้วอัปเดตตามปกติ (Dependabot จะเปิด PR ให้) และระวังอย่าใส่ไฟล์ SVG จากแหล่งที่ไม่น่าเชื่อถือลงในโปรเจกต์ ผลนี้ต้องตรวจซ้ำในงาน (ข) เกณฑ์ผ่าน: `npm audit --omit=dev` ไม่มีช่องโหว่ระดับ high หรือ critical ส่วน `npm audit` แบบรวม dev ให้รายงานด้วยแต่ไม่บังคับ เพราะ dev dependency ไม่ได้ไปอยู่ใน `dist/`

กฎ
- commit `package-lock.json` และ build บน Vercel ด้วย `npm ci` (Vercel ใช้ lockfile อยู่แล้ว)
- ใช้แพ็กเกจเท่าที่จำเป็น: `astro`, `@astrojs/sitemap`, `tailwindcss`, `@tailwindcss/vite`, `three`, `@fontsource/kanit` (และ `@fontsource/inter` ถ้าใช้)

**`.github/dependabot.yml` ที่แนะนำ**

```yaml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
      timezone: "Asia/Bangkok"
    open-pull-requests-limit: 5
    groups:
      astro:
        patterns: ["astro", "@astrojs/*"]
      tailwind:
        patterns: ["tailwindcss", "@tailwindcss/*"]
      minor-and-patch:
        update-types: ["minor", "patch"]
    ignore:
      # three เปลี่ยน API บ่อยในเวอร์ชันใหม่ ให้อัปเดตเองหลังทดสอบ 3D
      - dependency-name: "three"
        update-types: ["version-update:semver-minor"]
```
และเปิด Dependabot alerts กับ security updates ใน GitHub > Settings > Code security (ผู้ใช้ต้องกดเอง) Dependabot security updates ยังทำงานกับ `three` แม้มี `ignore` เพราะ `ignore` มีผลกับการอัปเดตเวอร์ชันปกติ PR ของ Dependabot จะสร้าง preview deploy บน Vercel ให้ทดสอบก่อน merge

## S6. ข้อมูลส่วนตัว (ส่วนโดเนท)

- สถานะตอนเขียน spec: `index.html` ยังมีส่วนโดเนทแบบเดิม (ประมาณบรรทัด 788–813) และพบตัวเลขที่มีรูปแบบเลขบัญชีธนาคารที่บรรทัด 813 **ผมไม่คัดลอกชื่อหรือเลขไว้ในรายงานนี้**
- ยังไม่มี `public/img/donate/promptpay-qr.png`: **รอไฟล์ QR จากผู้ใช้**
- **เลขบัญชียังอยู่ในประวัติ git** (พบใน commit ที่ push ไปแล้วอย่างน้อย 1 commit) และอยู่ใน repo บน GitHub กับ deploy เก่าบน Vercel ด้วย แม้ลบออกจากเว็บแล้ว การลบออกจากประวัติด้วยต้องเขียนประวัติ git ใหม่และ force push **เป็นการตัดสินใจของผู้ใช้** ไม่รวมในแผนนี้
- การตรวจใน `dist/` (งาน ข) ใช้ regex ของรูปแบบเลขบัญชี ไม่ใช้เลขจริง:
  ```
  \b\d{3}-?\d-?\d{5}-?\d\b      (รูปแบบ xxx-x-xxxxx-x)
  \b\d{10,12}\b                 (ตัวเลขติดกัน 10–12 หลัก)
  ```
  ตัวเลขที่ตรงรูปแบบใน `.js`/`.css` ที่ minify แล้วอาจเป็นค่าอื่น (เช่น ค่าคงที่ของ three.js) ให้ตรวจเฉพาะไฟล์ `.html` และข้อความที่มองเห็นเป็นหลัก แล้วดูบริบทของแต่ละจุด
- ห้ามสร้าง QR เอง (ตามแผนขั้นที่ 1 ข้อ 11)
- รูป QR พร้อมเพย์จะเปิดเผยข้อมูลที่ผูกกับพร้อมเพย์ (แอปธนาคารจะแสดงชื่อผู้รับเมื่อสแกน) ผู้ใช้ควรรู้ไว้ ถ้าต้องการลดข้อมูลที่เปิดเผย ให้ใช้พร้อมเพย์ที่ผูกกับเลขประจำตัวผู้เสียภาษีหรือ e-Wallet แทนเบอร์โทรศัพท์ (ผู้ใช้ตัดสินใจเอง)

## S7. ความลับในโค้ด

ผลตรวจตอนเขียน spec
- ไม่มีไฟล์ `.env*` ใน working tree และไม่เคยมีในประวัติ git (`git log --all -- .env '*.env'` ว่าง)
- ค้นรูปแบบ `api_key`, `secret`, `token`, `password`, `AKIA…`, `ghp_…` และ `sk-…` ใน `index.html` เจอแค่ชื่อตัวแปร `modalLoadToken` (9 จุด) ซึ่งไม่ใช่ความลับ
- **ไม่มีไฟล์ `.gitignore`** ต้องสร้างให้มีอย่างน้อย:
  ```
  node_modules/
  dist/
  .astro/
  .vercel/
  .env
  .env.*
  ```
  `.vercel/` จะเกิดเมื่อรัน `vercel link` ไฟล์ในนั้นไม่ใช่ความลับ แต่ไม่ควร commit
- `SITE_URL` ไม่ใช่ความลับ ตั้งใน Vercel ได้ตามปกติ ถ้าในอนาคตมีความลับจริง ห้ามใช้ prefix `PUBLIC_` เพราะ Astro จะใส่ค่าเหล่านั้นลงใน JS ที่ส่งให้ผู้ชม

## ตัวเลือก (ไม่บังคับ ผู้ใช้ไม่ได้ขอ)

- **ดูสถิติผู้ชมโดยไม่เก็บข้อมูลส่วนตัวเพิ่ม:** Search Console ให้ข้อมูลคำค้นและจำนวนคลิกจากฝั่ง Google โดยไม่ต้องใส่สคริปต์ในเว็บ แนะนำให้ใช้อย่างเดียวก่อน
- ถ้าอยากรู้จำนวนผู้ชม: Vercel Web Analytics ไม่ใช้ cookie และส่งข้อมูลไปที่ path ในโดเมนเดียวกัน (`/_vercel/insights/*`) จึงผ่าน CSP `'self'` ได้โดยไม่ต้องแก้ แต่ยังเป็นการเก็บข้อมูลการเข้าชม ถ้าเปิดใช้ ต้องเขียนแจ้งในหน้าเว็บ (footer หรือหน้า "เกี่ยวกับ") ให้ผู้ชมทราบ
- Vercel Speed Insights วัด Core Web Vitals จากผู้ใช้จริง เงื่อนไขเดียวกับข้อข้างบน

ข้อสังเกตนอกขอบเขต: โมเดลส่วนใหญ่มาจาก Sketchfab (`asset.generator` ในไฟล์) ควรตรวจใบอนุญาตของแต่ละโมเดลว่าต้องใส่เครดิตผู้สร้างหรือไม่ ถ้าใช่ ให้ใส่ใน footer หรือหน้าเครดิต

---

# เช็กลิสต์สำหรับงาน (ข): ตรวจ build

build สำหรับตรวจ (ใน PowerShell ให้ตั้ง env ด้วย `$env:VERCEL_ENV='production'; $env:SITE_URL='https://f1guide.site'; npm run build`):
```bash
VERCEL_ENV=production SITE_URL=https://f1guide.site npm run build
```
ต้อง build อีกรอบโดยไม่ตั้ง `VERCEL_ENV` เพื่อตรวจข้อ 6

| # | ข้อ | วิธีตรวจ |
|---|---|---|
| 1 | ทุกหน้าใน `dist/**/index.html` มี `<title>` และ description ไม่ซ้ำกัน ความยาวตามข้อ 1.2 | สคริปต์ Node อ่าน `dist/` |
| 2 | canonical ทุกหน้าไม่ซ้ำ ขึ้นต้นด้วย `https://f1guide.site/` และลงท้ายด้วย `/` | สคริปต์ Node |
| 3 | มี `<h1>` เดียวต่อหน้า และ `<html lang="th">` | สคริปต์ Node |
| 4 | OG ครบ (`og:title`, `og:description`, `og:url`, `og:image` เป็น URL เต็ม, `og:locale=th_TH`), `twitter:card=summary_large_image` และไฟล์รูป OG ใน `dist/og/` เป็น 1200×630 | สคริปต์ Node อ่าน header ของ PNG |
| 5 | JSON-LD ทุกบล็อก `JSON.parse` ได้ และชนิดตรงกับตารางข้อ 1.2 | สคริปต์ Node |
| 6 | build ที่ `VERCEL_ENV=production` ได้ `index, follow` ส่วน build ที่ไม่ตั้งค่าได้ `noindex` และ `/404` เป็น `noindex` เสมอ | สคริปต์ Node |
| 7 | มี `dist/sitemap-index.xml` และ `dist/robots.txt` ที่ชี้ไป sitemap และ sitemap ไม่มี `/404` | อ่านไฟล์ |
| 8 | favicon ครบชุดตามข้อ 1.3 และไม่มี `F1logo.png` | `ls dist/` |
| 9 | ไม่มีโดเมน CDN (`cdn.tailwindcss.com`, `cdnjs`, `jsdelivr`, `unpkg`, `fonts.googleapis`, `fonts.gstatic`, `flagcdn`) ใน `dist/` | `grep -rE` |
| 10 | ไม่มี `on[a-z]+="` ในแท็ก HTML, ไม่มี `style="` และไม่มี `<script>` แบบ inline ที่ไม่ใช่ JSON-LD หรือมีแต่ hash อยู่ใน CSP meta | สคริปต์ Node |
| 11 | มี CSP meta ตามแผน A (หรือไม่มี inline ตามเงื่อนไขแผน B) และ `connect-src`/`img-src` มี `blob:` | สคริปต์ Node |
| 12 | ไม่มี `innerHTML` ในซอร์ส `src/` (ยกเว้น `set:html` ของ JSON-LD) | `grep -rn` ใน `src/` |
| 13 | ลิงก์ `target="_blank"` ทุกลิงก์มี `rel="noopener noreferrer"` | สคริปต์ Node |
| 14 | ไม่มีตัวเลขรูปแบบเลขบัญชีในไฟล์ HTML ของ `dist/` และมีรูป QR (หรือรายงานว่ารอไฟล์ QR) | regex ข้อ S6 |
| 15 | `vercel.json` ตรงกับข้อ S3 และ parse ได้ | `node -e "JSON.parse(...)"` |
| 16 | `npm audit --omit=dev` ไม่มี high หรือ critical | `npm audit` |
| 17 | มี `.gitignore` ตามข้อ S7, ไม่มี `.env` ใน `git ls-files` และมี `.github/dependabot.yml` | `git ls-files`, `cat` |
| 18 | ไม่มี `main.glb` ใน `dist/models/` และไม่มีไฟล์ `.map` ใน `dist/` | `ls` |
| 19 | header, redirect และ cache จริงบน Vercel | ตรวจไม่ได้จากเครื่อง ให้ผู้ใช้หรือ agent รัน `curl -I` ตามข้อ S3 หลัง deploy |

---

## แหล่งอ้างอิง
- Astro configuration reference (`security.csp`, `build.inlineStylesheets`): https://docs.astro.build/en/reference/configuration-reference/
- Astro scripts and event handling (การ inline สคริปต์ขนาดเล็ก): https://docs.astro.build/en/guides/client-side-scripts/
- Vercel `vercel.json` (headers, redirects, `statusCode`, `has`, `trailingSlash`): https://vercel.com/docs/project-configuration/vercel-json
- three.js r170 `GLTFLoader.js`: https://github.com/mrdoob/three.js/blob/r170/examples/jsm/loaders/GLTFLoader.js
- three.js r170 `ImageBitmapLoader.js`: https://github.com/mrdoob/three.js/blob/r170/src/loaders/ImageBitmapLoader.js
- Google Search Central: spam policies, favicon, structured data (Article, Breadcrumb, FAQ), sitemaps, robots meta tag และ redirects: https://developers.google.com/search/docs
- MDN Content-Security-Policy: https://developer.mozilla.org/docs/Web/HTTP/Headers/Content-Security-Policy

หมายเหตุ: ค่า CSP ข้างบนได้มาจากการอ่านโค้ด, ไฟล์โมเดล และเอกสาร **ยังไม่ได้ทดสอบกับ build จริง** เพราะโปรเจกต์ Astro ยังไม่มี ต้องยืนยันในงาน (ข) ว่า console ไม่มี CSP violation ตอนเปิดรถ 3D, ปีกลม (aero) และหน้าต่าง 3D ของทีมทุกทีม เมื่อ `three` ที่ติดตั้งจาก npm เป็นเวอร์ชันใหม่กว่า r170 ให้ `f1-frontend-dev` ตรวจว่า `node_modules/three/examples/jsm/loaders/GLTFLoader.js` ยังใช้ `URL.createObjectURL` กับรูปที่ฝังในไฟล์ ถ้าวิธีโหลดเปลี่ยน ให้แจ้งเพื่อปรับ CSP

---

# ผลตรวจ build (ข)

ตรวจเมื่อ 2026-12-16 โดย `f1-seo-security` | astro 7.5.1, three 0.170.0

**วิธีตรวจ**
- build 2 ชุดลงโฟลเดอร์ชั่วคราวนอกโปรเจกต์ด้วย `npx astro build --outDir <scratchpad>/dist-default` และ `.../dist-prod` เพื่อไม่ทับ `dist/` ที่ QA ใช้ preview อยู่ (ไม่ได้แตะ `dist/` ของโปรเจกต์เลย)
  1. **default:** ไม่ตั้ง `VERCEL_ENV`, `SITE_URL` และ `VERCEL_URL` → `site = http://localhost:4321`
  2. **production-like:** `VERCEL_ENV=production SITE_URL=https://f1guide.site`
- สคริปต์ Node (`audit.mjs` อยู่ใน scratchpad ของ session ไม่ได้เพิ่มเข้าโปรเจกต์) อ่าน HTML/XML/TXT/JS/CSS ทุกไฟล์ในแต่ละ build ทั้งหมด 185 รายการต่อ build ผล: **default ผ่าน 182 / ไม่ผ่าน 1 / ข้อสังเกต 2** และ **production ผ่าน 182 / ไม่ผ่าน 1 / ข้อสังเกต 2** (ข้อที่ไม่ผ่านเป็นข้อเดียวกันทั้งสอง build)
- build ทั้งสองชุดสำเร็จ ได้ 8 หน้า (`/`, `/flags/`, `/glossary/`, `/points/`, `/rules-2026/`, `/teams/`, `/tyres/`, `/404.html`) และไม่มี warning

## สรุป

| สถานะ | จำนวน | รายการ |
|---|---|---|
| ไม่ผ่าน | 2 | description ของ `/rules-2026/` ยาวเกิน, ไม่มี `.github/dependabot.yml` |
| ตามที่คาดไว้ (ยังไม่ปิด) | 1 | ส่วนโดเนทยังมีตัวเลขรูปแบบเลขบัญชี เพราะ**รอไฟล์ QR จากผู้ใช้** |
| ตรวจไม่ได้จากเครื่อง | 2 | header/redirect/cache จริงบน Vercel และ CSP violation ใน console ตอนเปิดฉาก 3D |
| ผ่าน | ที่เหลือทั้งหมด | ดูตาราง |

## ตาราง SEO

| ข้อ | ผล | หลักฐาน | ไฟล์ที่ต้องแก้ |
|---|---|---|---|
| 1. title ไม่ซ้ำ ยาวไม่เกิน 60 | ผ่าน | 8 หน้าไม่ซ้ำกันเลย ยาว 32–59 code point (`/` 59, `/glossary/` 54, `/points/` 52, `/flags/` 50, `/rules-2026/` 48, `/tyres/` 46, `/teams/` 42, 404 32) | – |
| 1. description ไม่ซ้ำ ยาว 120–155 | **ไม่ผ่าน** (1 หน้า) | ไม่ซ้ำกันทั้ง 7 หน้า ยาว 129–153 ยกเว้น `/rules-2026/` **162** (เกิน 7 ตัว) ตัวอื่น: `/` 135, `/points/` 129, `/flags/` 139, `/tyres/` 141, `/glossary/` 146, `/teams/` 153 404 ไม่บังคับ | `src/pages/rules-2026/index.astro` (prop `description`) ตัดให้เหลือไม่เกิน 155 เช่นตัดคำว่า "อธิบายง่าย" หรือ "ปีกปรับได้" ออก ต้องตรงกับเนื้อหาจริงเหมือนเดิม |
| 2. canonical | ผ่าน | production: ทุกหน้าเป็น `https://f1guide.site/<path>/` ไม่ซ้ำ ลงท้าย `/` ตรงกับ path ของไฟล์ default: `http://localhost:4321/<path>/` (มาจาก `Astro.site` ไม่ได้เขียนตายตัว) หน้า 404 ไม่มี canonical | – |
| 3. `<h1>` เดียวและ `lang="th"` | ผ่าน | ทุกหน้า h1 = 1 และมี `<html lang="th">` ลำดับหัวข้อไม่ข้ามระดับ (ตรวจ h1–h6 ทุกหน้า) | – |
| 4. OG และ Twitter | ผ่าน | ทุกหน้า `og:title` = title, `og:description` = description, `og:url` = canonical, `og:image` เป็น URL เต็มของ `site`, `og:locale=th_TH`, `og:type` = website (หน้าแรก) / article (หน้าย่อย), `twitter:card=summary_large_image` ไฟล์ `og/default.png` ขนาด 1200×630, 175 KB | – |
| 5. JSON-LD parse ได้และชนิดถูก | ผ่าน | ทุกบล็อก `JSON.parse` ได้ `/` = WebSite + FAQPage, `/glossary/` = BreadcrumbList + DefinedTermSet, อีก 5 หน้า = Article + BreadcrumbList, 404 ไม่มี URL ใน JSON-LD ชี้ไป `site` ทั้งหมด | – |
| 6. robots meta | ผ่าน | default: ทุกหน้า `noindex, nofollow` production: 7 หน้า `index, follow, max-image-preview:large` และ 404 `noindex, nofollow` ทั้งสอง build | – |
| 7. sitemap และ robots.txt | ผ่าน | production: `sitemap-index.xml` → `https://f1guide.site/sitemap-0.xml` มี 7 URL แบบเต็มลงท้าย `/` ไม่มี 404 `robots.txt` = `User-agent: *` / `Allow: /` / `Sitemap: https://f1guide.site/sitemap-index.xml` ไม่มี `Disallow: /` | – |
| 8. favicon และไฟล์ที่ไม่ควรส่ง | ผ่าน | มี `favicon.ico`, `favicon.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `site.webmanifest`, `og/default.png` ไม่มี `F1logo.png` และ `models/main.glb` | – |
| รูปทุกรูปมี alt | ผ่าน | `/` 27 รูป, `/teams/` 22 รูป, `/tyres/` 5 รูป ไม่มีรูปที่ขาด `alt` | – |
| 18. ไม่มี `.map` | ผ่าน | 0 ไฟล์ | – |

## ตารางความปลอดภัย

| ข้อ | ผล | หลักฐาน | ไฟล์ที่ต้องแก้ |
|---|---|---|---|
| 9. ไม่มีโดเมนภายนอก นอกจากลิงก์ `<a>` | ผ่าน | ใน HTML ทุกหน้า (ไม่นับ `<a href>` และ JSON-LD) ไม่มี URL ภายนอก ไม่พบ CDN ทั้ง 7 โดเมนในเช็กลิสต์ ใน CSS ไม่มี `data:font` และไม่มี `data:image` ข้อสังเกต: `_astro/teamModal3d.*.js` มีข้อความ `https://en.wikipedia.org/...` เพราะ bundle ทั้ง `teams.json` เข้าไป แต่โค้ดไม่ได้ใช้ค่า `wiki` (สร้าง pill ด้วย `textContent` เท่านั้น) จึงไม่โหลดอะไรจากภายนอก ส่วน `sitemaps.org` และ `google.com` ใน sitemap เป็น XML namespace | ไม่บังคับ: ถ้าอยากลดขนาด JS ให้ `teamModal3d.ts` import เฉพาะฟิลด์ที่ใช้ |
| 10. ไม่มี `on*=` และ `style=` ใน HTML | ผ่าน | ทุกหน้า 0 จุด และไม่มีแท็ก `<style>` | – |
| 10–11. CSP meta (แผน A) | ผ่าน | ทุกหน้ามี `<meta http-equiv="content-security-policy">` อยู่ก่อน script/stylesheet ตัวแรก ค่าเหมือนกันทุกหน้า (ต่างแค่ hash) `img-src` และ `connect-src` มี `blob:` ไม่มี `unsafe-inline`/`unsafe-eval` สคริปต์ inline ทุกตัวมี hash ตรงกับใน `script-src` (คำนวณ SHA-256 ซ้ำเองแล้ว) `style-src 'self'` และไม่มี style inline | – |
| CSP meta กับ header ใน `vercel.json` ไม่ขัดกัน | ผ่าน | header มีแค่ `frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests` ไม่มี `default-src`, `script-src` หรือ `style-src` สามค่าที่ซ้ำกับ meta (`object-src`, `base-uri`, `form-action`) มีค่าเท่ากัน จึงไม่บล็อกสิ่งที่ meta อนุญาต | – |
| 12. `innerHTML`/`eval` ใน `src/` | ผ่าน | ค้น `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval(`, `new Function(`, `on*=` และ `style=` ใน `src/` ไม่เจอ (เจอคำว่า innerHTML เฉพาะในคอมเมนต์ `src/scripts/teamModal3d.ts:321`) `set:html` มีจุดเดียวที่ `src/components/Seo.astro:68` สำหรับ JSON-LD ตามสเปก ไม่มี `setAttribute('style')` หรือ `cssText` | – |
| 13. `target="_blank"` มี `rel` | ผ่าน | 22 ลิงก์ในหน้า `/teams/` มี `rel="noopener noreferrer"` ครบ (`src/components/TeamCard.astro:41`) | – |
| 14. เลขบัญชีใน `dist/` | **ตามที่คาดไว้: พบ** | ค้นด้วย regex รูปแบบเลขบัญชีในข้อ S6 ในไฟล์ HTML: พบ 1 จุดในข้อความที่มองเห็นได้ของ `index.html` (หน้าแรก) ทั้งสอง build มาจาก `src/components/Donate.astro` บรรทัด 62 หน้าอื่นไม่พบ ไม่คัดลอกเลขหรือชื่อไว้ในรายงานนี้ ยังไม่มี `public/img/donate/`: **รอไฟล์ QR จากผู้ใช้** | `src/components/Donate.astro` เมื่อได้ไฟล์ QR แล้ว (งานของ `f1-frontend-dev`) |
| 15. `vercel.json` ใช้กับ Vercel ได้ | ผ่าน | parse ได้ ตรวจ key กับ schema ทางการ (`https://openapi.vercel.sh/vercel.json`) แล้ว: ไม่มี key ที่ schema ไม่รู้จัก (schema ตั้ง `additionalProperties: false`), `redirects[]` ใช้ `source/has/destination/statusCode`, `has` แบบ host รับ object `{ "suf": ".vercel.app" }` ได้ redirect www → `https://f1guide.site/:path*` เป็น **301** ยังไม่มี redirect จาก vercel.app (ถูกต้องตามระยะที่ 1) cache `public, max-age=31536000, immutable` สำหรับ `/_astro/(.*)` และ `/models/(.*)` มี `X-Robots-Tag: noindex` เฉพาะ host ที่ลงท้าย `.vercel.app` | ดูข้อสังเกตด้านล่าง |
| 16. `npm audit --audit-level=high` | ผ่าน | exit 0 ไม่มี high/critical `--omit=dev` ก็ exit 0 มี **moderate 4 รายการ** (`css-what` → `css-select` → `svgo` → `astro`) เป็นโค้ดที่ทำงานตอน build ไม่ได้ส่งไปให้ผู้ชม `npm audit fix --force` จะลด astro ไปเป็น 5.x **ห้ามทำ** ให้รอ astro ออกแพตช์ | – |
| 17. `.gitignore` และ `.env` | ผ่าน | `.gitignore` บรรทัด 9 `.env*` ครอบ `.env`, `.env.local` และ `.env.production` (ตรวจด้วย `git check-ignore`) มี `node_modules/`, `dist/`, `.astro/` และ `.vercel/` ไม่มีไฟล์ `.env*` ใน working tree, `git ls-files` และประวัติ git | – |
| 17. `.github/dependabot.yml` | **ไม่ผ่าน** | ไม่มีโฟลเดอร์ `.github/` | สร้าง `.github/dependabot.yml` ตามข้อ S5 |
| ความลับในโค้ด | ผ่าน | ค้นรูปแบบ AWS key, GitHub token, `sk-`, Slack token, Google API key, private key และ `api_key/secret/password/token = "..."` ในทุกไฟล์ (ไม่รวม `node_modules`, `dist`, `.git`) ไม่เจอ | – |
| 19. header, redirect และ cache จริง | **ตรวจไม่ได้** | ต้องตรวจหลัง deploy ด้วย `curl -I` (ด้านล่าง) | – |
| CSP violation ตอนรัน 3D | **ตรวจไม่ได้** | การตรวจนี้อ่านไฟล์อย่างเดียว ไม่ได้เปิดเบราว์เซอร์ ให้ QA เปิด `npm run preview` แล้วดู console ตอนเปิดรถ 3D, ฉากลม และหน้าต่าง 3D ของทุกทีม ว่าไม่มี "Refused to ..." | – |

## ข้อสังเกต (ไม่ทำให้ไม่ผ่าน)

- **`/models/` ตั้ง `immutable` 1 ปี แต่ชื่อไฟล์ไม่มี hash** ถ้าวันหลังแทนไฟล์ `.glb` ด้วยชื่อเดิม คนที่เคยเข้าเว็บจะได้ไฟล์เก่าไปจนครบ 1 ปี ถ้าจะเปลี่ยนโมเดล ให้เปลี่ยนชื่อไฟล์ (เช่น `ferrari2026-v2.glb`) แล้วแก้ path ในโค้ด
- `dist/` ทั้งหมดมีขนาดประมาณ 250 MB เกือบทั้งหมดเป็นไฟล์ `.glb` 11 ไฟล์ (19–41 MB ต่อไฟล์) ไม่เกี่ยวกับความปลอดภัย แต่กระทบเวลาโหลดของหน้าต่าง 3D บนมือถือ (ดูข้อ 1.6)
- ค่า `"value": "www.f1guide.site"` ใน `has` เป็น regex จุดจึงตรงกับตัวอักษรใดก็ได้ ไม่มีผลในทางปฏิบัติเพราะ Vercel ส่งเฉพาะโดเมนที่ผูกกับโปรเจกต์เข้ามา ไม่ต้องแก้
- `/` มี FAQPage ปัจจุบัน Google แสดง rich result ของ FAQ เฉพาะเว็บหน่วยงานรัฐและเว็บสุขภาพที่มีชื่อเสียง จึงอาจไม่เห็นผลบนหน้าค้นหา แต่ไม่ผิดแนวทาง เพราะคำถามและคำตอบมีอยู่ในหน้าจริง

## สิ่งที่ผู้ใช้ต้องทำหลัง deploy

1. **Vercel env:** Settings > Environment Variables เพิ่ม `SITE_URL` = `https://f1guide.site` เลือก**เฉพาะ Production** (ไม่ต้องตั้งสำหรับ Preview และ Development) แล้ว Redeploy production `VERCEL_ENV` Vercel ตั้งให้เอง ไม่ต้องเพิ่ม
2. **DNS และโดเมน:** Settings > Domains เพิ่ม `f1guide.site` และ `www.f1guide.site` ตั้ง DNS ที่ผู้ให้บริการโดเมนตามค่าที่ Vercel แสดง รอจนขึ้น Valid Configuration ทั้งสองโดเมน ให้ www ชี้ไป Production โดยไม่ตั้ง redirect ในหน้า Domains (กฎ 301 อยู่ใน `vercel.json` แล้ว)
3. **หลังโดเมนจริงเปิดได้แล้วเท่านั้น:** ให้ `f1-frontend-dev` เพิ่มกฎ redirect จาก `furmula-hkpt.vercel.app` ไปโดเมนจริงแบบ 301 (ระยะที่ 2 ในข้อ S3) ถ้าเพิ่มก่อน เว็บจะเปิดไม่ได้
4. **Search Console:** เพิ่ม property แบบ Domain `f1guide.site` ยืนยันด้วย TXT record ใน DNS แล้วส่ง `https://f1guide.site/sitemap-index.xml` ในเมนู Sitemaps ใช้ URL Inspection ตรวจหน้าแรกว่า "URL is on Google" หรือ "can be indexed" (ข้อ 1.7)
5. **ไฟล์ QR:** ส่งรูป QR พร้อมเพย์ที่ได้จากแอปธนาคาร (ห้ามสร้าง QR เอง) ให้ `f1-frontend-dev` วางที่ `public/img/donate/promptpay-qr.png` แล้วลบเลขบัญชีออกจาก `src/components/Donate.astro` หลังจากนั้นให้ตรวจข้อ 14 ซ้ำ **เลขบัญชียังอยู่ในประวัติ git และ repo บน GitHub** การลบออกจากประวัติต้องเขียนประวัติใหม่และ force push เป็นการตัดสินใจของคุณ
6. **ตรวจ header ด้วย `curl -I` 3 คำสั่ง:**
   ```bash
   # 1) security headers ของหน้า HTML: ต้องเห็น content-security-policy (frame-ancestors ...), strict-transport-security,
   #    x-content-type-options, x-frame-options, referrer-policy, permissions-policy, cross-origin-opener-policy
   #    และต้อง "ไม่มี" x-robots-tag บนโดเมนจริง
   curl -sI https://f1guide.site/

   # 2) www -> โดเมนหลักแบบ 301: ต้องเห็น HTTP/2 301 และ location: https://f1guide.site/flags/
   curl -sI https://www.f1guide.site/flags/

   # 3) cache ของโมเดล 3D: ต้องเห็น cache-control: public, max-age=31536000, immutable
   #    (ไฟล์ใน /_astro/ ต้องได้ค่าเดียวกัน ดูชื่อไฟล์จริงจาก source ของหน้า)
   curl -sI https://f1guide.site/models/ferrari2026.glb
   ```
   เพิ่มเติม: `curl -sI https://furmula-hkpt.vercel.app/` ต้องเห็น `x-robots-tag: noindex` จนกว่าจะเพิ่ม redirect ในข้อ 3
7. **งานที่เหลือของ `f1-frontend-dev`:** ตัด description ของ `/rules-2026/` ให้ไม่เกิน 155 ตัวอักษร และสร้าง `.github/dependabot.yml`
