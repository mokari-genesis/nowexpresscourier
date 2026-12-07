import { createBrowserRouter, Navigate } from 'react-router-dom'

import { ROUTES } from '@/app/config/routes'
import { AppShell } from '@/app/layout/AppShell'
import { ErrorBoundaryFallback } from '@/app/layout/ErrorBoundaryFallback'
import { NotFoundPage } from '@/app/layout/NotFoundPage'

import { LoginPage } from '@/features/auth/pages/LoginPage'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import { ExampleDetailPage } from '@/features/example/pages/ExampleDetailPage'
import { ExampleListPage } from '@/features/example/pages/ExampleListPage'
import { OpportunityCreatePage } from '@/features/pipeline/pages/OpportunityCreatePage'
import { OpportunityDetailPage } from '@/features/pipeline/pages/OpportunityDetailPage'
import { PipelineBoardPage } from '@/features/pipeline/pages/PipelineBoardPage'
import { TicketCreatePage } from '@/features/tickets/pages/TicketCreatePage'
import { TicketDetailPage } from '@/features/tickets/pages/TicketDetailPage'
import { TicketsListPage } from '@/features/tickets/pages/TicketsListPage'

import { ProtectedRoute } from './ProtectedRoute'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to={ROUTES.login} replace />,
  },
  {
    path: ROUTES.login,
    element: <LoginPage />,
  },
  {
    path: ROUTES.app,
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    errorElement: <ErrorBoundaryFallback />,
    children: [
      { index: true, element: <Navigate to={ROUTES.dashboard} replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'tickets', element: <TicketsListPage /> },
      { path: 'tickets/new', element: <TicketCreatePage /> },
      { path: 'tickets/:id', element: <TicketDetailPage /> },
      { path: 'pipeline', element: <PipelineBoardPage /> },
      { path: 'pipeline/new', element: <OpportunityCreatePage /> },
      { path: 'pipeline/:id', element: <OpportunityDetailPage /> },
      { path: 'example', element: <ExampleListPage /> },
      { path: 'example/:id', element: <ExampleDetailPage /> },
    ],
  },
  {
    path: ROUTES.notFound,
    element: <NotFoundPage />,
  },
])
