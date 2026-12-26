import type React from "react";
import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { BrandLogo } from "../../../components/brand/BrandLogo";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { AiConsentForm } from "../components/AiConsentForm";
import { useRegisterMutation } from "../../auth/api/mutations";
import {
  consentService,
  type SavedConsentDecision,
} from "../../../service/consent.service";
import {
  ALLOWED_BODY_SITES,
  FITZPATRICK_TYPES,
  type BodySiteCode,
  type FitzpatrickType,
} from "../../../service/triage.service";

function isUnderEighteen(dateOfBirth: string): boolean {
  if (!dateOfBirth) return false;
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return false;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age < 18;
}

const STEPS = [
  {
    number: 1,
    title: "About you",
    subtitle: "Name, age & location",
    whyTitle: "Clinical accuracy & minor care",
    whyBody:
      "Your date of birth ensures age-appropriate dermatology care and automatically shows Parent / Legal Representative fields on the informed consent step if under 18.",
  },
  {
    number: 2,
    title: "Skin profile",
    subtitle: "Tone, concern & timeline",
    whyTitle: "Skin-tone-aware dermatology",
    whyBody:
      "Redness, eczema, and hyperpigmentation present differently across melanin levels. Sharing your skin tone helps Elora dermatologists interpret your check-in photos with greater accuracy.",
  },
  {
    number: 3,
    title: "Care & history",
    subtitle: "Area, routine & sensitivities",
    whyTitle: "Safe prescribing & triage",
    whyBody:
      "Knowing your affected areas, allergies, and current products helps clinicians avoid irritating combinations and prepare an accurate treatment plan.",
  },
  {
    number: 4,
    title: "Informed consent",
    subtitle: "Optional AI research terms",
    whyTitle: "Voluntary & separate from care",
    whyBody:
      "Your AI research consent is strictly optional under Elora Gate G3. Direct identifiers are stripped before training, and declining will never affect your care.",
  },
  {
    number: 5,
    title: "Create account",
    subtitle: "Finish & enter Elora",
    whyTitle: "Pre-filled from your intake",
    whyBody:
      "We already have your name, age, and skin profile from earlier steps — just add your email and password to unlock your Elora care portal.",
  },
] as const;

const SKIN_CONCERNS = [
  "Acne & Breakouts",
  "Eczema / Dry Patches",
  "Hyperpigmentation",
  "Psoriasis / Scaling",
  "Fungal / Ringworm",
  "Rash / Allergic Reaction",
  "Scalp & Hair Concerns",
  "Other / Unsure",
] as const;

const TIMELINE_OPTIONS = [
  "Less than 2 weeks",
  "2 – 8 weeks",
  "2 – 6 months",
  "More than 6 months",
] as const;

