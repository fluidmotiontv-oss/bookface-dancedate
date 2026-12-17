import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Briefcase,
  Check,
  Cpu,
  Hand,
  Laugh,
  Loader2,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
  Volume2,
  X,
} from "lucide-react";
import type {
  BusinessCardProfile,
  BusinessDeal,
  GreetMessage,
  JokeEntry,
  MeetGreetSession,
  StageDisplayMode,
  WhistleblowReport,
} from "../types/holo";

export type HubTab = "laugh" | "anon" | "meet" | "business";

interface SocialBizHubSheetProps {
  isOpen: boolean;
  initialTab: HubTab;
  guestName: string;
  stageDisplayMode: StageDisplayMode;
  rosNodeMode: boolean;
  jokes: JokeEntry[];
  whistleReports: WhistleblowReport[];
  meetSessions: MeetGreetSession[];
  greetMessages: GreetMessage[];
  businessCard: BusinessCardProfile;
  businessDeals: BusinessDeal[];
  onClose: () => void;
  onAddJoke: (setup: string, punchline: string) => void;
  onDeleteJoke: (id: string) => void;
  onPlayJoke: (joke: JokeEntry) => void;
  onActivateAnonShield: () => void;
  onSubmitWhistleReport: (report: Omit<WhistleblowReport, "id" | "receiptCode">) => void;
  onShredWhistleReports: () => void;
  onToggleCheckIn: (roomId: string) => void;
  onSendGreet: (roomId: string, text: string) => void;
  onCreateMeetRoom: (roomName: string, topic: string) => void;
  onUpdateBusinessCard: (card: BusinessCardProfile) => void;
  onToggleBusinessProjection: () => void;
  onAddBusinessDeal: (partner: string, title: string, budget: string) => void;
  onCycleDealStage: (id: string) => void;
  onDeleteBusinessDeal: (id: string) => void;
  onToggleRosNodeMode: () => void;
}

const PII_REGEX = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})|(\+?\d[\d\s\-()]{7,}\d)|(@[a-zA-Z0-9_]{3,})/;

