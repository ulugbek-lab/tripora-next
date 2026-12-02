# Tripora — Frontend

Tripora is a full-stack travel-oriented portfolio application. This repository contains the Next.js client and connects to a separate NestJS GraphQL backend.

[Backend repository](https://github.com/ulugbek-lab/tripora/tree/modification) · [Developer portfolio](https://chris-portfolio-iota.vercel.app)

## Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 14, React 18 |
| Language | TypeScript |
| API integration | Apollo Client, GraphQL, Axios |
| UI | Material UI, Emotion, Sass |
| Localization tooling | next-i18next |
| Analytics dependency | PostHog |

The backend provides member accounts, travel-package discovery and management, favorites, articles, comments, likes, views, follows and persisted private messaging with WebSocket events, AI itinerary generation and Cloudinary package image uploads. See the backend documentation for domain modules, authentication and implementation references.

## System architecture

```mermaid
flowchart LR
    Browser["React / Next.js UI"] -->|GraphQL| API["NestJS / Apollo API"]
    Browser <-->|WebSocket| WS["NestJS WebSocket gateway"]
    API --> DB[("MongoDB")]
```

## Local setup

First configure and start the [Tripora backend](https://github.com/ulugbek-lab/tripora/tree/modification). Its default API port is 3009.

```bash
git clone https://github.com/ulugbek-lab/tripora-next.git
cd tripora-next
git checkout modification
npm install
```

Create a local `.env.local` file with values appropriate for your backend. The variables below are exposed through the Next.js configuration; do not put secrets in them.

```dotenv
REACT_APP_API_URL=http://localhost:3009
REACT_APP_API_GRAPHQL_URL=http://localhost:3009/graphql
REACT_APP_API_WS=ws://localhost:3009
```

```bash
npm run dev
```

The development script uses port **3001**. Open http://localhost:3001.

## Build and lint

```bash
npm run build
npm run lint
```

These scripts are defined in package.json. Their current pass status has not been established by this documentation update. The frontend does not currently define a dedicated automated test script in package.json.

## Project scope

This repository retains the legacy package name `nestar-next`. The frontend and backend are separate repositories and must be configured together for live API functionality. A frontend-only deployment does not provide the backend or database.

The current dependency versions are retained; compatibility and security review should precede framework upgrades.
