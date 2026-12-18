import './lib/polyfills';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './styles/index.css';
import Landing from './pages/Landing';
import TeacherPage from './pages/TeacherPage';
import StudentPage from './pages/StudentPage';
import RecapPage from './pages/RecapPage';
import { ErrorCard } from './components/Card';
import { ErrorBoundary } from './components/ErrorBoundary';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/join/:code" element={<Landing />} />
        <Route path="/teacher/:code" element={<TeacherPage />} />
        <Route path="/teacher/:code/recap" element={<RecapPage />} />
        <Route path="/student/:code" element={<StudentPage />} />
        <Route path="*" element={<ErrorCard title="Page introuvable" message="Ce lien ne mène nulle part. Revenez à l’accueil pour rejoindre ou lancer une session." />} />
      </Routes>
    </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
);
