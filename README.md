# 🔔 NexusNotify

<div align="center">

### AI-powered notification intelligence

**Less noise. More signal. Better decisions.**

Built for the **HackerRank Orchestrate Hackathon**

[![HackerRank Orchestrate Hackathon](https://img.shields.io/badge/HackerRank-Orchestrate%20Hackathon-00EA64?style=for-the-badge&logo=hackerrank&logoColor=000)](https://www.hackerrank.com/)
[![Live Demo](https://img.shields.io/badge/Explore-Live%20Dashboard-6C47FF?style=for-the-badge&logo=vercel&logoColor=white)](https://nexus-notify-delta.vercel.app/)
[![API](https://img.shields.io/badge/API-Swagger%20Docs-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://nexusnotify.onrender.com/docs)

![Python](https://img.shields.io/badge/Python-3.12+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Groq](https://img.shields.io/badge/Groq-LLM-black?style=for-the-badge)
![Vercel](https://img.shields.io/badge/Vercel-Deployed-black?style=for-the-badge&logo=vercel)
![Render](https://img.shields.io/badge/Render-Backend-46E3B7?style=for-the-badge&logo=render)

</div>

---

> **The challenge:** make high-volume messaging easier to manage without burying the important or risky messages. NexusNotify combines notification classification, prioritization, phishing detection, and explainable decisions in one dashboard.

<div align="center">

| 🧭 CLASSIFY | 🎯 PRIORITIZE | 🛡️ PROTECT | 💡 EXPLAIN |
|:---:|:---:|:---:|:---:|
| Understand message intent | Surface what matters | Flag suspicious content | Show evidence behind decisions |

</div>

## 🚀 Try the live project

| Service | URL |
|----------|-----|
| Dashboard | [nexus-notify-delta.vercel.app](https://nexus-notify-delta.vercel.app/) |
| Backend API | [nexusnotify.onrender.com](https://nexusnotify.onrender.com) |
| Interactive API docs | [Swagger UI](https://nexusnotify.onrender.com/docs) |

---

## 🧠 How it works

NexusNotify analyzes message context and history, scores key signals, and produces an actionable decision. Related messages can be retrieved as evidence, and an LLM can review lower-confidence predictions.

```mermaid
flowchart LR
    A[Messages & history] --> B[Context builder]
    B --> C[Feature extraction]
    C --> D[Rule-based decision]
    D --> E[Evidence retrieval]
    E --> F[Optional LLM review]
    F --> G[Explainable prediction]
    G --> H[FastAPI]
    H --> I[React dashboard]
```

### 🏆 Hackathon build

This project was created for the **HackerRank Orchestrate Hackathon**: an end-to-end exploration of how AI and clear evidence can help people navigate noisy notification streams. The HackerRank badge above identifies the event inspiration; it does not imply a HackerRank endorsement.

## ✨ What it does

| Capability | What you get |
|---|---|
| Message understanding | Classifies notification type and extracts decision features |
| Actionable prioritization | Recommends actions such as notify, ignore, suppress, block, or summarize |
| Phishing and spam signals | Helps identify suspicious and low-value messages |
| Explainable results | Provides a reason, confidence score, and supporting evidence |
| Analytics dashboard | Explore metrics, predictions, charts, and message details |
| LLM review | Optional review for lower-confidence decisions |

---

## 🧰 Built with

| Frontend | Backend & AI |
|---|---|
| React 19, TypeScript, Vite | Python, FastAPI, Pydantic |
| Axios, Recharts, Tailwind CSS | Pandas, NumPy, scikit-learn |
| Vercel | Render, Groq / Ollama integrations |

---

# 📡 REST API

| Endpoint | Description |
|------------|-------------|
| `/messages/` | List notifications |
| `/prediction/{message_id}` | Predict notification |
| `/predictions/` | All predictions |
| `/metrics/` | Evaluation metrics |
| `/features/{message_id}` | Feature extraction |
| `/context/{message_id}` | Notification context |
| `/debug/message/{message_id}` | Debug endpoint |
| `/health` | Health check |

Swagger Documentation:

```
https://nexusnotify.onrender.com/docs
```

---

# 📂 Project Structure

```text
NexusNotify
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── config/
│   │   ├── evaluation/
│   │   ├── repositories/
│   │   ├── services/
│   │   ├── pipelines/
│   │   └── models/
│   │
│   ├── datasets/
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   └── types/
│   │
│   └── package.json
│
├── output.csv
└── README.md
```

---

# ⚙ Local Installation

## Clone Repository

```bash
git clone https://github.com/MAHANTHESHVINU/NexusNotify.git

cd NexusNotify
```

---

## Backend

```bash
cd backend

python -m venv .venv

.venv\Scripts\activate

pip install -r requirements.txt

uvicorn app.main:app --reload
```

Backend:

```
http://127.0.0.1:8000
```

Swagger:

```
http://127.0.0.1:8000/docs
```

---

## Frontend

```bash
cd frontend

npm install

npm run dev
```

Frontend:

```
http://localhost:5173
```

---

# 📊 Model and challenge output

The router fits separate TF-IDF + logistic regression classifiers for action and message type using the 30 labeled rows in `datasets/sample_messages.csv`. It also uses recipient-level open, reply, dismissal, and report behavior from `users.csv` and `message_events.csv`, and retrieves similar messages from each recipient's history as evidence. A small deterministic safety rule mutes messages that combine credential/payment requests with suspicious links or urgency.

The 110 incoming rows in `datasets/messages.csv` do not include ground-truth labels. For that reason, accuracy, precision, recall, and F1 are **not currently measurable**; classifier confidence is not an accuracy score. The 30 example labels are used for fitting and should not be reported as held-out evaluation.

Generate the challenge-format file from the repository root with:

```bash
cd backend
python run_pipeline.py
```

This writes `output.csv` with the required columns: `message_id,action,message_type,reason,confidence,evidence_message_ids`.

---


# 🚀 Deployment

## Frontend

▲ Vercel

## Backend

⚡ Render

## API Documentation

FastAPI Swagger UI

---

# 🔮 Future Enhancements

- 📱 Android Notification Integration
- 🔔 Real-Time Notification Monitoring
- ☁ PostgreSQL Database
- 👥 Multi-User Support
- 🔐 Authentication & Authorization
- 📈 Personalized Learning
- 🐳 Docker Deployment
- ☸ Kubernetes Support
- 📊 Advanced Analytics

---

# 👨‍💻 Author

**Vinumahanthesh G**

AI & Machine Learning Engineer

- 💼 LinkedIn: *https://www.linkedin.com/in/mahantheshvinu*
- 🐙 GitHub: *https://github.com/MAHANTHESHVINU*

---

# 📄 License

This project was developed for educational and hackathon purposes.

---

<div align="center">

### ⭐ If you found this project useful, consider giving it a star!

**Built with ❤️ using FastAPI, React, TypeScript & AI**

</div>
