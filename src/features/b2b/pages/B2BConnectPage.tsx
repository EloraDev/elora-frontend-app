import { useState } from "react";
import {
  Activity,
  Building2,
  CheckCircle2,
  Cloud,
  Database,
  Lock,
  Network,
  Server,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { Button } from "../../../components/ui/button";
import config from "../../../lib/config";

type DeploymentMode = "standalone" | "cloud_fhir" | "lan_connector";
type AdapterType = "FHIR_R4" | "OPENMRS" | "CUSTOM_REST" | "HL7_V2" | "LEGACY_SQL";

const ADAPTERS: Array<{
  id: AdapterType;
  label: string;
  subtitle: string;
  priority: string;
  details: string;
}> = [
  {
    id: "FHIR_R4",
    label: "FHIR R4",
    subtitle: "FHIR REST + SMART / OAuth",
    priority: "Preferred #1",
    details: "Maps Patient, Encounter, Observation, and DiagnosticReport into Elora canonical events.",
  },
  {
    id: "OPENMRS",
    label: "OpenMRS",
    subtitle: "REST or FHIR2 module",
    priority: "Preferred #2",
    details: "Supports Bahmni and OpenMRS 2.x/3.x outpatient dermatology clinics with incremental cursor sync.",
  },
  {
    id: "CUSTOM_REST",
    label: "Custom REST API",
    subtitle: "Vendor contract & mappings",
    priority: "Preferred #3",
    details: "JSON webhook/polling bridge with signed HMAC headers and idempotent event keys.",
  },
  {
    id: "HL7_V2",
    label: "HL7 v2",
    subtitle: "ADT / ORU / ORM messages",
    priority: "Supported #4",
    details: "Parses MLLP/file drops inside the hospital LAN without exposing hospital ports publicly.",
  },
  {
    id: "LEGACY_SQL",
    label: "Legacy SQL Bridge",
    subtitle: "Controlled read-only view",
    priority: "Fallback #5",
    details: "Reads from a hospital-approved SQL view with strict field allow-listing and audit logs.",
  },
];

const RECENT_SYNC_EVENTS = [
  {
    id: "evt-9041",
    type: "encounter.synced",
    adapter: "FHIR R4",
    status: "Delivered",
    latency: "142 ms",
    timestamp: "2 mins ago",
  },
  {
    id: "evt-9040",
    type: "patient.identity.linked",
    adapter: "FHIR R4",
    status: "Verified",
    latency: "98 ms",
    timestamp: "11 mins ago",
  },
  {
    id: "evt-9039",
    type: "consent.gate_g3.recorded",
    adapter: "Elora Cloud",
    status: "Audited",
    latency: "46 ms",
    timestamp: "24 mins ago",
  },
  {
    id: "evt-9038",
    type: "clinical.label.tier_p",
    adapter: "Elora Cloud",
    status: "Verified",
    latency: "61 ms",
    timestamp: "41 mins ago",
  },
];

export const B2BConnectPage = () => {
  const [deploymentMode, setDeploymentMode] = useState<DeploymentMode>("lan_connector");
  const [selectedAdapter, setSelectedAdapter] = useState<AdapterType>("FHIR_R4");
  const [connectionTested, setConnectionTested] = useState(false);

  const activeAdapter = ADAPTERS.find((item) => item.id === selectedAdapter) ?? ADAPTERS[0];

  return (
    <div className="w-full max-w-[1320px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E0F7F4] px-3 py-1 text-xs font-semibold text-[#0D9488] mb-2">
            <Building2 className="h-3.5 w-3.5" />
            B2B Facility Admin · EMR & Elora Connect
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#2A1810]">
            Hospital Integration & Elora Connect
          </h1>
          <p className="text-sm text-[#6B5A4E] mt-1">
            Clinicians always use the Elora Web PWA. Elora Connect is optional Go LAN
            infrastructure for hospitals requiring local EMR synchronization.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[#0D9488]/30 bg-[#E0F7F4]/60 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#0D9488]" />
          <div className="text-xs">
            <p className="font-bold text-[#0F766E]">Environment: {config.appEnv.toUpperCase()}</p>
            <p className="text-[#4B6B68]">Outbound encrypted channel · Zero inbound LAN ports</p>
          </div>
        </div>
      </div>

      {/* Top Runtime Metrics */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#6B5A4E]">
            <span>Elora Connect Runtime</span>
            <Server className="h-4 w-4 text-[#0D9488]" />
          </div>
          <p className="text-xl font-bold text-[#0D9488]">Online · Go 1.22</p>
          <p className="text-xs text-[#6B5A4E]">SQLite/JSONL checkpointing + exponential backoff</p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#6B5A4E]">
            <span>Normalization Boundary</span>
            <ShieldCheck className="h-4 w-4 text-[#4B2B1A]" />
          </div>
          <p className="text-xl font-bold text-[#2A1810]">Gate G3 + Idempotent</p>
          <p className="text-xs text-[#6B5A4E]">Identity, consent & deduplication verified before cloud ingest</p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#6B5A4E]">
            <span>Skin-AI Serving Mode</span>
            <Activity className="h-4 w-4 text-[#0D9488]" />
          </div>
          <p className="text-xl font-bold text-[#2A1810]">Clinician Advisory</p>
          <p className="text-xs text-[#6B5A4E]">Tier R shadow benchmark · AI_ADVISORY only</p>
        </div>
      </div>

      {/* Deployment Setup Selector */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-[#2A1810]">1. Facility Deployment Topology</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {(
            [
              {
                id: "standalone",
                icon: Cloud,
                title: "Standalone Clinic PWA",
                desc: "Zero local IT setup. Clinics run directly on Elora Cloud via Chrome/Edge.",
              },
              {
                id: "cloud_fhir",
                icon: Network,
                title: "Cloud FHIR / REST Sync",
                desc: "Direct HTTPS OAuth2/SMART-on-FHIR sync for cloud-hosted clinic EMRs.",
              },
              {
                id: "lan_connector",
                icon: Lock,
                title: "Hospital LAN · Elora Connect",
                desc: "Lightweight Go daemon inside the hospital firewall pushing normalized events outbound.",
              },
            ] as const
          ).map((mode) => {
            const Icon = mode.icon;
            const active = deploymentMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setDeploymentMode(mode.id)}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? "border-[#0D9488] bg-[#E0F7F4]/40 ring-1 ring-[#0D9488]"
                    : "border-gray-200 bg-white hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`h-5 w-5 ${active ? "text-[#0D9488]" : "text-[#6B5A4E]"}`} />
                  <span className="text-sm font-bold text-[#2A1810]">{mode.title}</span>
                </div>
                <p className="mt-2 text-xs text-[#6B5A4E] leading-relaxed">{mode.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Hospital Adapter Layer & Quickstart */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#2A1810]">2. Hospital Adapter Layer</h2>
              <p className="text-xs text-[#6B5A4E]">
                Preferred order: FHIR R4 → OpenMRS / Custom REST → HL7 v2 → Controlled Legacy SQL
              </p>
            </div>
            <Database className="h-5 w-5 text-[#0D9488]" />
          </div>

          <div className="flex flex-wrap gap-2">
            {ADAPTERS.map((adapter) => {
              const active = selectedAdapter === adapter.id;
              return (
                <button
                  key={adapter.id}
                  type="button"
                  onClick={() => setSelectedAdapter(adapter.id)}
                  className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[#4B2B1A] bg-[#F9F0E7] text-[#2A1810]"
                      : "border-gray-200 bg-white text-[#6B5A4E] hover:bg-gray-50"
                  }`}
                >
                  {adapter.label}
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-[#EADCCB] bg-[#FCFAF8] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#2A1810]">{activeAdapter.label}</span>
              <span className="rounded-full bg-[#E0F7F4] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F766E]">
                {activeAdapter.priority}
              </span>
            </div>
            <p className="text-xs font-medium text-[#6B5A4E]">{activeAdapter.subtitle}</p>
            <p className="text-xs text-[#5C4C42] leading-relaxed">{activeAdapter.details}</p>
            <div className="pt-2 text-[11px] text-[#0F766E] font-medium flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" />
              Outbound API target: <code className="font-mono">POST /v1/integration/events</code>
            </div>
          </div>

          {/* Systemd Quickstart */}
          <div className="rounded-2xl bg-[#2A1810] text-[#F9F0E7] p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-[#E4B68A] font-semibold uppercase tracking-wider">
              <span className="inline-flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5" />
                Elora Connect (Go) Quickstart
              </span>
              <span>Linux systemd / Windows</span>
            </div>
            <pre className="text-xs font-mono leading-relaxed overflow-x-auto text-[#F9F0E7]/90">
{`$ elora-connect test-connection --facility LTH-DERM-01 --adapter ${selectedAdapter.toLowerCase()}
$ sudo systemctl enable --now elora-connect.service
✓ Outbound TLS heartbeat active · Checkpointing enabled`}
            </pre>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              onClick={() => setConnectionTested(true)}
              className="bg-[#4B2B1A] hover:bg-[#3A2013] text-white text-xs"
            >
              Run Outbound Health Check
            </Button>
            {connectionTested && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488]">
                <CheckCircle2 className="h-4 w-4" />
                Heartbeat verified ({deploymentMode} · {activeAdapter.label})
              </span>
            )}
          </div>
        </div>

        {/* Sync Queue & Audit Trail */}
        <div className="lg:col-span-5 rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#2A1810]">3. Sync Queue & Audit Trail</h2>
            <p className="text-xs text-[#6B5A4E]">
              Every normalized clinical & consent event is logged with correlation IDs.
            </p>
          </div>

          <div className="divide-y divide-gray-100">
            {RECENT_SYNC_EVENTS.map((evt) => (
              <div key={evt.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-mono font-semibold text-[#2A1810] truncate">
                    {evt.type}
                  </p>
                  <p className="text-[11px] text-[#6B5A4E]">
                    {evt.id} · {evt.adapter} · {evt.timestamp}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="inline-flex rounded-full bg-[#E0F7F4] px-2.5 py-0.5 text-[10px] font-semibold text-[#0F766E]">
                    {evt.status}
                  </span>
                  <p className="text-[10px] font-mono text-gray-400 mt-0.5">{evt.latency}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
