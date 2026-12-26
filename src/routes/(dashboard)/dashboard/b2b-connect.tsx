import { createFileRoute, Outlet } from '@tanstack/react-router'

export const Route = createFileRoute('/(dashboard)/dashboard/b2b-connect')({
  component: () => <Outlet />,
})
