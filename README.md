# 💬 ChatSphere

A real-time messaging application with private (one-to-one) chat and group chat support. Built with React + TypeScript + Tailwind CSS on the frontend and Node.js + Express + MongoDB + Socket.IO on the backend.

![ChatSphere](https://img.shields.io/badge/status-complete-brightgreen)
![React](https://img.shields.io/badge/React-18-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![Node.js](https://img.shields.io/badge/Node.js-20-green)
![MongoDB](https://img.shields.io/badge/MongoDB-7-green)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-black)

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [API Endpoints](#-api-endpoints)
- [Socket Events](#-socket-events)
- [Project Structure](#-project-structure)
- [Screenshots](#-screenshots)
- [Roadmap](#-roadmap)
- [Contributing](#-contributing)
- [License](#-license)

---

## ✨ Features

### 🔐 Authentication
- User signup with email & password
- User login with session cookies
- JWT access token + refresh token flow
- Automatic token refresh on 401 (axios interceptor)
- Session expiry handling with global event
- Secure logout (clears cookies + disconnects socket)

### 👥 Friend Management
- Search users by email
- Add friends
- Remove friends
- Friends list with profile images and bio
- "Already friend" state detection

### 💬 One-to-One Chat
- Real-time messaging via Socket.IO
- Conversation history loading (paginated)
- Optimistic UI — message appears instantly, replaced on server ack
- Auto-scroll to latest message
- Duplicate message prevention (`clientTempId` + 10s fallback dedupe)
- Message timestamps
- Encrypted message storage (AES)
- Online/offline status indicator
- Unread badge support

### 👥 Group Chat
- Create group with name + image upload
- Discover groups (search by name, paginated)
- Join groups
- Group details with member list
- Real-time group messaging
- Group admin info
- Member avatars strip
- Optimistic UI + dedupe (same as private chat)
- Group connection status indicator

### 📱 Responsive UI
- Fully responsive — mobile, tablet, desktop
- Desktop: left navigation rail + friends sidebar + chat area
- Mobile: bottom navigation (Chats, Groups, Add Friend, Menu)
- Mobile menu sheet (Profile, Settings, Logout)
- Touch-friendly buttons and spacing
- Safe area handling (`100dvh`)

### ⚡ Real-Time Features
- Socket.IO with WebSocket + polling fallback
- Auto-reconnection with infinite attempts
- Room-based group messaging (`joinGroup` → `receiveGrpMessage`)
- User-room private messaging (`user:<userId>` → `receiveMessage`)
- `messageSent` ack for sender
- `messageError` handling
- `groupJoined` / `groupJoinError` events

### 🛡️ Security
- HTTP-only cookies for auth
- CORS with credentials
- Input validation on all socket events (ObjectId, message type, empty check)
- Group membership verification before sending
- Message encryption before DB storage
- Auth middleware on socket connection (`socket.data.userId`)

### 🎨 UI/UX
- Clean, modern design with consistent color palette
- Loading states (spinners, skeletons)
- Empty states (no friends, no groups, no messages)
- Error alerts (dismissible)
- Success notifications
- Smooth transitions and hover effects
- Custom scrollbars
- Icon-based navigation (lucide-react)

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|-----------|---------|
| **React 18** | UI framework |
| **TypeScript** | Type safety |
| **Vite** | Build tool |
| **Tailwind CSS** | Styling |
| **React Router v6** | Routing |
| **Socket.IO Client** | Real-time communication |
| **Axios** | HTTP client with interceptors |
| **lucide-react** | Icons |

### Backend
| Technology | Purpose |
|-----------|---------|
| **Node.js** | Runtime |
| **Express** | HTTP server |
| **TypeScript** | Type safety |
| **MongoDB** | Database |
| **Mongoose** | ODM |
| **Socket.IO** | Real-time server |
| **JWT** | Authentication |
| **bcrypt** | Password hashing |
| **Multer** | File uploads (group images) |
| **dotenv** | Environment config |

---

---

## 🚀 Getting Started

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)
- npm or yarn

### 1. Clone the repository

```bash
git clone https://github.com/yourusername/chatsphere.git
cd chatsphere
## 🏗️ Architecture

cd backend
npm install

PORT=5000
MONGO_URI=mongodb://localhost:27017/chatsphere
JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_refresh_secret
ENCRYPTION_KEY=your_32_char_encryption_key
CLIENT_URL=http://localhost:5173
NODE_ENV=development

npm run dev

frontend
cd frontend
npm install

npm run dev











