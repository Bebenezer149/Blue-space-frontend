import { useState } from "react";
import { MapPin, LoaderCircle, Save } from "lucide-react";
import { API_URL } from "../config";
import { toast } from "../toast";

function BusinessDetailsCard({ user, onUpdated }) {
  const [storeType, setStoreType] = useState(user.store_type || "MICRO_STORE");
  const [location, setLocation] = useState(user.business_location || "");
  const [coordinates, setCoordinates] = useState({
    latitude: user.business_latitude || "",
    longitude: user.business_longitude || "",
  });
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      toast.error("Location access isn't available in this browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setCoordinates({ latitude: coords.latitude, longitude: coords.longitude });
        setLocating(false);
        toast.success("Current location added. Save to update your profile.");
      },
      (error) => {
        setLocating(false);
        toast.error(error.code === error.PERMISSION_DENIED
          ? "Allow location access in your browser, then try again."
          : "Couldn't get your location. You can enter an address instead.");
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }

  async function save() {
    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/update-profile`, {
        method: "PUT",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          store_type: storeType,
          business_location: location.trim() || null,
          business_latitude: coordinates.latitude || null,
          business_longitude: coordinates.longitude || null,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.message || "Couldn't save your business details.");
      onUpdated(result?.data || {
        store_type: storeType,
        business_location: location.trim() || null,
        business_latitude: coordinates.latitude || null,
        business_longitude: coordinates.longitude || null,
      });
      toast.success("Business details saved.");
    } catch (error) {
      toast.error(error.message || "Couldn't save your business details.");
    } finally {
      setSaving(false);
    }
  }

  function editLocation(value) {
    setLocation(value);
    setCoordinates({ latitude: "", longitude: "" });
  }

  return (
    <section className="surface-card rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-gray-900">Business details</h2>
        <p className="mt-1 text-sm text-gray-500">Set your store type and the location shoppers can see.</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-medium text-gray-700">
          Type of shop
          <select value={storeType} onChange={(event) => setStoreType(event.target.value)} className="mt-1.5 block h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm">
            <option value="MICRO_STORE">Micro Store</option>
            <option value="ENTERPRISE">Enterprise</option>
          </select>
        </label>
        <label className="text-sm font-medium text-gray-700">
          Business address
          <input value={location} onChange={(event) => editLocation(event.target.value)} maxLength={500} placeholder="Area, town, or full address" className="mt-1.5 block h-11 w-full rounded-xl border border-gray-200 px-3 text-sm" />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-gray-500">
          {coordinates.latitude && coordinates.longitude ? "Live location selected" : "Or use your current location"}
          {coordinates.latitude && coordinates.longitude && location && ` · ${location}`}
        </div>
        <button type="button" onClick={useCurrentLocation} disabled={locating} className="inline-flex h-9 items-center gap-2 rounded-lg border border-gray-200 px-3 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60">
          {locating ? <LoaderCircle size={15} className="animate-spin" /> : <MapPin size={15} />}
          {locating ? "Getting location" : "Use current location"}
        </button>
      </div>
      <div className="mt-6 flex justify-end border-t border-gray-100 pt-5">
        <button type="button" onClick={save} disabled={saving || locating} className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
          {saving ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}
          {saving ? "Saving" : "Save business details"}
        </button>
      </div>
    </section>
  );
}

export default BusinessDetailsCard;
