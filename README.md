Here is a highly polished, professional, and visually appealing `README.md` ready to be pushed straight to your GitHub repository. It incorporates all the features, architecture decisions, and bare React Native setup instructions we've covered.

---

```markdown
# 🚀 VisionFlow

<div align="center">
  <img src="https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React Native" />
  <img src="https://img.shields.io/badge/n8n-FF6D5A?style=for-the-badge&logo=n8n&logoColor=white" alt="n8n" />
  <img src="https://img.shields.io/badge/Ollama_(Gemma_2B)-000000?style=for-the-badge&logo=ollama&logoColor=white" alt="Ollama" />
  <img src="https://img.shields.io/badge/Google_Classroom-0F9D58?style=for-the-badge&logo=google-classroom&logoColor=white" alt="Google Classroom" />
</div>

<br />

**VisionFlow** is an intelligent student productivity application that seamlessly blends solo academic assignments with collaborative team projects. Built with a bare React Native frontend and powered by local AI inference, it gamifies task management while providing deep, AI-driven insights into your workload.

## ✨ Core Features

### 🧠 AI-Powered Insights
* **Workload Estimation:** Analyzes assignment text and returns an estimated completion duration.
* **Smart Summarizer:** Extracts key requirements and deliverables from assignment PDFs into actionable bullet points.
* **Resource Recommender:** Contextually fetches the top 3 YouTube tutorial videos based on specific assignment requirements.

### 🎮 Gamification & Teamwork
* **XP & Streak System:** Gamified progression system that rewards on-time completions with Experience Points (XP). Missed deadlines automatically reset the user's streak.
* **Accountability Agent:** Automated email dispatch system that sends persistent reminders to teammates until their specific group tasks are marked as complete.
* **Schedule Critic (Roast Mode):** Delivers humorous, "tough-love" AI feedback analyzing the user's upcoming schedule to motivate better time management.

---

## 🏗 System Architecture

VisionFlow utilizes a strict **Layered Architecture** to guarantee separation of concerns and high performance:

1. **Presentation Layer:** Built with **Bare React Native** (no Expo) for maximum native control, smooth navigation, and optimized UI rendering.
2. **Logic Layer (Middleware):** **n8n workflows** act as the central nervous system, securely routing requests between the mobile client, external APIs, and local LLMs.
3. **Data Layer:** * **Local Storage:** Utilizes `AsyncStorage` as a lightning-fast NoSQL Key-Value cache for offline viewing and gamification state persistence. No centralized external database is required.
   * **AI Engine:** A locally hosted **Gemma 2 (2B)** model running via Ollama handles all complex natural language processing tasks.

### Tech Stack

| Category | Technologies Used |
| :--- | :--- |
| **Frontend** | Bare React Native, React Navigation, AsyncStorage |
| **Middleware** | n8n Workflow Automation, Webhooks |
| **AI / ML** | Ollama, Gemma 2 (2B Model), Custom Prompt Engineering |
| **External APIs** | Google OAuth 2.0, Google Classroom API, YouTube Data API v3 |

---

## 🚀 Getting Started

### Prerequisites

Because this is a bare React Native project, ensure your native development environment is fully configured:
* **Node.js** (v16+)
* **Ruby & CocoaPods** (For iOS compilation)
* **Xcode** (For iOS) & **Android Studio** (For Android)
* A running instance of **n8n** and **Ollama** exposed via a tunneling service (e.g., ngrok).

### Installation

**1. Clone the repository:**
```bash
git clone [https://github.com/abdulhannan/visionflow.git](https://github.com/abdulhannan/visionflow.git)
cd visionflow

```

**2. Install JavaScript dependencies:**

```bash
npm install

```

**3. Link Native Dependencies (Crucial):**

* **For iOS:**
```bash
cd ios && pod install && cd ..

```


* **For Android:**
Ensure the following line is at the bottom of your `android/app/build.gradle` to link the vector icons:
```gradle
apply from: "../../node_modules/react-native-vector-icons/fonts.gradle"

```



### Environment Configuration

VisionFlow communicates with a local n8n instance. Before compiling, you must point the app to your active ngrok tunnels.

Open `screens/DashboardScreen.js` and update the webhook URLs:

```javascript
// Sync Webhook
fetch("https://<YOUR-NGROK-URL>.ngrok-free.dev/webhook/sync-classroom", ...)

// Roast Webhook
fetch("https://<YOUR-NGROK-URL>.ngrok-free.dev/webhook/roast-me", ...)

```

---

## 📱 Compiling and Running

You will need two active terminal windows to run the application.

**1. Start the Metro Bundler:**

```bash
npm start

```

**2. Build the Native App:**
Open a second terminal and compile for your target platform:

```bash
# For Android (Emulator or USB Debugging)
npx react-native run-android

# For iOS (Mac required)
npx react-native run-ios

```

---


*Designed and developed by Abdul Hannan.*

```

```
