import { useAuth } from "../../../providers/auth.provider";
import { useNavigate } from "@tanstack/react-router";
import {
  Upload,
  Calendar,
  Activity,
  Clock,
  CheckCircle2,
  ArrowRight,
  ClipboardList,
  Droplets,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { Button } from "../../../components/ui/button";
import {
  DashboardPanel,
  MetricCard,
  MiniMetric,
  ProgressRow,
  TreatmentRoutineCard,
} from "../../../components/dashboard";

export const DashboardHomePage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Mock data - replace with real data later
  const stats = {
    totalDiagnoses: 3,
    upcomingAppointments: 1,
    completedConsultations: 2,
    pendingReviews: 1,
  };

  const upcomingAppointment = {
    doctor: "Dr. Sarah Johnson",
    specialty: "Dermatologist",
    date: "Aug 2, 2026",
    time: "10:00 AM",
    type: "Video Consultation",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah",
  };

  const firstName = user?.first_name || "there";

  const recentActivity = [
    {
      id: 1,
      title: "AI Diagnosis Completed",
      description: "Possible acne vulgaris detected",
      time: "2 hours ago",
      icon: Activity,
      color: "text-[#E4B68A]",
      bgColor: "bg-[#E4B68A]/10",
    },
    {
      id: 2,
      title: "Consultation Booked",
      description: "Dr. Sarah Johnson - Dec 25",
      time: "1 day ago",
      icon: Calendar,
      color: "text-[#E4B68A]",
      bgColor: "bg-[#E4B68A]/10",
    },
    {
      id: 3,
      title: "Treatment Plan Updated",
      description: "New prescription added",
      time: "3 days ago",
      icon: CheckCircle2,
      color: "text-[#E4B68A]",
      bgColor: "bg-[#E4B68A]/10",
    },
  ];

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-5 md:space-y-6">
      <section className="overflow-hidden rounded-2xl border border-white/80 bg-white shadow-sm">
        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1fr_340px] lg:p-8">
          <div className="flex min-w-0 flex-col justify-between gap-6">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#3A9BA5]/10 px-3 py-1 text-xs font-semibold text-[#2A7B85]">
                <Sparkles className="h-3.5 w-3.5" />
                Care overview
              </div>
              <h1 className="max-w-2xl text-2xl font-bold leading-tight text-(--color-gray-darker) sm:text-3xl lg:text-4xl">
                Welcome back, {firstName}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-(--color-slate) md:text-base">
                Track your skin checks, treatment routines, and dermatologist
                visits from one calm workspace.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                onClick={() => navigate({ to: "/dashboard/scan" })}
                className="h-11 rounded-lg bg-[#3A9BA5] px-5 font-semibold text-white hover:bg-[#2A7B85]"
              >
                <Upload className="mr-2 h-4 w-4" />
                Upload Image
              </Button>
              <Button
                onClick={() => navigate({ to: "/dashboard/appointments" })}
                variant="outline"
                className="h-11 rounded-lg border-gray-300 bg-white px-5 text-(--color-gray-darker) hover:bg-gray-50"
              >
                <Calendar className="mr-2 h-4 w-4" />
                Book Visit
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-[#E4B68A]/40 bg-[#F8EFE8] p-5">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-(--color-brown)">
                  Next step
                </p>
                <h2 className="mt-1 text-lg font-bold text-(--color-gray-darker)">
                  Morning routine
                </h2>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white text-[#3A9BA5] shadow-sm">
                <Droplets className="h-5 w-5" />
              </div>
            </div>
            <div className="space-y-3">
              <ProgressRow label="Cleanser" value={100} />
              <ProgressRow label="Vitamin C Serum" value={65} />
              <ProgressRow label="Sunscreen SPF 50" value={35} />
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <MetricCard
          title="AI Diagnoses"
          value={stats.totalDiagnoses}
          icon={Activity}
          caption="+1 this week"
          iconClassName="bg-[#3A9BA5]/10 text-[#2A7B85]"
        />
        <MetricCard
          title="Upcoming"
          value={stats.upcomingAppointments}
          icon={Clock}
          caption="Next in 6 days"
          iconClassName="bg-[#E4B68A]/15 text-(--color-brown-dark)"
        />
        <MetricCard
          title="Completed"
          value={stats.completedConsultations}
          icon={CheckCircle2}
          caption="2 of 3 visits"
          iconClassName="bg-emerald-50 text-emerald-700"
        />
        <MetricCard
          title="Pending Review"
          value={stats.pendingReviews}
          icon={ClipboardList}
          caption="Awaiting notes"
          iconClassName="bg-blue-50 text-blue-700"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3 lg:gap-6">
        <div className="space-y-5 lg:col-span-2 lg:space-y-6">
          <DashboardPanel
            title="Upcoming Appointment"
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate({ to: "/dashboard/appointments" })}
                className="rounded-lg text-[#3A9BA5] hover:bg-[#3A9BA5]/10 hover:text-[#2A7B85]"
              >
                View All
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            }
          >
            <div className="grid gap-4 rounded-xl border border-[#3A9BA5]/10 bg-[#EFF8F9] p-4 sm:grid-cols-[auto_1fr_auto] sm:items-center">
              <div className="h-14 w-14 overflow-hidden rounded-full bg-white ring-4 ring-white">
                <img
                  src={upcomingAppointment.avatar}
                  alt={upcomingAppointment.doctor}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h3 className="mb-1 font-semibold text-(--color-gray-darker)">
                  {upcomingAppointment.doctor}
                </h3>
                <p className="mb-3 text-sm text-(--color-slate)">
                  {upcomingAppointment.specialty} •{" "}
                  {upcomingAppointment.type}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                  <div className="flex items-center gap-1.5 text-(--color-slate-dark)">
                    <Calendar className="h-4 w-4 text-[#3A9BA5]" />
                    <span>{upcomingAppointment.date}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-(--color-slate-dark)">
                    <Clock className="h-4 w-4 text-[#3A9BA5]" />
                    <span>{upcomingAppointment.time}</span>
                  </div>
                </div>
              </div>
              <Button
                size="sm"
                className="h-10 rounded-lg bg-(--color-gray-darker) px-4 text-white hover:bg-(--color-slate-darker)"
              >
                Join Call
              </Button>
            </div>
          </DashboardPanel>

          <DashboardPanel
            title="Active Treatment Plan"
            action={
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                On track
              </span>
            }
          >
            <div className="grid gap-3 md:grid-cols-2">
              <TreatmentRoutineCard
                title="Morning Routine"
                items={["Cleanser", "Vitamin C Serum", "Sunscreen SPF 50"]}
                time="8:00 AM"
                icon={ShieldCheck}
              />
              <TreatmentRoutineCard
                title="Evening Routine"
                items={["Cleanser", "Tretinoin 0.05%", "Moisturizer"]}
                time="10:00 PM"
                icon={Droplets}
              />
            </div>
          </DashboardPanel>
        </div>

        <div className="space-y-5 lg:space-y-6">
          <DashboardPanel
            title="Care Snapshot"
            action={
              <Stethoscope className="h-5 w-5 text-[#3A9BA5]" />
            }
          >
            <div className="space-y-4">
              <div className="rounded-xl bg-(--color-gray-darker) p-4 text-white">
                <p className="text-sm text-white/70">Latest AI assessment</p>
                <p className="mt-2 text-xl font-bold">Low urgency</p>
                <p className="mt-2 text-sm leading-5 text-white/70">
                  Continue routine and review changes at your next visit.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <MiniMetric label="Adherence" value="82%" />
                <MiniMetric label="Skin log" value="5 days" />
              </div>
            </div>
          </DashboardPanel>

          <DashboardPanel title="Recent Activity">
            <div className="space-y-1">
              {recentActivity.map((activity) => {
                const Icon = activity.icon;
                return (
                  <div
                    key={activity.id}
                    className="flex gap-3 rounded-xl p-3 transition-colors hover:bg-gray-50"
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${activity.bgColor}`}
                    >
                      <Icon className={`h-5 w-5 ${activity.color}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="mb-1 text-sm font-medium text-(--color-gray-darker)">
                        {activity.title}
                      </p>
                      <p className="mb-1 text-xs text-(--color-slate)">
                        {activity.description}
                      </p>
                      <p className="text-xs text-(--color-gray-blue)">
                        {activity.time}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </DashboardPanel>
        </div>
      </div>
    </div>
  );
};
