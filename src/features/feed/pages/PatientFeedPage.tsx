import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Bookmark,
  CheckCircle2,
  Heart,
  MessageCircle,
  Pause,
  Play,
  Share2,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { Button } from "../../../components/ui/button";

interface FeedPost {
  id: string;
  category: "Dermatologists" | "Melanin Care" | "Eczema & Barrier" | "Routine Tips";
  author: string;
  credentials: string;
  handle: string;
  title: string;
  caption: string;
  duration: string;
  tag: string;
  likes: number;
  comments: number;
  gradient: string;
  accentSwatch: string;
  keyTakeaways: string[];
}

const FEED_POSTS: FeedPost[] = [
  {
    id: "reel-spf-melanin",
    category: "Melanin Care",
    author: "Dr. Jamie Okafor",
    credentials: "Consultant Dermatologist · Lagos",
    handle: "@dr.jamie.derm",
    title: "Why visible light triggers dark spots on Fitzpatrick IV–VI skin",
    caption:
      "Tinted mineral sunscreens with iron oxides block both UV and visible blue light — key for preventing post-inflammatory hyperpigmentation.",
    duration: "0:48",
    tag: "Melanin Science",
    likes: 1240,
    comments: 86,
    gradient: "from-[#2A1810] via-[#4B2B1A] to-[#0F766E]",
    accentSwatch: "#0D9488",
    keyTakeaways: [
      "Look for iron oxides + SPF 30 or higher",
      "Reapply every 2–3 hours outdoors",
      "Pairs safely with azelaic acid or niacinamide",
    ],
  },
  {
    id: "reel-eczema-barrier",
    category: "Eczema & Barrier",
    author: "Dr. Amina Bello",
    credentials: "Board-Certified Dermatologist",
    handle: "@draminabello",
    title: "3-minute soak-and-seal routine for evening eczema flares",
    caption:
      "Apply a fragrance-free ceramide ointment within 3 minutes of patting skin damp — this traps hydration and reduces overnight itching.",
    duration: "1:05",
    tag: "Barrier Repair",
    likes: 984,
    comments: 64,
    gradient: "from-[#1A2E2B] via-[#0F766E] to-[#3B2314]",
    accentSwatch: "#14B8A6",
    keyTakeaways: [
      "Lukewarm showers under 10 minutes",
      "Avoid fragranced body washes during flares",
      "Photograph flares in natural light before check-ins",
    ],
  },
  {
    id: "reel-photo-tips",
    category: "Dermatologists",
    author: "Dr. Chinedu Eze",
    credentials: "Teledermatology Lead · Elora",
    handle: "@drchinedu.elora",
    title: "How to take a dermatologist-grade skin check-in photo on your phone",
    caption:
      "Face a bright window, turn off harsh flash, hold 15 cm away, and capture one close-up plus one wider frame so your clinician sees the full pattern.",
    duration: "0:39",
    tag: "Check-In Guide",
    likes: 762,
    comments: 41,
    gradient: "from-[#3A2013] via-[#6B3E26] to-[#1F2937]",
    accentSwatch: "#E4B68A",
    keyTakeaways: [
      "Natural indirect window lighting beats camera flash",
      "Tap to focus before taking the shot",
      "Include both close-up and context shots",
    ],
  },
  {
    id: "reel-gentle-acne",
    category: "Routine Tips",
    author: "Dr. Sarah Mensah",
    credentials: "Clinical Dermatologist · Accra",
    handle: "@drsarahmensah",
    title: "Stop stacking 4 actives at once — what actually calms breakouts",
    caption:
      "Over-exfoliating damages your skin barrier and worsens dark marks. Start with a gentle cleanser, one targeted active, moisturizer, and SPF.",
    duration: "0:54",
    tag: "Acne Routine",
    likes: 1510,
    comments: 112,
    gradient: "from-[#22150E] via-[#4A2D1D] to-[#115E59]",
    accentSwatch: "#0D9488",
    keyTakeaways: [
      "Introduce one new active every 2–3 weeks",
      "Buffer retinoids over moisturizer if sensitive",
      "Seek clinician guidance for deep painful nodules",
    ],
  },
];

const CATEGORIES = [
  "For You",
  "Dermatologists",
  "Melanin Care",
  "Eczema & Barrier",
  "Routine Tips",
] as const;

