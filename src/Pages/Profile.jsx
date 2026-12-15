import { useState, useEffect } from "react";
import Header from "../Components/Header";
import StoreBrandingCard from "../Components/StoreBrandingCard";
import BusinessDetailsCard from "../Components/BusinessDetailsCard";
import EditProfileModal from "./EditProfileModal";
import { API_URL } from "../config";

function ProfileSkeleton() {
  return (
    <div
      className="surface-card animate-pulse bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8"
      aria-busy="true"
      aria-label="Loading profile"
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
        <div className="h-20 w-20 shrink-0 rounded-full bg-gray-200" />
        <div className="space-y-2">
          <div className="h-6 w-40 rounded bg-gray-200" />
          <div className="h-4 w-24 rounded bg-gray-100" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="space-y-2">
            <div className="h-3 w-20 rounded bg-gray-100" />
            <div className="h-5 w-3/4 rounded bg-gray-200" />
          </div>
        ))}
      </div>

      <div className="mt-8 pt-6 border-t border-gray-100 flex justify-end">
        <div className="h-10 w-full rounded-lg bg-gray-200 sm:w-28" />
      </div>
    </div>
  );
}

function Profile() {
  const token = localStorage.getItem("token");
  const [userData, setUserData] = useState({});
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) return;

    fetch(`${API_URL}/user`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((res) => {
        setUserData(res.user || {});
      })
      .catch(() => {
        setUserData({});
      })
      .finally(() => setIsLoading(false));
  }, [token]);

  const firstName = userData.first_name || "";
  const lastName = userData.last_name || "";
  const fullName = `${firstName} ${lastName}`.trim() || "User";
  const updateUser = (changes) => setUserData((currentData) => ({ ...currentData, ...changes }));

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <main className="max-w-3xl mx-auto px-4 py-8 sm:py-12">
        <h1 className="text-2xl font-semibold text-gray-900 mb-6">
          My Profile
        </h1>

        {isLoading ? (
          <ProfileSkeleton />
        ) : (
          <div className="space-y-6">
          <StoreBrandingCard user={userData} onUpdated={updateUser} />
          {userData.role !== "BUYER" && <BusinessDetailsCard user={userData} onUpdated={updateUser} />}

          <div className="surface-card bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-900">{fullName}</h2>
            <p className="text-sm text-gray-500">Store owner</p>
          </div>

          {/* Info grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400 mb-1">
                Full Name
              </p>
              <p className="text-base text-gray-800">{fullName}</p>
            </div>

            {userData.role !== "BUYER" && (
              <>
                <div>
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-400">Type of Shop</p>
                  <p className="text-base text-gray-800">{userData.store_type === "ENTERPRISE" ? "Enterprise" : "Micro Store"}</p>
                </div>
                <div>
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-400">Business Location</p>
                  <p className="text-base text-gray-800">{userData.business_location || "Not set"}</p>
                </div>
              </>
            )}

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400 mb-1">
                Business Name
              </p>
              <p className="text-base text-gray-800">
                {userData.business_name || "—"}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400 mb-1">
                Phone Number
              </p>
              <p className="text-base text-gray-800">
                {userData.phone_number || "—"}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400 mb-1">
                Email
              </p>
              <p className="text-base text-gray-800">{userData.email || "—"}</p>
            </div>
          </div>

          {/* Action button */}
          <div className="mt-8 pt-6 border-t border-gray-100 flex justify-end">
            <button
              onClick={() => setIsEditProfileOpen(true)}
              className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 cursor-pointer transition-colors"
            >
              Update Info
            </button>
          </div>
          </div>
          </div>
        )}
      </main>

      {isEditProfileOpen && (
        <EditProfileModal
          data={userData}
          onClose={() => setIsEditProfileOpen(false)}
          onUpdated={updateUser}
        />
      )}
    </div>
  );
}

export default Profile;
