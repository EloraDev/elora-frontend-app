import { createFileRoute } from '@tanstack/react-router'
import { PatientFeedPage } from '../../../../features/feed/pages/PatientFeedPage'

export const Route = createFileRoute('/(dashboard)/dashboard/feed/')({
  component: () => <PatientFeedPage />,
})
