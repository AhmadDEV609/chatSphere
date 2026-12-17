
import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import Onboarding from "./pages/Onboarding";
import Signup from "./pages/auth/Signup";
import Login from "./pages/auth/Login";
import ChatDashboard from "./pages/chats/ChatDashboard";
import GroupsPage from "./pages/groups/GroupsPage";
import GroupChat from "./pages/groups/GroupChat";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Onboarding />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/chats" element={<ChatDashboard />} />

        <Route path="/groups" element={<GroupsPage />} />

        <Route
          path="/groups/:conversationId"
          element={<GroupChat />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
