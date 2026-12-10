# Mohamed Bouallagui — Portfolio

Personal portfolio of Mohamed Bouallagui, backend and full stack engineer in Doha, Qatar
(fintech, distributed systems, LLM integration).

**Live site:** https://hamarigo.github.io/portfolio/

- `index.html` — full portfolio: projects with live previews and demos, experience, skills, education, contact
- `index2.html` — short one-page version with project cards; demos open in pop-ups

## Projects shown

| Project | What it is | Demo |
| --- | --- | --- |
| AI Factory | Self-hosted LLM gateway, AI CRM and encrypted RAG knowledge base | Architecture diagram + in-browser router demo (private repo) |
| Cup & Go | Bilingual café ordering app (React Native) and website, Qatar | [Live app](https://cup-and-go-demo.vercel.app/app) · [Live website](https://cup-and-go-demo.vercel.app/) |
| Grocery Marketplace | Multi-vendor delivery platform (Fastify, Redis Streams, Stripe) | [Live](https://bakala-shop.vercel.app/) · [Code](https://github.com/HamaRigo/Grocery-marketplace) |
| Rigoo Marine | Bilingual marine-services platform, 12 Spring Boot services | [rigoomarine.com](https://rigoomarine.com) · [Code](https://github.com/HamaRigo/rigoo-marine) |
| OCR & fraud detection | Arab Tunisian Bank final-year project (Spring Cloud, Kafka, OCR) | In-browser demo · [Code](https://github.com/HamaRigo/realtime-fraud-pipeline) |
| Rashfa Cafe | Bilingual QR menu for a café in Doha | [Live](https://hamarigo.github.io/rashfa-cafe-restaurent-menu/) · [Code](https://github.com/HamaRigo/rashfa-cafe-restaurent-menu) |

## How it is built

Plain HTML, CSS and JavaScript — no framework, no build step.

```
index.html                 full portfolio
index2.html                short version
assets/site.css            shared design system (colour tokens, light and dark themes, components)
assets/site.js             theme switching, navigation, live-preview scaling, demos
assets/me.png              portrait
assets/ai-factory-architecture.png
```

- **Light and dark mode** follow the visitor's system setting on first visit; the choice is remembered across both pages.
  Switching uses a circular reveal (View Transitions API) with a colour fade as fallback, and respects reduced-motion settings.
- **Live previews** embed each project's real site at desktop size and scale it to fit the frame.
- **Demos** (request trace, AI router, document check) run entirely in the browser and simulate each system's rules; no backend is called.

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Deploy

GitHub Pages serves the `main` branch from the repository root. Every push to `main` updates the live site within a minute or two.

## Contact

mohamed.bouallagui001@gmail.com · [LinkedIn](https://linkedin.com/in/mohamed-bouallagui-mb) · [GitHub](https://github.com/HamaRigo)
