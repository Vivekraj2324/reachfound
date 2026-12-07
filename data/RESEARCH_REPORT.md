# ReachFound Indian Startup & Founder Research Report

**Research Date:** 2026-12-07  
**Datasets Produced:**
- [indian_startups.csv](indian_startups.csv)
- [indian_founders.csv](indian_founders.csv)

---

## 1. Summary Metrics

| Metric | Count |
| --- | --- |
| Total Startups Researched | 30 |
| Startups Verified (official site accessible & cross-checked) | 28 |
| Startups Pending Verification (blocked/inaccessible for automated check) | 2 |
| Total Founders Identified | 42 |
| Verified Direct LinkedIn URLs (from official company pages) | 13 |
| Verified Personal Founder Emails (from official company pages) | 1 (`pranay@signoz.io` on `https://signoz.io/about-us`) |
| General Company Contact Emails Observed (noted in `email_source`) | 15 startups |

---

## 2. Sector Coverage

- **AI / GenAI & Artificial Intelligence**: 9 (`Sarvam AI`, `Krutrim`, `Soket AI Labs`, `Neysa`, `Gnani.ai`, `Qure.ai`, `Mad Street Den`, `Arya.ai`, `Yellow.ai`)
- **SaaS**: 6 (`Freshworks`, `Chargebee`, `Darwinbox`, `Whatfix`, `Rocketlane`, `Sprinto`)
- **Developer Tools**: 6 (`Postman`, `Hasura`, `BrowserStack`, `Appsmith`, `SigNoz`, `Composio`)
- **Fintech**: 5 (`Razorpay`, `Zerodha`, `Groww`, `Juspay`, `Setu`)
- **Healthtech**: 3 (`Practo`, `Niramai`, `Tricog Health`)
- **E-commerce**: 1 (`Meesho`)

---

## 3. Blocked or Inaccessible Websites Observed

Automated verification strictly respected access boundaries (no CAPTCHA/bot bypasses, no LinkedIn scraping):
1. **Sprinto (`https://sprinto.com`)**: Returned HTTP `403`/bot protection across all 7 tested paths (`accessible=0, blocked=7`). Marked `Pending Verification`.
2. **Meesho (`https://www.meesho.com`)**: Returned HTTP `403` on root access. Marked `Pending Verification`.
3. **Zerodha (`https://zerodha.com`) & Yellow.ai (`https://yellow.ai`)**: Root pages accessible (`200 OK`), while several secondary subpaths returned `403`/blocks (`Zerodha blocked=4`, `Yellow.ai blocked=2`).
4. **Shiprocket (`https://www.shiprocket.in`)**: Timed out (`ConnectTimeout`) during automated verification and was excluded from the verified 30-startup batch.

---

## 4. Direct Official-Page Verification Highlights

- **Official-page Founder LinkedIn URLs (13)** were extracted directly from accessible company pages (no search-snippet guessing):
  - `Neysa`: Sharad Sanghi (`https://www.linkedin.com/in/sharadsanghi/`)
  - `Gnani.ai`: Ganesh Gopalan (`https://www.linkedin.com/in/ganesh-gopalan/`), Ananth Nagaraj (`https://www.linkedin.com/in/ananth-nagaraj-gnani/`)
  - `Arya.ai`: Deekshith Marla (`https://www.linkedin.com/in/deekshithmarla/`)
  - `Chargebee`: Krish Subramanian (`https://www.linkedin.com/in/krishs/`), Rajaraman Santhanam (`https://www.linkedin.com/in/rajaramansanthanam/`)
  - `Appsmith`: Abhishek Nayak (`https://www.linkedin.com/in/abhisheknayak/`), Arpit Mohan (`https://www.linkedin.com/in/arpitmohan/`), Nikhil Nandagopal (`https://www.linkedin.com/in/nikhil-nandagopal-05534241/`)
  - `Juspay`: Vimal Kumar (`https://www.linkedin.com/in/kumarvimal`), Sheetal Lalwani (`https://www.linkedin.com/in/sheetalchainraj/`)
  - `Niramai`: Geetha Manjunath (`https://www.linkedin.com/in/geetha-manjunath-82b8058`)
  - `Tricog Health`: Zainul Charbiwala (`https://www.linkedin.com/in/zainulcharbiwala/`)
- **Direct Personal Email Verified (1)**: `pranay@signoz.io` directly listed on `https://signoz.io/about-us`.
- **UI Placeholder Emails Filtered Out**: Placeholder strings found in site demos/templates (e.g., `arjun@company.com` on `sarvam.ai`, `name@company.com` on `gnani.ai`, `johndoe@juspay.io` on `juspay.in`, `billing@acme-pay.co` on `composio.dev`) were explicitly rejected.

---

## 5. Remaining Human Verification Tasks

1. Manually open `https://sprinto.com` and `https://www.meesho.com` in a normal browser to confirm founder details and current descriptions before switching them from `Pending Verification` to `Verified`.
2. For the 29 founders whose company websites did not publish direct LinkedIn URLs (`linkedin_url = Unavailable`), confirm their official public profiles manually rather than relying on search snippets.
3. For the 41 founders with `professional_email = Unavailable`, decide whether to use the documented general company contact address (e.g., `hello@neysa.ai`, `contact@darwinbox.com`, `build@hasura.io`) or a permitted verification provider.