export const IntakePage = () => {
  const navigate = useNavigate();
  const registerMutation = useRegisterMutation();

  const [step, setStep] = useState(1);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [consentDecision, setConsentDecision] = useState<SavedConsentDecision | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    city: "",
    sexAssignedAtBirth: "female" as "female" | "male" | "other",
    phone: "",
    fitzpatrickType: "TYPE_V" as FitzpatrickType,
    concerns: ["Eczema / Dry Patches"] as string[],
    timeline: "2 – 8 weeks",
    skinConcernNotes: "",
    bodySites: ["face"] as BodySiteCode[],
    allergies: "",
    medications: "",
    images: [] as string[],
    email: "",
    password: "",
    confirmPassword: "",
  });

  const patientFullName = `${formData.firstName} ${formData.lastName}`.trim();
  const activeStepMeta = STEPS[step - 1];

  const handleFieldChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setValidationError(null);
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const toggleConcern = (concern: string) => {
    setValidationError(null);
    setFormData((prev) => {
      const exists = prev.concerns.includes(concern);
      return {
        ...prev,
        concerns: exists
          ? prev.concerns.filter((item) => item !== concern)
          : [...prev.concerns, concern],
      };
    });
  };

  const toggleBodySite = (site: BodySiteCode) => {
    setValidationError(null);
    setFormData((prev) => {
      const exists = prev.bodySites.includes(site);
      return {
        ...prev,
        bodySites: exists
          ? prev.bodySites.filter((item) => item !== site)
          : [...prev.bodySites, site],
      };
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newImages = Array.from(files).map((file) => URL.createObjectURL(file));
    setFormData((prev) => ({ ...prev, images: [...prev.images, ...newImages] }));
  };

  const handleNext = () => {
    setValidationError(null);
    if (step === 1) {
      if (!formData.firstName.trim() || !formData.lastName.trim()) {
        setValidationError("Please enter your first and last name.");
        return;
      }
      if (!formData.dateOfBirth) {
        setValidationError("Please select your date of birth.");
        return;
      }
    }
    if (step === 2 && formData.concerns.length === 0) {
      setValidationError("Please choose at least one primary skin concern.");
      return;
    }
    if (step < 5) {
      setStep((current) => current + 1);
    }
  };

  const handleConsentComplete = (decision: SavedConsentDecision) => {
    setConsentDecision(decision);
    setValidationError(null);
    setStep(5);
  };

  const persistOnboardingProfile = () => {
    const record = {
      id: Date.now(),
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      patientFullName,
      dateOfBirth: formData.dateOfBirth,
      city: formData.city.trim(),
      sexAssignedAtBirth: formData.sexAssignedAtBirth,
      phone: formData.phone.trim(),
      fitzpatrickType: formData.fitzpatrickType,
      concerns: formData.concerns,
      timeline: formData.timeline,
      skinConcern: formData.skinConcernNotes.trim() || formData.concerns.join(", "),
      bodySites: formData.bodySites,
      allergies: formData.allergies.trim(),
      medications: formData.medications.trim(),
      aiConsentAgreed: Boolean(consentDecision?.payload.agreed),
      aiConsentRecordedAt: consentDecision?.recordedAt ?? new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    const existing = JSON.parse(localStorage.getItem("intakes") || "[]") as unknown[];
    existing.push(record);
    localStorage.setItem("intakes", JSON.stringify(existing));
    localStorage.setItem("elora_onboarding_profile_v1", JSON.stringify(record));
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!formData.email.trim() || !formData.email.includes("@")) {
      setValidationError("Please enter a valid email address.");
      return;
    }
    if (formData.password.length < 8) {
      setValidationError("Password must be at least 8 characters long.");
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setValidationError("Passwords do not match.");
      return;
    }

    persistOnboardingProfile();

    try {
      await registerMutation.mutateAsync({
        first_name: formData.firstName.trim(),
        last_name: formData.lastName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || "+2348000000000",
        gender: formData.sexAssignedAtBirth,
        date_of_birth: formData.dateOfBirth,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        primary_role: "patient",
      });

      if (consentDecision && !consentDecision.syncedToServer) {
        await consentService.submitOrStageConsent(consentDecision.payload).catch(() => null);
      }
    } catch {
      // Allow local/staging onboarding preview to continue into booking if auth server is offline
      navigate({ to: "/onboarding/booking" });
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F2EC] flex items-stretch justify-center p-0 lg:p-6">
      <div className="w-full max-w-[1232px] bg-white lg:rounded-3xl shadow-sm border border-[#EADCCB]/80 overflow-hidden grid lg:grid-cols-12 min-h-screen lg:min-h-[820px]">
        {/* Left Bespoke Editorial Column (#F9F0E7) */}
        <aside className="hidden lg:flex lg:col-span-5 bg-[#F9F0E7] p-8 xl:p-10 flex-col justify-between border-r border-[#EADCCB]/80">
          <div className="space-y-6">
            {/* Logo pill */}
            <Link
              to="/"
              className="inline-flex items-center rounded-2xl bg-white px-4 py-2.5 shadow-xs border border-[#EADCCB]/70"
            >
              <BrandLogo className="h-7 w-auto" />
            </Link>

            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#E0F7F4] px-3 py-1 text-xs font-semibold text-[#0D9488]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]" />
                Patient onboarding
              </div>
              <h1 className="text-4xl font-bold tracking-tight text-[#2A1810] leading-tight">
                Tailored to
                <br />
                your skin.
              </h1>
            </div>

            {/* Custom Elora Flat-Editorial Illustration */}
            <div className="overflow-hidden rounded-2xl border border-[#EADCCB] bg-white shadow-xs">
              <img
                src="/images/onboarding-illustration.jpg"
                alt="Elora dermatology care editorial illustration"
                className="h-44 w-full object-cover object-center"
              />
            </div>

            {/* 5-step vertical roadmap */}
            <ol className="space-y-3 pt-1">
              {STEPS.map((item) => {
                const isDone = item.number < step;
                const isCurrent = item.number === step;
                return (
                  <li key={item.number} className="flex items-center gap-3">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                        isDone
                          ? "bg-[#0D9488] text-white"
                          : isCurrent
                            ? "bg-[#4B2B1A] text-white"
                            : "border border-[#D5C3B3] bg-white/70 text-[#8A7465]"
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        `0${item.number}`
                      )}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold leading-tight ${
                          isCurrent || isDone ? "text-[#2A1810]" : "text-[#8A7465]"
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-xs text-[#7D6A5E]">{item.subtitle}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Why Elora asks this */}
          <div className="mt-6 rounded-2xl border border-[#E4D3C3] bg-white/85 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0D9488]">
              Why Elora asks this
            </p>
            <p className="mt-1 text-sm font-bold text-[#2A1810]">{activeStepMeta.whyTitle}</p>
            <p className="mt-1 text-xs leading-relaxed text-[#6B5A4E]">
              {activeStepMeta.whyBody}
            </p>
          </div>
        </aside>

        {/* Right White Form Canvas */}
        <main className="lg:col-span-7 bg-white p-6 sm:p-8 xl:p-10 flex flex-col justify-between">
          <div className="space-y-6">
            {/* Mobile Logo + Top Nav */}
            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => (step > 1 ? setStep((s) => s - 1) : navigate({ to: "/" }))}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0D9488] hover:text-[#0F766E]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>

              <div className="lg:hidden">
                <BrandLogo className="h-7 w-auto" />
              </div>

              <Link
                to="/auth/login"
                className="text-xs sm:text-sm font-medium text-[#0D9488] hover:underline"
              >
                Already have an account? Sign in
              </Link>
            </div>

            {/* Clean thin horizontal progress loader (no overlapping text) */}
            <div className="space-y-2">
              <div className="h-1.5 w-full rounded-full bg-[#EFE6DC] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0D9488] transition-all duration-300"
                  style={{ width: `${(step / STEPS.length) * 100}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-[#6B5A4E]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E0F7F4] px-2.5 py-0.5 font-semibold text-[#0D9488]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]" />
                  Step {step} of {STEPS.length} · {activeStepMeta.title}
                </span>
                <span>{Math.round((step / STEPS.length) * 100)}%</span>
              </div>
            </div>

            {/* STEP 1: ABOUT YOU */}
            {step === 1 && (
              <div className="space-y-5 pt-1">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1810]">
                    Let&apos;s get to know you.
                  </h2>
                  <p className="text-sm text-[#6B5A4E] mt-1">
                    Tell us a few basics so we can personalize your care profile and pre-fill your
                    consent form.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                      First name
                    </label>
                    <Input
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleFieldChange}
                      placeholder="Amara"
                      className="h-11 rounded-xl border-[#E2D6CA]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                      Last name
                    </label>
                    <Input
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleFieldChange}
                      placeholder="Cole"
                      className="h-11 rounded-xl border-[#E2D6CA]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                      Date of birth
                    </label>
                    <Input
                      type="date"
                      name="dateOfBirth"
                      value={formData.dateOfBirth}
                      onChange={handleFieldChange}
                      max={new Date().toISOString().split("T")[0]}
                      className="h-11 rounded-xl border-[#E2D6CA]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                      City / Region
                    </label>
                    <Input
                      name="city"
                      value={formData.city}
                      onChange={handleFieldChange}
                      placeholder="Lagos, Nigeria"
                      className="h-11 rounded-xl border-[#E2D6CA]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2A1810] mb-2">
                    Sex assigned at birth
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        { value: "female", label: "Female" },
                        { value: "male", label: "Male" },
                        { value: "other", label: "Prefer not to say" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, sexAssignedAtBirth: opt.value }))
                        }
                        className={`h-10 rounded-full border text-xs font-semibold transition-colors ${
                          formData.sexAssignedAtBirth === opt.value
                            ? "border-[#4B2B1A] bg-[#F9F0E7] text-[#2A1810]"
                            : "border-[#E2D6CA] bg-white text-[#6B5A4E] hover:bg-gray-50"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                    Phone number (optional · care notifications)
                  </label>
                  <Input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleFieldChange}
                    placeholder="+234 800 000 0000"
                    className="h-11 rounded-xl border-[#E2D6CA]"
                  />
                </div>

                <div className="rounded-xl border-l-4 border-[#0D9488] bg-[#F9F0E7] p-4 flex items-start gap-3">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-[#0D9488] mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-[#2A1810]">
                      Private & encrypted patient onboarding
                    </p>
                    <p className="text-xs text-[#6B5A4E] mt-0.5">
                      Your details are shared only with your Elora dermatology facility. Direct
                      identifiers are never used for AI training.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: SKIN PROFILE (Fitzpatrick I-VI + Concerns + Timeline) */}
            {step === 2 && (
              <div className="space-y-5 pt-1">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1810]">
                    Your skin profile.
                  </h2>
                  <p className="text-sm text-[#6B5A4E] mt-1">
                    Select the tone closest to yours and tell us what brings you to Elora today.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2A1810] mb-2">
                    Fitzpatrick skin tone scale (self-reported baseline)
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                    {FITZPATRICK_TYPES.map((tone) => {
                      const active = formData.fitzpatrickType === tone.value;
                      return (
                        <button
                          key={tone.value}
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({ ...prev, fitzpatrickType: tone.value }))
                          }
                          className={`flex flex-col items-center rounded-2xl border p-3 transition-all ${
                            active
                              ? "border-[#0D9488] bg-[#E0F7F4]/60 ring-1 ring-[#0D9488]"
                              : "border-[#E2D6CA] bg-white hover:bg-[#FCFAF8]"
                          }`}
                        >
                          <span
                            className="h-9 w-9 rounded-full border border-black/10 shadow-xs"
                            style={{ backgroundColor: tone.swatch }}
                          />
                          <span className="mt-2 text-xs font-bold text-[#2A1810]">
                            {tone.shortLabel}
                          </span>
                          <span className="text-[10px] text-[#6B5A4E] text-center">
                            {tone.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2A1810] mb-2">
                    Primary skin concerns (select all that apply)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {SKIN_CONCERNS.map((concern) => {
                      const selected = formData.concerns.includes(concern);
                      return (
                        <button
                          key={concern}
                          type="button"
                          onClick={() => toggleConcern(concern)}
                          className={`rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${
                            selected
                              ? "border-[#0D9488] bg-[#E0F7F4] text-[#0F766E]"
                              : "border-[#E2D6CA] bg-white text-[#5C4C42] hover:bg-[#FCFAF8]"
                          }`}
                        >
                          {selected ? "✓ " : ""}
                          {concern}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2A1810] mb-2">
                    How long have you noticed this?
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {TIMELINE_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, timeline: option }))}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                          formData.timeline === option
                            ? "border-[#4B2B1A] bg-[#F9F0E7] text-[#2A1810]"
                            : "border-[#E2D6CA] bg-white text-[#6B5A4E]"
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: CARE & HISTORY */}
            {step === 3 && (
              <div className="space-y-5 pt-1">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1810]">
                    Care & history.
                  </h2>
                  <p className="text-sm text-[#6B5A4E] mt-1">
                    Help your dermatologist understand affected areas, sensitivities, and any photos
                    you want to attach now.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2A1810] mb-2">
                    Affected body areas
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ALLOWED_BODY_SITES.map((site) => {
                      const selected = formData.bodySites.includes(site.value);
                      return (
                        <button
                          key={site.value}
                          type="button"
                          onClick={() => toggleBodySite(site.value)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                            selected
                              ? "border-[#0D9488] bg-[#E0F7F4] text-[#0F766E]"
                              : "border-[#E2D6CA] bg-white text-[#5C4C42]"
                          }`}
                        >
                          {site.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                      Known allergies / sensitivities
                    </label>
                    <Input
                      name="allergies"
                      value={formData.allergies}
                      onChange={handleFieldChange}
                      placeholder="e.g., Fragrance, Benzoyl peroxide"
                      className="h-11 rounded-xl border-[#E2D6CA]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                      Current medications / topicals
                    </label>
                    <Input
                      name="medications"
                      value={formData.medications}
                      onChange={handleFieldChange}
                      placeholder="e.g., Hydrocortisone 1%, cleanser"
                      className="h-11 rounded-xl border-[#E2D6CA]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                    Additional notes (optional)
                  </label>
                  <textarea
                    name="skinConcernNotes"
                    value={formData.skinConcernNotes}
                    onChange={handleFieldChange}
                    rows={2}
                    placeholder="Describe itching, flares, or recent routine changes..."
                    className="w-full rounded-xl border border-[#E2D6CA] p-3 text-sm focus:border-[#0D9488] focus:outline-none"
                  />
                </div>

                <div className="rounded-xl border border-dashed border-[#D5C3B3] bg-[#FCFAF8] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Upload className="h-5 w-5 text-[#0D9488]" />
                    <div>
                      <p className="text-xs font-semibold text-[#2A1810]">
                        Attach skin photos now (optional)
                      </p>
                      <p className="text-[11px] text-[#6B5A4E]">
                        {formData.images.length > 0
                          ? `${formData.images.length} photo(s) attached`
                          : "You can also upload anytime after creating your account"}
                      </p>
                    </div>
                  </div>
                  <label className="cursor-pointer rounded-lg border border-[#0D9488] px-3 py-1.5 text-xs font-semibold text-[#0D9488] hover:bg-[#E0F7F4]/60">
                    Choose photos
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* STEP 4: INFORMED CONSENT (Optional · Voluntary · Pre-filled Name & Minor Detection) */}
            {step === 4 && (
              <AiConsentForm
                patientFullName={patientFullName}
                isMinor={isUnderEighteen(formData.dateOfBirth)}
                onBack={() => setStep(3)}
                onComplete={handleConsentComplete}
              />
            )}

            {/* STEP 5: CREATE ACCOUNT (Email + Password only; Name/DOB/Phone pre-filled) */}
            {step === 5 && (
              <form onSubmit={(e) => void handleCreateAccount(e)} className="space-y-5 pt-1">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#2A1810]">
                    Finish creating your account.
                  </h2>
                  <p className="text-sm text-[#6B5A4E] mt-1">
                    Your personal profile and consent preference are already saved — just set your
                    login credentials.
                  </p>
                </div>

                {/* Pre-filled summary card */}
                <div className="rounded-2xl border border-[#EADCCB] bg-[#F9F0E7]/70 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#2A1810]">{patientFullName}</p>
                    <p className="text-xs text-[#6B5A4E]">
                      {formData.city || "Elora Patient"} ·{" "}
                      {FITZPATRICK_TYPES.find((t) => t.value === formData.fitzpatrickType)
                        ?.shortLabel ?? formData.fitzpatrickType}{" "}
                      · {formData.concerns.slice(0, 2).join(", ")}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                      consentDecision?.payload.agreed
                        ? "bg-[#E0F7F4] text-[#0F766E]"
                        : "bg-white text-[#6B5A4E] border border-[#E2D6CA]"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        consentDecision?.payload.agreed ? "bg-[#0D9488]" : "bg-gray-400"
                      }`}
                    />
                    AI consent · {consentDecision?.payload.agreed ? "Agreed" : "Declined"}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleFieldChange}
                      placeholder="amara@example.com"
                      className="h-11 pl-10 rounded-xl border-[#E2D6CA]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={formData.password}
                        onChange={handleFieldChange}
                        placeholder="At least 8 characters"
                        className="h-11 pl-10 pr-10 rounded-xl border-[#E2D6CA]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                      Confirm password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        type={showPassword ? "text" : "password"}
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleFieldChange}
                        placeholder="Re-enter password"
                        className="h-11 pl-10 rounded-xl border-[#E2D6CA]"
                      />
                    </div>
                  </div>
                </div>

                {validationError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                    {validationError}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(4)}
                    className="h-12 rounded-full px-6"
                  >
                    Back to Consent
                  </Button>
                  <Button
                    type="submit"
                    disabled={registerMutation.isPending}
                    className="flex-1 h-12 rounded-full bg-[#4B2B1A] hover:bg-[#3A2013] text-white font-semibold"
                  >
                    {registerMutation.isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                    )}
                    Create Elora Account & Enter Portal
                  </Button>
                </div>
              </form>
            )}

            {validationError && step < 4 && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {validationError}
              </div>
            )}
          </div>

          {/* Primary Bottom CTA for steps 1-3 */}
          {step < 4 && (
            <div className="pt-8">
              <Button
                type="button"
                onClick={handleNext}
                className="w-full h-12 rounded-full bg-[#4B2B1A] hover:bg-[#3A2013] text-white font-semibold text-sm"
              >
                {step === 1
                  ? "Continue to skin profile"
                  : step === 2
                    ? "Continue to care & history"
                    : "Continue to informed consent"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
