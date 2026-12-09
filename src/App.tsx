import { Component, lazy, Suspense, type ErrorInfo, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ErrorState, LoadingState } from './components/UI';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const DSA = lazy(() => import('./pages/DSA'));
const Companies = lazy(() => import('./pages/Companies'));
const CompanyDetail = lazy(() => import('./pages/CompanyDetail'));
const MockTests = lazy(() => import('./pages/MockTests'));
const QuizRunner = lazy(() => import('./pages/QuizRunner'));
const QuizResult = lazy(() => import('./pages/QuizResult'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Planner = lazy(() => import('./pages/Planner'));
const Experiences = lazy(() => import('./pages/Experiences'));
const Resume = lazy(() => import('./pages/Resume'));
const Settings = lazy(() => import('./pages/Settings'));
const Constellation = lazy(() => import('./pages/Constellation'));
const DesignSystem = lazy(() => import('./pages/DesignSystem'));
const Simulator = lazy(() => import('./pages/Simulator'));
const NotFound = lazy(() => import('./pages/NotFound'));

class RouteErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('A Prepboard route failed to render.', error, info);
  }
  render() {
    return this.state.failed ? <ErrorState /> : this.props.children;
  }
}

export default function App() {
  return (
    <RouteErrorBoundary>
      <Suspense fallback={<LoadingState />}>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Dashboard />} />
            <Route path="dsa" element={<DSA />} />
            <Route path="companies" element={<Companies />} />
            <Route path="companies/:companyId" element={<CompanyDetail />} />
            <Route path="mock-tests" element={<MockTests />} />
            <Route path="mock-tests/:quizId" element={<QuizRunner />} />
            <Route path="mock-tests/:quizId/results/:attemptId" element={<QuizResult />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="planner" element={<Planner />} />
            <Route path="experiences" element={<Experiences />} />
            <Route path="resume" element={<Resume />} />
            <Route path="settings" element={<Settings />} />
            <Route path="constellation" element={<Constellation />} />
            <Route path="design-system" element={<DesignSystem />} />
            <Route path="simulator" element={<Simulator />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </RouteErrorBoundary>
  );
}
