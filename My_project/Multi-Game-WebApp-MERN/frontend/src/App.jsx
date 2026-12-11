import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

const Home = lazy(() => import('./pages/Home'));
const Games = lazy(() => import('./pages/Games'));
const TicTacToe = lazy(() => import('./pages/games/TicTacToe'));
const ChessGame = lazy(() => import('./pages/games/ChessGame'));
const PlayGame = lazy(() => import('./pages/games/PlayGame'));
const Reviews = lazy(() => import('./pages/Reviews'));
const News = lazy(() => import('./pages/News'));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));
const Contact = lazy(() => import('./pages/Contact'));
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const DeveloperRegister = lazy(() => import('./pages/auth/DeveloperRegister'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const UserDashboard = lazy(() => import('./pages/dashboards/UserDashboard'));
const DeveloperDashboard = lazy(() => import('./pages/dashboards/DeveloperDashboard'));
const SubmitGame = lazy(() => import('./pages/dashboards/SubmitGame'));
const AdminDashboard = lazy(() => import('./pages/dashboards/AdminDashboard'));
const AdminGames = lazy(() => import('./pages/dashboards/AdminGames'));
const AdminRequests = lazy(() => import('./pages/dashboards/AdminRequests'));
const AdminUsers = lazy(() => import('./pages/dashboards/AdminUsers'));
const AdminReviews = lazy(() => import('./pages/dashboards/AdminReviews'));

const PageLoader = () => (
  <div
    style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0d051b 0%, #240c45 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#fff',
      gap: '14px',
    }}
  >
    <div className="eg-spinner" />
    <div style={{ fontSize: '13px', letterSpacing: '2px', color: '#c4b5fd', fontWeight: 700 }}>
      LOADING ENDGAME...
    </div>
  </div>
);

function App() {
  return (
    <Router>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/games" element={<Games />} />
          <Route path="/tictactoe" element={<TicTacToe />} />
          <Route path="/games/tic-tac-toe" element={<TicTacToe />} />
          <Route path="/chess" element={<ChessGame />} />
          <Route path="/games/chess" element={<ChessGame />} />
          <Route path="/play/:id" element={<PlayGame />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/news" element={<News />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/developer/register" element={<DeveloperRegister />} />
          <Route path="/user/dashboard" element={<UserDashboard />} />

          <Route path="/developer/dashboard" element={<DeveloperDashboard />} />
          <Route path="/developer/submit-game" element={<SubmitGame />} />

          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/games" element={<AdminGames />} />
          <Route path="/admin/requests" element={<AdminRequests />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/reviews" element={<AdminReviews />} />
        </Routes>
      </Suspense>
    </Router>
  );
}

export default App;
