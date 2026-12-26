import { createFileRoute, Outlet } from '@tanstack/react-router'

export const Route = createFileRoute('/(dashboard)/dashboard/clinician-review')({
  component: () => <Outlet />,
})
