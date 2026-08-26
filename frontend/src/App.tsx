import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardLayout } from './components/DashboardLayout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { ProjectDetailsPage } from './pages/ProjectDetailsPage';
import { CodeSearchPage } from './pages/CodeSearchPage';
import { KnowledgeGraphPage } from './pages/KnowledgeGraphPage';
import { AIChatPage } from './pages/AIChatPage';
import { CopilotPage } from './pages/CopilotPage';
import { RepositoryHealthPage } from './pages/RepositoryHealthPage';
import { HistoryPage } from './pages/HistoryPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1
    }
  }
});

const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Marketing & Auth Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected Console Console Area */}
            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/projects/:projectId" element={<ProjectDetailsPage />} />
              <Route path="/repositories/:repositoryId/search" element={<CodeSearchPage />} />
              <Route path="/repositories/:repositoryId/graph" element={<KnowledgeGraphPage />} />
              <Route path="/repositories/:repositoryId/chat" element={<AIChatPage />} />
              <Route path="/repositories/:repositoryId/health" element={<RepositoryHealthPage />} />
              <Route path="/copilot" element={<CopilotPage />} />
              <Route path="/history" element={<HistoryPage />} />
            </Route>

            {/* Fallback Catch-all Route */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