export function SocialBizHubSheet({
  isOpen,
  initialTab,
  guestName,
  stageDisplayMode,
  rosNodeMode,
  jokes,
  whistleReports,
  meetSessions,
  greetMessages,
  businessCard,
  businessDeals,
  onClose,
  onAddJoke,
  onDeleteJoke,
  onPlayJoke,
  onActivateAnonShield,
  onSubmitWhistleReport,
  onShredWhistleReports,
  onToggleCheckIn,
  onSendGreet,
  onCreateMeetRoom,
  onUpdateBusinessCard,
  onToggleBusinessProjection,
  onAddBusinessDeal,
  onCycleDealStage,
  onDeleteBusinessDeal,
  onToggleRosNodeMode,
}: SocialBizHubSheetProps) {
  const [tab, setTab] = useState<HubTab>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Laugh Track form state
  const [jokeSetup, setJokeSetup] = useState("");
  const [jokePunchline, setJokePunchline] = useState("");
  const [generatingJoke, setGeneratingJoke] = useState(false);
  const [jokeError, setJokeError] = useState<string | null>(null);

  // ANON Whistleblow form state
  const [wbCategory, setWbCategory] = useState<WhistleblowReport["category"]>("privacy_breach");
  const [wbSeverity, setWbSeverity] = useState<WhistleblowReport["severity"]>("high");
  const [wbSummary, setWbSummary] = useState("");
  const [wbDetails, setWbDetails] = useState("");
  const [wbSubmittedNotice, setWbSubmittedNotice] = useState<string | null>(null);

  // Meet & Greet state
  const [selectedRoomId, setSelectedRoomId] = useState(meetSessions[0]?.id ?? "room-stage");
  const [greetInput, setGreetInput] = useState("");
  const [showHostForm, setShowHostForm] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomTopic, setNewRoomTopic] = useState("");

  // Conduct Business state
  const [dealPartner, setDealPartner] = useState("");
  const [dealTitle, setDealTitle] = useState("");
  const [dealBudget, setDealBudget] = useState("");

  const hasPotentialPiiInReport = useMemo(
    () => PII_REGEX.test(`${wbSummary} ${wbDetails}`),
    [wbSummary, wbDetails]
  );

  if (!isOpen) return null;

  const handleCreateJoke = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jokeSetup.trim() || !jokePunchline.trim()) return;
    onAddJoke(jokeSetup.trim(), jokePunchline.trim());
    setJokeSetup("");
    setJokePunchline("");
  };

  const handleAiGenerateJoke = async () => {
    setGeneratingJoke(true);
    setJokeError(null);
    try {
      const resp = await fetch("/api/generate-joke", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: rosNodeMode
            ? "ROS2D2X*610NE robotics, dancing holograms, and BookFace ShapeDate"
            : "3D geometric holoheads, BookFace ShapeDate, and live music",
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || "Could not generate a joke.");
      }
      setJokeSetup(data.setup || "");
      setJokePunchline(data.punchline || "");
    } catch (err: unknown) {
      setJokeError(err instanceof Error ? err.message : "Could not generate joke.");
    } finally {
      setGeneratingJoke(false);
    }
  };

  const handleSubmitAnon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wbSummary.trim() || !wbDetails.trim()) return;
    onSubmitWhistleReport({
      category: wbCategory,
      severity: wbSeverity,
      summary: wbSummary.trim(),
      details: wbDetails.trim(),
      scrubbedMetadata: true,
    });
    setWbSummary("");
    setWbDetails("");
    setWbSubmittedNotice("Anonymous disclosure sealed locally with zero sender identity.");
  };

  const handlePostGreet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!greetInput.trim()) return;
    onSendGreet(selectedRoomId, greetInput.trim());
    setGreetInput("");
  };

  const handleHostRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim()) return;
    onCreateMeetRoom(newRoomName.trim(), newRoomTopic.trim() || "Open holographic meet & greet");
    setNewRoomName("");
    setNewRoomTopic("");
    setShowHostForm(false);
  };

  const handleCreateDeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealPartner.trim() || !dealTitle.trim()) return;
    onAddBusinessDeal(dealPartner.trim(), dealTitle.trim(), dealBudget.trim() || "TBD");
    setDealPartner("");
    setDealTitle("");
    setDealBudget("");
  };

  const roomMessages = greetMessages.filter((m) => m.roomId === selectedRoomId);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="BookFace Social, Laugh Track, ANON Whistleblow, and Business Hub"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0B101D] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              BookFace Lounge &amp; Operations
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Laugh Track · ANON Whistleblow · Meet &amp; Greet · Conduct Business · ROS2D2X*610NE
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleRosNodeMode}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono-tabular text-xs font-medium transition-colors whitespace-nowrap ${
                rosNodeMode
                  ? "border-amber-400/60 bg-amber-500/15 text-amber-200"
                  : "border-white/10 bg-white/5 text-slate-300 hover:text-white"
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              <span>ROS2D2X*610NE {rosNodeMode ? "On" : "Off"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Lounge Hub"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/10 text-slate-400 transition-colors hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="border-b border-white/10 px-6 py-3">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-white/5 p-1 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => setTab("laugh")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === "laugh" ? "bg-cyan-500 text-slate-950" : "text-slate-300 hover:text-white"
              }`}
            >
              <Laugh className="h-3.5 w-3.5" />
              <span>Laugh Track</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("meet")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === "meet" ? "bg-cyan-500 text-slate-950" : "text-slate-300 hover:text-white"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Meet &amp; Greet</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("business")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === "business" ? "bg-cyan-500 text-slate-950" : "text-slate-300 hover:text-white"
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              <span>Business</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("anon")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === "anon" ? "bg-amber-400 text-slate-950" : "text-slate-300 hover:text-white"
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>ANON Whistleblow</span>
            </button>
          </div>
        </div>

        {/* Scrollable Tab Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* 1. LAUGH TRACK */}
          {tab === "laugh" && (
            <div className="space-y-6">
              <form onSubmit={handleCreateJoke} className="space-y-3 border-b border-white/10 pb-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white">Add a Joke to the Laugh Track</h3>
                  <button
                    type="button"
                    onClick={handleAiGenerateJoke}
                    disabled={generatingJoke}
                    className="inline-flex items-center gap-1.5 rounded-md border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-500/20 disabled:opacity-50"
                  >
                    {generatingJoke ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    <span>{generatingJoke ? "Writing…" : "Draft Joke with AI"}</span>
                  </button>
                </div>

                {jokeError && <p className="text-xs text-rose-300">{jokeError}</p>}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={jokeSetup}
                    onChange={(e) => setJokeSetup(e.target.value)}
                    placeholder="Setup line (e.g. Why did the holohead cross the beam?)"
                    maxLength={140}
                    className="rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={jokePunchline}
                    onChange={(e) => setJokePunchline(e.target.value)}
                    placeholder="Punchline"
                    maxLength={140}
                    className="rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">
                    Attributed to {guestName || "Guest"} · Saved locally
                  </span>
                  <button
                    type="submit"
                    disabled={!jokeSetup.trim() || !jokePunchline.trim()}
                    className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add to Laugh Track</span>
                  </button>
                </div>
              </form>

              <div className="divide-y divide-white/10">
                {jokes.map((joke) => (
                  <div key={joke.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-white">{joke.setup}</p>
                        <p className="mt-1 text-sm text-cyan-200">{joke.punchline}</p>
                        <p className="mt-1.5 text-xs text-slate-400">
                          {joke.author} · {joke.createdAt} ·{" "}
                          <span className="font-mono-tabular text-slate-300">
                            {joke.laughs} laughs
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onPlayJoke(joke)}
                          className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 whitespace-nowrap"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>Play Laugh Track</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteJoke(joke.id)}
                          aria-label="Delete joke"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-slate-400 hover:border-rose-500/40 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. MEET & GREET */}
          {tab === "meet" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">Live Hologram Meet &amp; Greet Rooms</h3>
                  <p className="text-xs text-slate-400">
                    Check in, wave on the 3D stage, or host your own room
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHostForm((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{showHostForm ? "Cancel" : "Host Room"}</span>
                </button>
              </div>

              {showHostForm && (
                <form
                  onSubmit={handleHostRoom}
                  className="grid grid-cols-1 gap-3 rounded-lg border border-white/10 bg-[#07090F] p-4 sm:grid-cols-3"
                >
                  <input
                    type="text"
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    placeholder="Room name"
                    maxLength={48}
                    className="rounded-md border border-white/10 bg-[#0B101D] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newRoomTopic}
                    onChange={(e) => setNewRoomTopic(e.target.value)}
                    placeholder="Topic or icebreaker"
                    maxLength={90}
                    className="rounded-md border border-white/10 bg-[#0B101D] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!newRoomName.trim()}
                    className="rounded-md bg-cyan-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-40"
                  >
                    Open Room
                  </button>
                </form>
              )}

              <div className="divide-y divide-white/10 border-b border-white/10 pb-4">
                {meetSessions.map((room) => {
                  const isSelected = room.id === selectedRoomId;
                  return (
                    <div
                      key={room.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedRoomId(room.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-sm font-semibold ${
                              isSelected ? "text-cyan-300" : "text-white"
                            }`}
                          >
                            {room.roomName}
                          </span>
                          <span className="text-xs text-slate-500" aria-hidden="true">·</span>
                          <span className="font-mono-tabular text-xs text-slate-400">
                            {room.attendees} guests
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400">
                          Host: {room.host} · {room.channelTag} — {room.topic}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRoomId(room.id);
                          onToggleCheckIn(room.id);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          room.checkedIn
                            ? "border border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                            : "bg-white text-slate-950 hover:bg-slate-200"
                        }`}
                      >
                        {room.checkedIn ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Checked In</span>
                          </>
                        ) : (
                          <>
                            <Hand className="h-3.5 w-3.5" />
                            <span>Check In &amp; Wave</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Room Guestbook Feed */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-300">
                  Room Greetings ({roomMessages.length})
                </h4>
                <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
                  {roomMessages.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No greetings in this room yet. Say hello to trigger a holographic wave.
                    </p>
                  ) : (
                    roomMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className="flex items-baseline justify-between gap-3 text-xs"
                      >
                        <p className="text-slate-200">
                          <span className="font-semibold text-cyan-300">{msg.sender}:</span>{" "}
                          {msg.text}
                        </p>
                        <span className="font-mono-tabular shrink-0 text-slate-500">
                          {msg.timeLabel}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handlePostGreet} className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={greetInput}
                    onChange={(e) => setGreetInput(e.target.value)}
                    placeholder="Send a live greeting to the room…"
                    maxLength={140}
                    className="flex-1 rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!greetInput.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-40 whitespace-nowrap"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Wave &amp; Send</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* 3. CONDUCT BUSINESS */}
          {tab === "business" && (
            <div className="space-y-6">
              {/* Mid-Air Holographic Business Card Editor */}
              <div className="space-y-4 border-b border-white/10 pb-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Mid-Air Holographic Business Card
                    </h3>
                    <p className="text-xs text-slate-400">
                      Project your company, offering, and contact handle directly onto the 3D stage pane
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleBusinessProjection}
                    className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      stageDisplayMode === "business"
                        ? "bg-emerald-400 text-slate-950 hover:bg-emerald-300"
                        : "bg-cyan-500 text-slate-950 hover:bg-cyan-400"
                    }`}
                  >
                    {stageDisplayMode === "business"
                      ? "Business Card Live on 3D Stage"
                      : "Project Card on 3D Stage"}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs text-slate-400">
                    Company / Studio
                    <input
                      type="text"
                      value={businessCard.company}
                      onChange={(e) =>
                        onUpdateBusinessCard({ ...businessCard, company: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs text-slate-400">
                    Role / Title
                    <input
                      type="text"
                      value={businessCard.role}
                      onChange={(e) =>
                        onUpdateBusinessCard({ ...businessCard, role: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs text-slate-400">
                    Rate / Offering
                    <input
                      type="text"
                      value={businessCard.rateOrOffer}
                      onChange={(e) =>
                        onUpdateBusinessCard({ ...businessCard, rateOrOffer: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs text-slate-400">
                    Contact / Booking Handle
                    <input
                      type="text"
                      value={businessCard.contactHandle}
                      onChange={(e) =>
                        onUpdateBusinessCard({ ...businessCard, contactHandle: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block text-xs text-slate-400">
                  One-Line Pitch
                  <input
                    type="text"
                    value={businessCard.pitch}
                    onChange={(e) =>
                      onUpdateBusinessCard({ ...businessCard, pitch: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </label>
              </div>

              {/* Active Deals & Bookings */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-white">Deals &amp; Bookings Pipeline</h3>

                <form onSubmit={handleCreateDeal} className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
                  <input
                    type="text"
                    value={dealPartner}
                    onChange={(e) => setDealPartner(e.target.value)}
                    placeholder="Client / Partner"
                    className="rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={dealTitle}
                    onChange={(e) => setDealTitle(e.target.value)}
                    placeholder="Project or deal title"
                    className="rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={dealBudget}
                    onChange={(e) => setDealBudget(e.target.value)}
                    placeholder="Budget (e.g. $3,500)"
                    className="rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!dealPartner.trim() || !dealTitle.trim()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Log Deal</span>
                  </button>
                </form>

                <div className="divide-y divide-white/10">
                  {businessDeals.map((deal) => (
                    <div
                      key={deal.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
                    >
                      <div>
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-semibold text-white">{deal.title}</span>
                          <span className="text-slate-500" aria-hidden="true">·</span>
                          <span className="font-mono-tabular text-xs text-cyan-300">
                            {deal.budget}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400">{deal.partner}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onCycleDealStage(deal.id)}
                          className={`rounded-md border px-3 py-1 text-xs font-medium capitalize transition-colors ${
                            deal.stage === "agreed"
                              ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                              : deal.stage === "proposal"
                              ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                              : "border-white/15 bg-white/5 text-slate-300"
                          }`}
                        >
                          Stage: {deal.stage}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBusinessDeal(deal.id)}
                          aria-label="Remove deal"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-slate-400 hover:border-rose-500/40 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 4. ANON WHISTLEBLOW */}
          {tab === "anon" && (
            <div className="space-y-6">
              {/* Instant Identity Masking Control */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    ANON Whistleblow Shield &amp; Zero-Trace Drop
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Locks 3D face abstraction to 100%, crops background, and records disclosures without sender identity or timestamps
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onActivateAnonShield}
                  className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    stageDisplayMode === "anon"
                      ? "bg-amber-400 text-slate-950"
                      : "border border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
                  }`}
                >
                  {stageDisplayMode === "anon"
                    ? "ANON 3D Mask Active"
                    : "Engage Full ANON 3D Mask"}
                </button>
              </div>

              <form onSubmit={handleSubmitAnon} className="space-y-3 border-b border-white/10 pb-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs text-slate-400">
                    Concern Category
                    <select
                      value={wbCategory}
                      onChange={(e) =>
                        setWbCategory(e.target.value as WhistleblowReport["category"])
                      }
                      className="mt-1 w-full rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                    >
                      <option value="privacy_breach">Data / Biometric Privacy Breach</option>
                      <option value="safety_hazard">Physical or Venue Safety Hazard</option>
                      <option value="security_vuln">Camera / Network Security Vulnerability</option>
                      <option value="misconduct">Harassment or Misconduct</option>
                    </select>
                  </label>
                  <label className="block text-xs text-slate-400">
                    Severity
                    <select
                      value={wbSeverity}
                      onChange={(e) =>
                        setWbSeverity(e.target.value as WhistleblowReport["severity"])
                      }
                      className="mt-1 w-full rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                    >
                      <option value="high">High — Urgent Attention</option>
                      <option value="medium">Medium — Review Needed</option>
                      <option value="low">Low — Advisory</option>
                    </select>
                  </label>
                </div>

                <input
                  type="text"
                  value={wbSummary}
                  onChange={(e) => {
                    setWbSummary(e.target.value);
                    setWbSubmittedNotice(null);
                  }}
                  placeholder="Short anonymous headline (do not include your name)"
                  maxLength={110}
                  className="w-full rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />

                <textarea
                  rows={3}
                  value={wbDetails}
                  onChange={(e) => {
                    setWbDetails(e.target.value);
                    setWbSubmittedNotice(null);
                  }}
                  placeholder="Describe the safety, privacy, or security concern objectively…"
                  maxLength={800}
                  className="w-full rounded-lg border border-white/10 bg-[#07090F] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />

                {hasPotentialPiiInReport && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>
                      Self-identification warning: your text appears to contain an email, phone
                      number, or @handle. Remove personal identifiers before submitting anonymously.
                    </span>
                  </div>
                )}

                {wbSubmittedNotice && (
                  <p className="text-xs text-emerald-300">{wbSubmittedNotice}</p>
                )}

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-400">
                    Metadata scrubbed · Zero sender handle stored
                  </span>
                  <button
                    type="submit"
                    disabled={!wbSummary.trim() || !wbDetails.trim()}
                    className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-40"
                  >
                    Submit ANON Disclosure
                  </button>
                </div>
              </form>

              {/* Sealed Local Disclosure Log */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-slate-300">
                    Sealed ANON Receipts ({whistleReports.length})
                  </h4>
                  {whistleReports.length > 0 && (
                    <button
                      type="button"
                      onClick={onShredWhistleReports}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-300 hover:text-rose-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Shred All Local Records</span>
                    </button>
                  )}
                </div>

                {whistleReports.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No anonymous disclosures queued in this local session.
                  </p>
                ) : (
                  <div className="divide-y divide-white/10">
                    {whistleReports.map((rep) => (
                      <div key={rep.id} className="py-3 first:pt-1 last:pb-0">
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <span className="font-mono-tabular font-semibold text-amber-300">
                            {rep.receiptCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="uppercase">{rep.severity}</span>
                          <span aria-hidden="true">·</span>
                          <span>Metadata Scrubbed</span>
                        </div>
                        <p className="mt-1 text-sm font-medium text-white">{rep.summary}</p>
                        <p className="mt-1 text-xs text-slate-300">{rep.details}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
