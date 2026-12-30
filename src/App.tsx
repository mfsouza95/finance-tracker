import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { AppLayout } from '@/app/AppLayout'
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage'
import { SignInPage } from '@/features/auth/SignInPage'
import { UserIdContext, useSession } from '@/features/auth/useSession'
import { Dashboard } from '@/features/dashboard/Dashboard'
import { BanksPage } from '@/features/funds/BanksPage'
import { PiggyPage } from '@/features/funds/PiggyPage'
import { HistoryPage } from '@/features/history/HistoryPage'
import { MetricsPage } from '@/features/metrics/MetricsPage'
import { SelectedMonthProvider } from '@/features/months/SelectedMonthProvider'

export default function App() {
  const { session, loading, recovery, clearRecovery } = useSession()

  if (loading) {
    return <p className="text-muted-foreground p-6">Carregando…</p>
  }
  if (recovery) {
    return <ResetPasswordPage onDone={clearRecovery} />
  }
  if (!session) {
    return <SignInPage />
  }
  return (
    <UserIdContext.Provider value={session.user.id}>
      <BrowserRouter>
        <SelectedMonthProvider>
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="metricas" element={<MetricsPage />} />
              <Route path="historico" element={<HistoryPage />} />
              <Route path="reservas" element={<BanksPage />} />
              <Route path="cofrinhos" element={<PiggyPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </SelectedMonthProvider>
      </BrowserRouter>
    </UserIdContext.Provider>
  )
}