export const PatientFeedPage = () => {
  const [activeCategory, setActiveCategory] = useState<(typeof CATEGORIES)[number]>("For You");
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [playingId, setPlayingId] = useState<string>(FEED_POSTS[0].id);
  const [sharedNotice, setSharedNotice] = useState<string | null>(null);

  const visiblePosts = useMemo(() => {
    if (activeCategory === "For You") return FEED_POSTS;
    return FEED_POSTS.filter((post) => post.category === activeCategory);
  }, [activeCategory]);

  const activePost =
    visiblePosts.find((item) => item.id === playingId) ?? visiblePosts[0] ?? FEED_POSTS[0];

  const toggleLike = (id: string) => {
    setLikedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSave = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleShare = (post: FeedPost) => {
    setSharedNotice(`Copied link for "${post.title}"`);
    setTimeout(() => setSharedNotice(null), 2500);
  };

  return (
    <div className="w-full max-w-[1280px] mx-auto space-y-5">
      {/* Header + Category Pills */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E0F7F4] px-3 py-1 text-xs font-semibold text-[#0D9488] mb-2">
            <Sparkles className="h-3.5 w-3.5" />
            Dermatologist-Verified Skin Feed
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#2A1810]">Elora Feed</h1>
          <p className="text-sm text-[#6B5A4E]">
            Short skin-health reels and evidence-based care guides from Elora clinicians.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                activeCategory === category
                  ? "bg-[#0D9488] text-white"
                  : "bg-white border border-gray-200 text-[#5C4C42] hover:bg-[#F9F0E7]"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {sharedNotice && (
        <div className="rounded-xl bg-[#E0F7F4] border border-[#0D9488]/30 px-4 py-2.5 text-xs font-semibold text-[#0F766E]">
          {sharedNotice}
        </div>
      )}

      {/* TikTok-style Vertical Snap Reel Feed + Companion Care Rail */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="w-full max-w-[440px] h-[680px] overflow-y-auto snap-y snap-mandatory space-y-5 pr-1">
            {visiblePosts.map((post) => {
              const isLiked = likedIds.includes(post.id);
              const isSaved = savedIds.includes(post.id);
              const isPlaying = playingId === post.id;

              return (
                <article
                  key={post.id}
                  className={`relative snap-start h-[660px] w-full rounded-3xl overflow-hidden bg-gradient-to-br ${post.gradient} text-white shadow-md flex flex-col justify-between p-6`}
                >
                  {/* Top Header */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-xs px-3 py-1 text-xs font-semibold">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#5EEAD4]" />
                      {post.tag}
                    </span>
                    <span className="rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-mono">
                      {post.duration}
                    </span>
                  </div>

                  {/* Center Play / Visual Education Card */}
                  <div className="my-auto space-y-4">
                    <button
                      type="button"
                      onClick={() => setPlayingId(isPlaying ? "" : post.id)}
                      className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/20 backdrop-blur-md border border-white/30 hover:bg-white/30 transition-colors"
                      aria-label={isPlaying ? "Pause reel" : "Play reel"}
                    >
                      {isPlaying ? (
                        <Pause className="h-7 w-7 text-white" />
                      ) : (
                        <Play className="h-7 w-7 text-white ml-0.5" />
                      )}
                    </button>

                    <div className="rounded-2xl bg-black/30 backdrop-blur-md border border-white/15 p-4 space-y-2">
                      <p className="text-[11px] uppercase tracking-wider font-semibold text-[#5EEAD4]">
                        Clinician Key Takeaways
                      </p>
                      <ul className="space-y-1.5 text-xs text-white/90">
                        {post.keyTakeaways.map((tip) => (
                          <li key={tip} className="flex items-start gap-2">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#5EEAD4]" />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Bottom Caption + Right TikTok Action Rail */}
                  <div className="flex items-end justify-between gap-4">
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-bold">
                          {post.author
                            .split(" ")
                            .slice(0, 2)
                            .map((part) => part[0])
                            .join("")}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{post.author}</p>
                          <p className="text-[11px] text-white/75 truncate">{post.credentials}</p>
                        </div>
                      </div>
                      <h2 className="text-lg font-bold leading-snug">{post.title}</h2>
                      <p className="text-xs text-white/85 leading-relaxed line-clamp-3">
                        {post.caption}
                      </p>
                    </div>

                    {/* Right floating action rail */}
                    <div className="flex flex-col items-center gap-4 shrink-0 pb-1">
                      <button
                        type="button"
                        onClick={() => toggleLike(post.id)}
                        className="flex flex-col items-center gap-1"
                      >
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-xs transition-colors ${
                            isLiked ? "bg-rose-500 text-white" : "bg-black/35 text-white"
                          }`}
                        >
                          <Heart className={`h-5 w-5 ${isLiked ? "fill-current" : ""}`} />
                        </span>
                        <span className="text-[11px] font-semibold">
                          {post.likes + (isLiked ? 1 : 0)}
                        </span>
                      </button>

                      <div className="flex flex-col items-center gap-1">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/35">
                          <MessageCircle className="h-5 w-5" />
                        </span>
                        <span className="text-[11px] font-semibold">{post.comments}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleSave(post.id)}
                        className="flex flex-col items-center gap-1"
                      >
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                            isSaved ? "bg-[#0D9488] text-white" : "bg-black/35 text-white"
                          }`}
                        >
                          <Bookmark className={`h-5 w-5 ${isSaved ? "fill-current" : ""}`} />
                        </span>
                        <span className="text-[11px] font-semibold">
                          {isSaved ? "Saved" : "Save"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleShare(post)}
                        className="flex flex-col items-center gap-1"
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/35">
                          <Share2 className="h-5 w-5" />
                        </span>
                        <span className="text-[11px] font-semibold">Share</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Right Companion Column on Desktop */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#2A1810]">Up Next in Your Feed</h2>
              <span className="text-xs text-[#6B5A4E]">{visiblePosts.length} reels</span>
            </div>
            <div className="space-y-2.5">
              {visiblePosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => setPlayingId(post.id)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    activePost.id === post.id
                      ? "border-[#0D9488] bg-[#E0F7F4]/40"
                      : "border-gray-200 bg-white hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-[#0D9488] font-semibold">
                    <span>{post.category}</span>
                    <span>{post.duration}</span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-[#2A1810] line-clamp-2">
                    {post.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#6B5A4E]">{post.author}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#EADCCB] bg-[#F9F0E7] p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#0D9488]">
              <Stethoscope className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-wider">Need Personal Advice?</span>
            </div>
            <h3 className="text-base font-bold text-[#2A1810]">
              Submit a private skin photo check-in
            </h3>
            <p className="text-xs text-[#5C4C42] leading-relaxed">
              Educational reels are general guidance. Upload a clear photo for personalized review
              by a licensed Elora dermatologist.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Link to="/dashboard/scan">
                <Button className="bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs">
                  Start Skin Check-In
                </Button>
              </Link>
              <Link to="/dashboard/appointments">
                <Button variant="outline" className="bg-white text-xs">
                  Book Consultation
                </Button>
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
