import { FaFacebook, FaInstagram, FaTiktok, FaWhatsapp } from "react-icons/fa";
import { toast } from "../toast";

// Each channel gets its own ?ref= tag so the Insights page can credit visits to it.
const CHANNELS = [
  { id: "whatsapp", label: "WhatsApp", icon: FaWhatsapp, color: "text-green-600" },
  { id: "instagram", label: "Instagram", icon: FaInstagram, color: "text-pink-600" },
  { id: "facebook", label: "Facebook", icon: FaFacebook, color: "text-blue-600" },
  { id: "tiktok", label: "TikTok", icon: FaTiktok, color: "text-gray-900" },
];

function taggedStoreUrl(slug, channel) {
  return `${window.location.origin}/store/${encodeURIComponent(slug)}?ref=${channel}`;
}

function ShareStoreLinks({ slug, className = "" }) {
  if (!slug) return null;

  async function copyLink(channel) {
    try {
      await navigator.clipboard.writeText(taggedStoreUrl(slug, channel.id));
      toast.success(`${channel.label} link copied`);
    } catch {
      toast.error("Unable to copy the store link");
    }
  }

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {CHANNELS.map((channel) => {
        const Icon = channel.icon;
        return (
          <button
            key={channel.id}
            type="button"
            onClick={() => copyLink(channel)}
            title={`Copy your store link for ${channel.label}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 transition hover:border-blue-200 hover:bg-blue-50"
          >
            <Icon size={14} className={channel.color} aria-hidden="true" />
            {channel.label}
          </button>
        );
      })}
    </div>
  );
}

export default ShareStoreLinks;
