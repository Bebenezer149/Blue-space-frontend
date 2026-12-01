import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Camera, ExternalLink, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "../toast";
import { API_URL } from "../config";
import { compressImage } from "../utils/compressImage";
import { uploadImage } from "../utils/uploadImage";

const LABELS = { banner: "banner", profile_picture: "store photo" };

/**
 * The seller's store cover (banner + logo) exactly as shoppers see it on the storefront,
 * with in-place change / remove and a preview before saving.
 */
function StoreBrandingCard({ user, onUpdated }) {
  const token = localStorage.getItem("token");
  const bannerInput = useRef(null);
  const photoInput = useRef(null);
  const [pending, setPending] = useState(null); // { field, file, preview }
  const [saving, setSaving] = useState(false);

  // Release the preview's object URL when it's replaced or discarded.
  useEffect(() => () => pending && URL.revokeObjectURL(pending.preview), [pending]);

  async function chooseFile(field, event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      // Validates the type and that it can be brought under the upload limit.
      const compressed = await compressImage(file);
      setPending({ field, file: compressed, preview: URL.createObjectURL(compressed) });
    } catch (error) {
      toast.error(error.message || "That image can't be used.");
    }
  }

  async function saveProfile(payload, successMessage) {
    const response = await fetch(`${API_URL}/update-profile`, {
      method: "PUT",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new Error(result?.message || "Couldn't save your changes.");
    onUpdated(result?.data || payload);
    toast.success(successMessage);
  }

  async function savePending() {
    if (!pending || saving) return;
    setSaving(true);
    try {
      const url = await uploadImage(pending.file);
      await saveProfile({ [pending.field]: url }, `Your ${LABELS[pending.field]} has been updated`);
      setPending(null);
    } catch (error) {
      toast.error(error.message || "Upload failed. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function removeBanner() {
    if (saving) return;
    setSaving(true);
    try {
      await saveProfile({ banner: null }, "Banner removed");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  }

  const banner = pending?.field === "banner" ? pending.preview : user.banner;
  const photo = pending?.field === "profile_picture" ? pending.preview : user.profile_picture;
  const initial = (user.business_name || user.first_name || "S").charAt(0).toUpperCase();

  return (
    <section className="surface-card overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      {/* Banner, rendered like the storefront hero */}
      <div
        className="relative h-40 bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 bg-cover bg-center sm:h-52"
        style={banner ? { backgroundImage: `url("${banner}")` } : undefined}
      >
        {banner && <div className="absolute inset-0 bg-slate-950/25" aria-hidden="true" />}
        {!banner && (
          <p className="absolute inset-0 grid place-items-center px-6 text-center text-sm font-medium text-white/80">
            Add a banner to make your store stand out
          </p>
        )}

        {!pending && (
          <div className="absolute right-3 top-3 flex gap-2">
            {user.banner && (
              <button
                type="button"
                onClick={removeBanner}
                disabled={saving}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-white/90 px-3 text-sm font-semibold text-gray-700 shadow-sm backdrop-blur transition hover:bg-white hover:text-red-600 disabled:opacity-60"
              >
                <Trash2 size={15} /> <span className="hidden sm:inline">Remove</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => bannerInput.current?.click()}
              disabled={saving}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-semibold text-gray-900 shadow-sm transition hover:bg-blue-50 disabled:opacity-60"
            >
              <ImagePlus size={15} /> {user.banner ? "Change banner" : "Add banner"}
            </button>
          </div>
        )}
        <input ref={bannerInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => chooseFile("banner", e)} />
      </div>

      <div className="relative px-5 pb-5 sm:px-6">
        {/* Store photo overlapping the banner */}
        <div className="-mt-10 flex items-end justify-between gap-3">
          <div className="relative">
            <div className="h-20 w-20 overflow-hidden rounded-2xl bg-white shadow-lg ring-4 ring-white sm:h-24 sm:w-24">
              {photo ? (
                <img src={photo} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-blue-100 text-2xl font-bold text-blue-700">
                  {initial}
                </span>
              )}
            </div>
            {!pending && (
              <button
                type="button"
                onClick={() => photoInput.current?.click()}
                disabled={saving}
                aria-label="Change store photo"
                className="absolute -bottom-1 -right-1 grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-blue-600 text-white shadow ring-2 ring-white transition hover:bg-blue-700"
              >
                <Camera size={15} />
              </button>
            )}
            <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => chooseFile("profile_picture", e)} />
          </div>

          {user.link && (
            <Link
              to={`/store/${encodeURIComponent(user.link)}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-gray-200 px-3.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              View store <ExternalLink size={14} />
            </Link>
          )}
        </div>

        <div className="mt-3">
          <h2 className="text-xl font-bold text-gray-900">{user.business_name || "Your store"}</h2>
          <p className="mt-0.5 text-sm text-gray-500">This is how your store looks to shoppers.</p>
        </div>

        {pending ? (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-blue-900">
              <span className="font-semibold">Previewing your new {LABELS[pending.field]}.</span> Save to show it on your store.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPending(null)}
                disabled={saving}
                className="h-9 flex-1 cursor-pointer rounded-lg border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60 sm:flex-none"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={savePending}
                disabled={saving}
                className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:bg-blue-400 sm:flex-none"
              >
                {saving && <LoaderCircle size={15} className="animate-spin" />}
                {saving ? "Saving" : "Save"}
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-xs text-gray-400">
            Banner: a wide photo works best (about 1600 × 500 px). JPG, PNG or WEBP — large photos are compressed automatically.
          </p>
        )}
      </div>
    </section>
  );
}

export default StoreBrandingCard;
