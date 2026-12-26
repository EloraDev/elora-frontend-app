import { createFileRoute } from '@tanstack/react-router'
import { B2BConnectPage } from '../../../../features/b2b/pages/B2BConnectPage'

export const Route = createFileRoute('/(dashboard)/dashboard/b2b-connect/')({
  component: () => <B2BConnectPage />,
})
