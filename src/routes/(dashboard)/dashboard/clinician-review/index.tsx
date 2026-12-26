import { createFileRoute } from '@tanstack/react-router'
import { ClinicianAdvisoryPanel } from '../../../../features/clinical/components/ClinicianAdvisoryPanel'

export const Route = createFileRoute('/(dashboard)/dashboard/clinician-review/')({
  component: () => <ClinicianAdvisoryPanel />,
})
