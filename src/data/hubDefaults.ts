import type {
  BusinessCardProfile,
  BusinessDeal,
  GreetMessage,
  JokeEntry,
  MeetGreetSession,
} from "../types/holo";

export const DEFAULT_JOKES: JokeEntry[] = [
  {
    id: "joke-1",
    setup: "Why did the Icosahedron join BookFace ShapeDate?",
    punchline: "Because it wanted someone who could appreciate all twenty of its good sides.",
    author: "Stage Host",
    laughs: 14,
    createdAt: "Studio Classic",
  },
  {
    id: "joke-2",
    setup: "What did ROS2D2X*610NE say when the Wi-Fi dropped mid-dance?",
    punchline: "Hold my gimbal, I am buffering in three dimensions.",
    author: "ROS2D2X*610NE",
    laughs: 9,
    createdAt: "Robotics Night",
  },
  {
    id: "joke-3",
    setup: "Why do holograms make terrible poker players?",
    punchline: "You can literally see right through their bluff.",
    author: "Kairo",
    laughs: 11,
    createdAt: "Open Mic",
  },
];

export const DEFAULT_MEET_GREETS: MeetGreetSession[] = [
  {
    id: "room-stage",
    roomName: "Main Holo Stage Welcome",
    host: "Nova",
    topic: "First-time guest intros, avatar demos, and open mic laugh track",
    attendees: 18,
    checkedIn: false,
    channelTag: "D9FMTV · Open Stage",
  },
  {
    id: "room-ros",
    roomName: "ROS2D2X*610NE Makers Circle",
    host: "ROS2D2X*610NE",
    topic: "Spatial robotics, real-time 3D telemetry, and custom synth rigs",
    attendees: 11,
    checkedIn: false,
    channelTag: "ROS2D2X*610NE",
  },
  {
    id: "room-biz",
    roomName: "Creators & Founders Mixer",
    host: "Tessa",
    topic: "Quick 60-second holographic pitches, collaborations, and studio bookings",
    attendees: 9,
    checkedIn: false,
    channelTag: "Business Lounge",
  },
];

export const DEFAULT_GREET_MESSAGES: GreetMessage[] = [
  {
    id: "msg-1",
    sender: "Nova",
    roomId: "room-stage",
    text: "Welcome to the D9FMTV stage — drop a joke in the laugh track or test a duet!",
    timeLabel: "Just now",
  },
  {
    id: "msg-2",
    sender: "ROS2D2X*610NE",
    roomId: "room-ros",
    text: "Orbital gimbal calibration nominal. Toggle ROS2D2X mode in the dock to sync rings.",
    timeLabel: "2m ago",
  },
];

export const DEFAULT_BUSINESS_CARD: BusinessCardProfile = {
  company: "D9FMTV Spatial Studio",
  role: "Creative Director",
  pitch: "Real-time 3D holographic installations & ROS2D2X*610NE interactive showcases",
  rateOrOffer: "Booking Q1 · Custom Stage Packages",
  contactHandle: "bookings@d9fmtv-stage.io",
};

export const DEFAULT_BUSINESS_DEALS: BusinessDeal[] = [
  {
    id: "deal-1",
    partner: "Pulse Pavilion Live",
    title: "3-Night Hologram Entrance Booth",
    budget: "$4,800",
    stage: "proposal",
  },
  {
    id: "deal-2",
    partner: "ROS2D2X*610NE Robotics Expo",
    title: "Keynote Mid-Air Interface Rig",
    budget: "$7,500",
    stage: "intro",
  },
];
